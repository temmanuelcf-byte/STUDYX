"""Allowlisted PRONOTE transport and an explicit, credential-free data projection.

Never serialize a pronotepy object: its object graph includes the client and secrets.
"""
from __future__ import annotations

import contextvars
import hashlib
import html
import json
import logging
import math
import re
import secrets
import threading
import unicodedata
import uuid
from contextlib import contextmanager
from datetime import date, datetime, timedelta
from types import SimpleNamespace
from typing import Any, Optional
from urllib.parse import urlsplit
from zoneinfo import ZoneInfo

import pronotepy
import requests
from pronotepy import exceptions as pe

DEMO_URL = "https://demo.index-education.net/pronote/eleve.html"
SCHOOL_URL = "https://9840394f.index-education.net/pronote/eleve.html"
DEVICE_NAME = "STUDYX local"
TAHITI = ZoneInfo("Pacific/Tahiti")
ALLOWED_HOSTS = {"demo.index-education.net", "9840394f.index-education.net"}
TARGET_HOST = contextvars.ContextVar("pronote_target_host", default=None)
NETWORK_LOCK = threading.RLock()


class ConnectorError(Exception):
    def __init__(self, code: str, message: str, status: int = 502, retry_after: Optional[int] = None):
        # Only our static, reviewed messages are ever exposed.
        super().__init__(code)
        self.code, self.message, self.status, self.retry_after = code, message, status, retry_after


def validate_url(value: str, expected_host: Optional[str] = None, entry: bool = False) -> str:
    try:
        parts = urlsplit(value)
        host, port = parts.hostname, parts.port
    except (ValueError, AttributeError):
        raise ConnectorError("INSTANCE_NOT_ALLOWED", "Adresse PRONOTE non autorisée.", 400) from None
    if (
        parts.scheme != "https" or host not in ALLOWED_HOSTS or port not in (None, 443)
        or parts.username or parts.password or parts.fragment or "\\" in value
        or (expected_host is not None and host != expected_host)
        or not parts.path.startswith("/pronote/")
        or any(item in parts.path.lower() for item in ("..", "%2e", "%2f", "%5c"))
    ):
        raise ConnectorError("INSTANCE_NOT_ALLOWED", "Adresse PRONOTE non autorisée.", 400)
    if entry and parts.path not in ("/pronote/eleve.html", "/pronote/mobile.eleve.html"):
        raise ConnectorError("INSTANCE_NOT_ALLOWED", "Utilise le QR code de l’espace élève autorisé.", 400)
    return str(host)


class GuardedSession(requests.sessions.Session):
    """All initial, refresh and API requests stay on the chosen official host.

    Redirects are rejected, including same-host redirects. PRONOTE's protocol is
    not an arbitrary URL fetcher. Environment proxies and insecure TLS are disabled.
    """
    def __init__(self):
        super().__init__()
        self.allowed_host = TARGET_HOST.get()
        if self.allowed_host not in ALLOWED_HOSTS:
            raise ConnectorError("INSTANCE_NOT_ALLOWED", "Instance PRONOTE manquante.", 400)
        self.trust_env = False

    def request(self, method, url, **kwargs):
        validate_url(url, self.allowed_host)
        kwargs.update(timeout=(5, 20), allow_redirects=False, verify=True)
        response = super().request(method, url, **kwargs)
        if response.is_redirect or response.is_permanent_redirect:
            response.close()
            raise ConnectorError("REDIRECT_BLOCKED", "PRONOTE demande une redirection non prise en charge.")
        response.raise_for_status()
        return response

    def send(self, request, **kwargs):
        validate_url(request.url, self.allowed_host)
        kwargs.update(timeout=(5, 20), allow_redirects=False, verify=True)
        return super().send(request, **kwargs)


# Scope the transport replacement to pronotepy's module, not global requests.
# Audited against the pinned 2.15.7: _Communication only uses requests.Session.
pronotepy.pronoteAPI.requests = SimpleNamespace(Session=GuardedSession)
for logger_name in ("pronotepy.pronoteAPI", "pronotepy.clients", "pronotepy.dataClasses", "urllib3.connectionpool"):
    logger = logging.getLogger(logger_name)
    logger.disabled = True


@contextmanager
def remote_call(host: str):
    # The library is synchronous and its clients must not be used concurrently.
    with NETWORK_LOCK:
        token = TARGET_HOST.set(host)
        try:
            yield
        except ConnectorError:
            raise
        except pe.MFAError:
            raise ConnectorError("SECOND_FACTOR_REQUIRED", "PRONOTE demande son code de sécurité. Saisis-le ou reconnecte-toi depuis PRONOTE.", 401) from None
        except (pe.QRCodeDecryptError, pe.CryptoError):
            raise ConnectorError("AUTH_FAILED", "QR code ou code de confirmation invalide ou expiré. Génère un nouveau QR code.", 401) from None
        except requests.RequestException:
            raise ConnectorError("UPSTREAM_UNAVAILABLE", "PRONOTE est injoignable. Réessaie plus tard ou utilise un fichier ICS.") from None
        except pe.PronoteAPIError as exc:
            code = getattr(exc, "pronote_error_code", None)
            if code in (10, 22):
                raise ConnectorError("SESSION_EXPIRED", "La session PRONOTE a expiré. Reconnecte-toi avec un nouveau QR code.", 401) from None
            if code == 25:
                raise ConnectorError("RATE_LIMITED", "PRONOTE demande de patienter avant de réessayer.", 429, 900) from None
            raise ConnectorError("UPSTREAM_INCOMPATIBLE", "Cette opération est indisponible sur cette version ou avec ces droits PRONOTE.") from None
        except (pe.DataError, KeyError, TypeError, ValueError, AttributeError):
            raise ConnectorError("UPSTREAM_INCOMPATIBLE", "Le format reçu de PRONOTE n’est pas encore compatible. Le mode ICS reste disponible.") from None
        finally:
            TARGET_HOST.reset(token)


def clean(value: Any, limit: int = 20000) -> str:
    if value is None:
        return ""
    text = html.unescape(re.sub(r"<[^>]*>", " ", str(value)))
    return unicodedata.normalize("NFC", text).strip()[:limit]


def stable_id(kind: str, *parts: Any) -> str:
    normalized = [unicodedata.normalize("NFC", str(part or "")).strip() for part in parts]
    return kind + "_" + hashlib.sha256(json.dumps(normalized, ensure_ascii=False).encode()).hexdigest()[:28]


def number(value: Any) -> Optional[float]:
    try:
        result = float(str(value).strip().replace(",", ".").replace("\u00a0", ""))
        return result if math.isfinite(result) else None
    except (ValueError, TypeError):
        return None


def day(value: Any) -> Optional[str]:
    if isinstance(value, (date, datetime)):
        return value.strftime("%Y-%m-%d")
    return None


def instant(value: datetime, source_zone: ZoneInfo) -> str:
    if not isinstance(value, datetime):
        raise ValueError("invalid lesson date")
    aware = value if value.tzinfo else value.replace(tzinfo=source_zone)
    return aware.astimezone(TAHITI).isoformat()


def subject(item: Any) -> str:
    return clean(getattr(getattr(item, "subject", None), "name", None), 300) or "Sans matière"


def close_client(client: Any) -> None:
    if client is None:
        return
    transport = getattr(getattr(client, "communication", None), "session", None)
    if transport:
        transport.close()
        transport.cookies.clear()
    # Best-effort removal of references. Python cannot guarantee zeroization.
    for attr in ("password", "account_pin", "username"):
        if hasattr(client, attr):
            setattr(client, attr, "")


class PronoteService:
    def demo(self):
        with remote_call("demo.index-education.net"):
            client = pronotepy.Client(DEMO_URL, username="demonstration", password="pronotevs")
            if not client.logged_in:
                close_client(client)
                raise ConnectorError("AUTH_FAILED", "La connexion à la démonstration PRONOTE a échoué.", 401)
            return client

    def password_login(self, username: str, password: str, account_pin: Optional[str], instance: str):
        host = validate_url(instance, entry=True)
        with remote_call(host):
            client = pronotepy.Client(instance, username=username, password=password,
                account_pin=account_pin, device_name=DEVICE_NAME)
            if not client.logged_in:
                close_client(client)
                raise ConnectorError("AUTH_FAILED", "Identifiant, mot de passe ou vérification PRONOTE refusés.", 401)
            # Keep the authenticated transport only. No password-based auto re-login.
            client.password = ""
            client.account_pin = None
            client._studyx_direct_login = True
            return client

    def qr(self, qr: dict, pin: str, account_pin: Optional[str]):
        host = validate_url(qr["url"], entry=True)
        with remote_call(host):
            client = pronotepy.Client.qrcode_login(
                qr_code=qr, pin=pin, uuid=str(uuid.uuid4()), account_pin=account_pin,
                device_name=DEVICE_NAME, skip_2fa=False,
            )
            if not client.logged_in:
                close_client(client)
                raise ConnectorError("AUTH_FAILED", "La connexion PRONOTE a échoué. Génère un nouveau QR code.", 401)
            client.account_pin = None
            return client

    @staticmethod
    def _link_credentials(credentials: dict, instance: str) -> dict:
        """Return only the tuple required by pronotepy's mobile token login."""
        invalid = ConnectorError(
            "SESSION_EXPIRED",
            "L’association PRONOTE n’est plus utilisable. Relie ton compte à nouveau.",
            401,
        )
        if not isinstance(credentials, dict):
            raise invalid
        lengths = {"pronote_url": 2048, "username": 4096, "password": 8192, "uuid": 36}
        result = {key: credentials.get(key) for key in lengths}
        if any(not isinstance(value, str) or not 0 < len(value) <= lengths[key]
               for key, value in result.items()):
            raise invalid
        try:
            if str(uuid.UUID(result["uuid"])) != result["uuid"]:
                raise invalid
        except ValueError:
            raise invalid from None

        identifier = credentials.get("client_identifier")
        if identifier is not None and (not isinstance(identifier, str) or len(identifier) > 4096):
            raise invalid
        result["client_identifier"] = identifier
        validate_url(result["pronote_url"], validate_url(instance, entry=True), entry=True)
        return result

    def export_link(self, client: Any, instance: str) -> Optional[dict]:
        if not getattr(client, "logged_in", False) or getattr(client, "login_mode", "") != "token":
            return None
        return self._link_credentials(client.export_credentials(), instance)

    def make_persistent(self, client: Any, instance: str, account_pin: Optional[str] = None):
        """Register an authenticated direct session as a mobile device if supported."""
        if not getattr(client, "_studyx_direct_login", False) or not client.logged_in:
            return client

        host = validate_url(instance, entry=True)
        pin = f"{secrets.randbelow(10_000):04d}"
        mobile_client = None
        try:
            with remote_call(host):
                qr_data = client.request_qr_code_data(pin)
                validate_url(qr_data["url"], host, entry=True)
                mobile_client = self.qr(qr_data, pin, account_pin)
                if self.account_key(mobile_client, instance) != self.account_key(client, instance):
                    close_client(mobile_client)
                    return client
                if not self.export_link(mobile_client, instance):
                    close_client(mobile_client)
                    return client
            return mobile_client
        except ConnectorError:
            # Device registration is optional. The original authenticated client
            # can still synchronize if this server does not issue mobile tokens.
            close_client(mobile_client)
            return client

    def resume_link(self, credentials: dict, instance: str):
        checked = self._link_credentials(credentials, instance)
        host = validate_url(instance, entry=True)
        with remote_call(host):
            client = pronotepy.Client.token_login(**checked, device_name=DEVICE_NAME)
            if not client.logged_in:
                close_client(client)
                raise ConnectorError("SESSION_EXPIRED", "PRONOTE demande une nouvelle connexion.", 401)
            client.account_pin = None
            return client

    def account_key(self, client: Any, instance: str) -> str:
        # Names never leave the backend. IDs from the library change on re-login.
        return stable_id("account", instance, client.info.name, client.info.class_name)

    def snapshot(self, client: Any, mode: str, instance: str, account_key: str, start: date, end: date) -> dict:
        host = validate_url(instance, entry=True)
        source_zone = ZoneInfo("Europe/Paris" if mode == "demo" else "Pacific/Tahiti")
        warnings = []
        with remote_call(host):
            if not getattr(client, "_studyx_direct_login", False):
                client.session_check()
            if not client.logged_in:
                raise ConnectorError("SESSION_EXPIRED", "La session PRONOTE a expiré. Reconnecte-toi.", 401)
            periods, grades, evaluations = [], [], []
            source_periods = list(client.periods)
            if len(source_periods) > 24:
                raise ConnectorError("UPSTREAM_INCOMPATIBLE", "Le nombre de périodes dépasse la limite du connecteur.")
            for period in source_periods:
                name = clean(period.name, 300)
                pid = stable_id("period", name, day(period.start), day(period.end))
                periods.append({"id": pid, "name": name, "start": day(period.start), "end": day(period.end), "gradesComplete": True, "evaluationsComplete": True})
                try:
                    for item in period.grades:
                        title, item_day, subj = clean(item.comment, 2000), day(item.date), subject(item)
                        grades.append({
                            "id": stable_id("grade", pid, subj, item_day, title, clean(item.out_of), clean(item.grade), clean(item.coefficient)),
                            "subject": subj, "date": item_day, "title": title,
                            "value": number(item.grade), "valueLabel": clean(item.grade, 100),
                            "outOf": number(item.out_of), "coefficient": number(item.coefficient),
                            "periodId": pid, "isBonus": bool(item.is_bonus), "isOptional": bool(item.is_optionnal),
                        })
                except pe.UnsupportedOperation:
                    periods[-1]["gradesComplete"] = False
                    warnings.append({"code": "GRADES_UNAVAILABLE", "message": "Les notes ne sont pas accessibles pour cette période."})
                try:
                    for item in period.evaluations:
                        title, item_day, subj = clean(item.name, 2000), day(item.date), subject(item)
                        acquisitions = [{"name": clean(a.name or a.domain, 2000), "level": clean(a.level, 300), "value": number(a.level)} for a in item.acquisitions]
                        evaluations.append({
                            "id": stable_id("evaluation", pid, subj, item_day, title), "subject": subj,
                            "date": item_day, "title": title, "description": clean(item.description),
                            "coefficient": number(item.coefficient), "periodId": pid, "acquisitions": acquisitions,
                        })
                except pe.UnsupportedOperation:
                    periods[-1]["evaluationsComplete"] = False
                    warnings.append({"code": "EVALUATIONS_UNAVAILABLE", "message": "Les évaluations de compétences ne sont pas accessibles pour cette période."})
            lessons = []
            for item in client.lessons(start, end):
                subj, begins, ends = subject(item), instant(item.start, source_zone), instant(item.end, source_zone)
                lessons.append({
                    "id": stable_id("lesson", subj, begins, ends, clean(getattr(item, "group_name", None))),
                    "subject": subj, "start": begins, "end": ends,
                    "room": clean(item.classroom, 300), "teacher": clean(item.teacher_name, 300),
                    "canceled": bool(item.canceled), "status": clean(item.status, 300),
                    "groups": [clean(group, 300) for group in (getattr(item, "group_names", None) or [])],
                    "sourceCycle": None,
                })
            homework = []
            for item in client.homework(start, end):
                subj, item_day, description = subject(item), day(item.date), clean(item.description)
                homework.append({"id": stable_id("homework", subj, item_day, description), "subject": subj, "date": item_day, "description": description, "done": bool(item.done)})
        return {
            "schema": 1, "source": "pronote", "mode": mode, "instance": instance,
            "accountKey": account_key, "timezone": "Pacific/Tahiti", "sourceTimezone": str(source_zone),
            "syncedAt": datetime.now(TAHITI).isoformat(), "window": {"start": start.isoformat(), "end": end.isoformat()},
            "periods": periods, "lessons": self._dedupe(lessons), "homework": self._dedupe(homework),
            "grades": self._dedupe(grades), "evaluations": self._dedupe(evaluations), "warnings": warnings,
        }

    @staticmethod
    def _dedupe(items: list) -> list:
        # Exact semantic duplicates collapse; modified values replace previous ones.
        # Indistinguishable same-day tests with identical titles cannot be resolved
        # reliably without stable upstream identities; this limitation is documented.
        return list({item["id"]: item for item in items}.values())
