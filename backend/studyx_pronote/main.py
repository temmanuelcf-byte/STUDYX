from __future__ import annotations

import json
import re
import secrets
import threading
import time
from dataclasses import dataclass, field
from contextlib import asynccontextmanager
from datetime import date, datetime, timedelta
from typing import Any, Dict, Optional, Union

from fastapi import FastAPI, Request, Response
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator
from starlette.middleware.trustedhost import TrustedHostMiddleware

from .identity import configured_verifier
from .link_vault import PronoteLinkVault
from .service import ConnectorError, DEMO_URL, SCHOOL_URL, TAHITI, PronoteService, close_client, validate_url

COOKIE = "studyx_pronote_local"
ACCOUNT_ID = re.compile(r"^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$")
RECONNECT_ERRORS = {"SESSION_EXPIRED", "AUTH_FAILED", "SECOND_FACTOR_REQUIRED", "ACCOUNT_PIN_REQUIRED"}
PREFIX = "/api/pronote"
WORKSPACE = re.compile(r"^(guest|[a-zA-Z0-9][a-zA-Z0-9_-]{0,127})$")


@dataclass
class Settings:
    origins: tuple = ("http://127.0.0.1:5174", "http://localhost:5174", "http://127.0.0.1:4173", "http://localhost:4173", "http://127.0.0.1:5177", "http://127.0.0.1:4180")
    session_seconds: int = 3600
    minimum_sync_seconds: int = 300
    max_sessions: int = 32
    allowed_hosts: tuple = ("127.0.0.1", "localhost", "testserver")
    require_account: bool = False
    secure_cookie: bool = False
    cleanup_seconds: float = 30
    account_session_seconds: int = 43200


@dataclass
class Session:
    workspace: str
    csrf: str = field(default_factory=lambda: secrets.token_urlsafe(32))
    expires: float = 0
    client: Any = None
    mode: Optional[str] = None
    instance: Optional[str] = None
    account_key: Optional[str] = None
    last_sync: Optional[str] = None
    last_sync_clock: float = 0
    link_state: Optional[str] = None
    remember: bool = False
    resume_after: float = 0
    snapshot: Optional[dict] = None
    lock: Any = field(default_factory=threading.RLock)

    def clear(self):
        close_client(self.client)
        self.client = self.mode = self.instance = self.account_key = self.snapshot = self.last_sync = None
        self.last_sync_clock = 0


class EmptyBody(BaseModel):
    model_config = ConfigDict(extra="forbid")


class QRBody(BaseModel):
    model_config = ConfigDict(extra="forbid")
    qrCode: Union[Dict[str, str], str] = Field(repr=False)
    pin: str = Field(pattern=r"^\d{4}$", repr=False)
    accountPin: Optional[str] = Field(default=None, min_length=4, max_length=128, repr=False)

    @field_validator("qrCode")
    @classmethod
    def parse_qr(cls, value):
        if isinstance(value, str):
            if len(value) > 16000:
                raise ValueError("invalid QR")
            try:
                value = json.loads(value)
            except (ValueError, TypeError):
                raise ValueError("invalid QR") from None
        if not isinstance(value, dict) or not all(isinstance(value.get(k), str) for k in ("login", "jeton", "url")):
            raise ValueError("invalid QR")
        if not (0 < len(value["login"]) <= 4096 and 0 < len(value["jeton"]) <= 8192 and len(value["url"]) <= 2048):
            raise ValueError("invalid QR")
        if not all(re.fullmatch(r"[0-9a-fA-F]+", value[key]) and len(value[key]) % 2 == 0 for key in ("login", "jeton")):
            raise ValueError("invalid QR")
        validate_url(value["url"], entry=True)
        return {key: value[key] for key in ("login", "jeton", "url")}


class PasswordBody(BaseModel):
    model_config = ConfigDict(extra="forbid")
    username: str = Field(min_length=1, max_length=256, repr=False)
    password: str = Field(min_length=1, max_length=1024, repr=False)
    accountPin: Optional[str] = Field(default=None, min_length=4, max_length=128, repr=False)
    demo: bool = False


class SyncBody(BaseModel):
    model_config = ConfigDict(extra="forbid")
    start: Optional[date] = None
    end: Optional[date] = None

    @model_validator(mode="after")
    def window(self):
        if self.start and self.end and (self.end < self.start or (self.end - self.start).days > 62):
            raise ValueError("invalid range")
        return self


def create_app(service=None, settings=None, clock=time.time, verify_account=None, vault=None):
    settings = settings or Settings()
    service = service or PronoteService()
    sessions: Dict[str, Session] = {}
    store_lock = threading.RLock()
    throttle_lock = threading.Lock()
    connection_attempts = []  # process-wide throttle, survives anonymous cookie rotation

    def purge_expired():
        with store_lock:
            for sid, session in list(sessions.items()):
                if session.expires <= clock():
                    with session.lock:
                        session.clear()
                    sessions.pop(sid, None)

    @asynccontextmanager
    async def lifespan(app):
        stop = threading.Event()

        def cleanup():
            while not stop.wait(settings.cleanup_seconds):
                purge_expired()

        worker = threading.Thread(target=cleanup, name="studyx-session-cleanup", daemon=True)
        worker.start()
        try:
            yield
        finally:
            stop.set()
            worker.join(timeout=1)
            with store_lock:
                for session in sessions.values():
                    with session.lock:
                        session.clear()
                sessions.clear()

    app = FastAPI(title="STUDYX PRONOTE local", version="1.0.0", docs_url=None, redoc_url=None, openapi_url=None, lifespan=lifespan)
    app.state.sessions, app.state.service, app.state.settings = sessions, service, settings

    app.add_middleware(TrustedHostMiddleware, allowed_hosts=list(settings.allowed_hosts))
    app.add_middleware(CORSMiddleware, allow_origins=list(settings.origins), allow_credentials=True, allow_methods=["GET", "POST"], allow_headers=["Authorization", "Content-Type", "X-STUDYX-CSRF", "X-STUDYX-Workspace"])

    @app.exception_handler(ConnectorError)
    async def connector_error(request, exc):
        error = {"code": exc.code, "message": exc.message}
        headers = {"Cache-Control": "no-store"}
        if exc.retry_after is not None:
            error["retryAfterSeconds"] = exc.retry_after
            headers["Retry-After"] = str(exc.retry_after)
        return JSONResponse({"error": error}, status_code=exc.status, headers=headers)

    @app.exception_handler(RequestValidationError)
    async def invalid_request(request, exc):
        # Pydantic's default errors echo input values; QR/token input must not leak.
        return JSONResponse({"error": {"code": "INVALID_INPUT", "message": "Vérifie le QR code, son code de confirmation et les dates."}}, status_code=422, headers={"Cache-Control": "no-store"})

    @app.middleware("http")
    async def boundary(request: Request, call_next):
        if request.url.path.startswith(PREFIX):
            origin = request.headers.get("origin")
            # Same-origin fetch GET may omit Origin. Fetch-Metadata + exact referer
            # also establishes trusted origin; CLI/tests must send Origin explicitly.
            referer = request.headers.get("referer", "")
            trusted_referer = any(referer.startswith(o + "/") for o in settings.origins)
            if origin not in settings.origins and not (origin is None and trusted_referer and request.headers.get("sec-fetch-site") == "same-origin"):
                return JSONResponse({"error": {"code": "ORIGIN_DENIED", "message": "Origine de la requête non autorisée."}}, status_code=403)
            length = request.headers.get("content-length", "0")
            if not length.isdigit() or int(length) > 24000:
                return JSONResponse({"error": {"code": "INVALID_INPUT", "message": "Requête trop volumineuse."}}, status_code=413)
            # Check actual streamed body as Content-Length is not a security bound.
            if request.method == "POST":
                chunks, size = [], 0
                async for chunk in request.stream():
                    size += len(chunk)
                    if size > 24000:
                        return JSONResponse({"error": {"code": "INVALID_INPUT", "message": "Requête trop volumineuse."}}, status_code=413)
                    chunks.append(chunk)
                request._body = b"".join(chunks)
        try:
            response = await call_next(request)
        except Exception:
            # No raw traceback can include QR, credentials, URLs or remote response.
            return JSONResponse({"error": {"code": "BACKEND_ERROR", "message": "Le connecteur local a rencontré une erreur."}}, status_code=500)
        response.headers.update({"Cache-Control": "no-store", "Pragma": "no-cache", "X-Content-Type-Options": "nosniff", "Referrer-Policy": "no-referrer"})
        return response

    def workspace(request: Request) -> str:
        value = request.headers.get("x-studyx-workspace", "")
        if not WORKSPACE.fullmatch(value):
            raise ConnectorError("WORKSPACE_REQUIRED", "Compte STUDYX manquant.", 400)
        if value == "guest":
            if settings.require_account:
                raise ConnectorError("STUDYX_AUTH_REQUIRED", "Connecte-toi à ton compte STUDYX.", 401)
            return value
        authorization = request.headers.get("authorization", "")
        if not ACCOUNT_ID.fullmatch(value) or not authorization.startswith("Bearer ") or len(authorization) > 8192:
            raise ConnectorError("STUDYX_AUTH_REQUIRED", "Reconnecte-toi à ton compte STUDYX.", 401)
        if verify_account is None:
            raise ConnectorError("AUTH_UNAVAILABLE", "La vérification du compte STUDYX est indisponible.", 503)
        if verify_account(authorization[7:]) != value:
            raise ConnectorError("STUDYX_AUTH_REQUIRED", "Reconnecte-toi à ton compte STUDYX.", 401)
        return value

    def attach_cookie(response: Response, sid: str):
        response.set_cookie(COOKIE, sid, max_age=settings.session_seconds, httponly=True, secure=settings.secure_cookie, samesite="strict", path=PREFIX)

    def lifetime(session: Session):
        return settings.session_seconds if session.workspace == "guest" else settings.account_session_seconds

    def get_session(request: Request, response: Response, anonymous=False):
        ws, now = workspace(request), clock()
        is_guest = ws == "guest"
        sid = "guest:" + request.cookies.get(COOKIE, "") if is_guest else "account:" + ws
        purge_expired()
        with store_lock:
            session = sessions.get(sid)
            if session is None:
                if not anonymous:
                    raise ConnectorError("SESSION_EXPIRED", "La session locale a expiré. Recharge les paramètres PRONOTE.", 401)
                if len(sessions) >= settings.max_sessions:
                    raise ConnectorError("RATE_LIMITED", "Trop de sessions locales. Réessaie plus tard.", 429, 60)
                if is_guest:
                    sid = "guest:" + secrets.token_urlsafe(32)
                session = Session(workspace=ws)
                sessions[sid] = session
            session.expires = now + lifetime(session)
            if is_guest:
                attach_cookie(response, sid.removeprefix("guest:"))
            return sid, session

    def mutation(request, response):
        sid, session = get_session(request, response)
        if not secrets.compare_digest(request.headers.get("x-studyx-csrf", ""), session.csrf):
            raise ConnectorError("CSRF_INVALID", "Recharge les paramètres PRONOTE avant de réessayer.", 403)
        return sid, session

    def load_link(session):
        if session.workspace == "guest" or vault is None:
            return None
        try:
            result = vault.get(session.workspace)
            if session.link_state == "unavailable":
                session.link_state = None
            return result
        except (RuntimeError, OSError, ValueError):
            session.link_state = "unavailable"
            return None

    def save_link(session):
        if not session.remember or session.workspace == "guest" or vault is None:
            return
        try:
            credentials = service.export_link(session.client, session.instance)
            if credentials is None:
                return
            record = {"instance": session.instance, "accountKey": session.account_key, "credentials": credentials}
            if vault.get(session.workspace) != record:
                vault.put(session.workspace, record)
            session.link_state = "active"
        except (ConnectorError, RuntimeError, OSError, ValueError):
            session.link_state = "unavailable"

    def delete_link(session):
        if session.workspace == "guest" or vault is None:
            return
        try:
            vault.delete(session.workspace)
        except (RuntimeError, OSError, ValueError):
            raise ConnectorError("LINK_STORAGE_UNAVAILABLE", "Le Trousseau n’a pas pu retirer la connexion PRONOTE.", 503) from None

    def status(session):
        now = clock()
        if not session.client and session.link_state not in ("reconnect", "remembered"):
            link = load_link(session)
            if link:
                session.link_state = "remembered"
            elif session.link_state == "unavailable":
                # Recheck access on later requests if the Keychain was locked.
                pass
            else:
                session.link_state = "temporary"
        retry = max(0, int(settings.minimum_sync_seconds - (now - session.last_sync_clock)) + 1) if session.last_sync_clock else 0
        return {"connected": session.client is not None, "mode": session.mode, "instance": session.instance, "accountKey": session.account_key, "timezone": "Pacific/Tahiti", "csrfToken": session.csrf, "lastSync": session.last_sync, "expiresAt": datetime.fromtimestamp(session.expires, TAHITI).isoformat(), "minimumSyncSeconds": settings.minimum_sync_seconds, "retryAfterSeconds": retry, "linked": session.link_state in ("active", "remembered"), "linkState": session.link_state or "temporary"}

    @app.get(PREFIX + "/status")
    def read_status(request: Request, response: Response):
        _, session = get_session(request, response, anonymous=True)
        with session.lock:
            return status(session)

    def connect(request, response, mode, body=None):
        _, session = mutation(request, response)
        with session.lock:
            now = clock()
            with throttle_lock:
                connection_attempts[:] = [t for t in connection_attempts if now - t < 900]
                if len(connection_attempts) >= 5:
                    raise ConnectorError("RATE_LIMITED", "Patiente avant de retenter une connexion PRONOTE.", 429, max(1, int(900 - (now - connection_attempts[0]))))
                connection_attempts.append(now)
            # The visible demo remains a temporary session. Existing personal links are retained.
            if isinstance(body, PasswordBody):
                instance = DEMO_URL if body.demo else SCHOOL_URL
                client = service.password_login(body.username, body.password, body.accountPin, instance)
                body.password = ""
            elif body is not None:
                instance = DEMO_URL if mode == "demo" else SCHOOL_URL
                client = service.qr(body.qrCode, body.pin, body.accountPin)
            else:
                instance = DEMO_URL
                client = service.demo()
            remember = mode == "school" and session.workspace != "guest" and vault is not None
            if remember and isinstance(body, PasswordBody):
                previous = client
                try:
                    client = service.make_persistent(previous, instance, body.accountPin)
                except ConnectorError:
                    client = previous
                if client is not previous:
                    close_client(previous)
            try:
                account_key = service.account_key(client, instance)
            except Exception:
                close_client(client)
                raise ConnectorError("UPSTREAM_INCOMPATIBLE", "L’identité du compte PRONOTE n’est pas disponible.") from None
            existing = None
            if remember:
                existing = load_link(session)
                if existing and existing.get("accountKey") != account_key:
                    try:
                        delete_link(session)
                    except ConnectorError:
                        close_client(client)
                        raise
            session.clear()
            session.client, session.mode, session.instance, session.account_key = client, mode, instance, account_key
            session.expires = now + lifetime(session)
            session.link_state, session.remember = ("active" if remember and existing and existing.get("accountKey") == account_key else "temporary"), remember
            session.resume_after = 0
            save_link(session)
            return status(session)

    @app.post(PREFIX + "/resume")
    def resume(body: EmptyBody, request: Request, response: Response):
        _, session = mutation(request, response)
        with session.lock:
            if session.client is not None:
                return status(session)
            link = load_link(session)
            if not link:
                return status(session)
            now = clock()
            if session.resume_after > now:
                raise ConnectorError("RATE_LIMITED", "Patiente avant la prochaine reprise PRONOTE.", 429, max(1, int(session.resume_after - now) + 1))
            session.resume_after = now + settings.minimum_sync_seconds
            client = None
            try:
                if link.get("instance") != SCHOOL_URL:
                    raise ConnectorError("AUTH_FAILED", "Connexion PRONOTE à renouveler.", 401)
                client = service.resume_link(link["credentials"], SCHOOL_URL)
                if service.account_key(client, SCHOOL_URL) != link.get("accountKey"):
                    raise ConnectorError("AUTH_FAILED", "Connexion PRONOTE à renouveler.", 401)
            except (KeyError, TypeError, ValueError):
                close_client(client)
                delete_link(session)
                session.link_state = "reconnect"
                return status(session)
            except ConnectorError as error:
                close_client(client)
                if error.code not in RECONNECT_ERRORS:
                    raise
                delete_link(session)
                session.link_state = "reconnect"
                return status(session)
            session.client, session.mode, session.instance = client, "school", SCHOOL_URL
            session.account_key = link["accountKey"]
            session.remember = True
            session.resume_after = 0
            save_link(session)
            return status(session)

    @app.post(PREFIX + "/connect/demo")
    def connect_demo(body: EmptyBody, request: Request, response: Response):
        return connect(request, response, "demo")

    @app.post(PREFIX + "/connect/password")
    def connect_password(body: PasswordBody, request: Request, response: Response):
        try:
            return connect(request, response, "demo" if body.demo else "school", body)
        finally:
            body.password = ""
            body.accountPin = None

    @app.post(PREFIX + "/connect/qr")
    def connect_qr(body: QRBody, request: Request, response: Response):
        mode = "demo" if validate_url(body.qrCode["url"], entry=True) == "demo.index-education.net" else "school"
        return connect(request, response, mode, body)

    @app.post(PREFIX + "/sync")
    def sync(body: SyncBody, request: Request, response: Response):
        _, session = mutation(request, response)
        with session.lock:
            if session.client is None:
                raise ConnectorError("SESSION_EXPIRED", "Connecte PRONOTE avant de synchroniser.", 401)
            now = clock()
            if session.last_sync_clock and now - session.last_sync_clock < settings.minimum_sync_seconds:
                retry = max(1, int(settings.minimum_sync_seconds - (now - session.last_sync_clock)) + 1)
                raise ConnectorError("RATE_LIMITED", "Les données viennent d’être synchronisées. Patiente avant la prochaine mise à jour.", 429, retry)
            today = datetime.now(TAHITI).date()
            start, end = body.start or today - timedelta(days=7), body.end or today + timedelta(days=35)
            if session.mode == "demo" and body.start is None and body.end is None:
                start = getattr(session.client, "start_day", today)
                if isinstance(start, datetime):
                    start = start.date()
                end = start + timedelta(days=14)
            if end < start or (end - start).days > 62:
                raise ConnectorError("INVALID_INPUT", "Choisis une période de 63 jours au maximum.", 422)
            # Start the cooldown even if upstream fails; do not hammer an outage.
            session.last_sync_clock = now
            try:
                data = service.snapshot(session.client, session.mode, session.instance, session.account_key, start, end)
            except ConnectorError as exc:
                if exc.code in RECONNECT_ERRORS:
                    session.clear()
                    if session.remember:
                        # The next status can offer one controlled resume with the saved token.
                        session.link_state = None
                else:
                    save_link(session)
                raise
            save_link(session)
            previous = session.snapshot
            data["changes"] = {"newHomeworkIds": [], "newGradeIds": []}
            if previous:
                for key, result_key in (("homework", "newHomeworkIds"), ("grades", "newGradeIds")):
                    known = {item["id"] for item in previous[key]}
                    data["changes"][result_key] = [item["id"] for item in data[key] if item["id"] not in known]
            session.snapshot, session.last_sync = data, data["syncedAt"]
            session.expires = now + lifetime(session)
            return data

    @app.post(PREFIX + "/disconnect")
    def disconnect(body: EmptyBody, request: Request, response: Response):
        ws = workspace(request)
        sid = "guest:" + request.cookies.get(COOKIE, "") if ws == "guest" else "account:" + ws
        with store_lock:
            session = sessions.get(sid)
            if session:
                if not secrets.compare_digest(request.headers.get("x-studyx-csrf", ""), session.csrf):
                    raise ConnectorError("CSRF_INVALID", "Recharge les paramètres PRONOTE avant de réessayer.", 403)
                with session.lock:
                    delete_link(session)
                    session.clear()
                    sessions.pop(sid, None)
            elif ws != "guest":
                raise ConnectorError("SESSION_EXPIRED", "Recharge les paramètres PRONOTE avant de déconnecter.", 401)
        if ws == "guest":
            response.delete_cookie(COOKIE, path=PREFIX, httponly=True, secure=settings.secure_cookie, samesite="strict")
        return {"disconnected": True}

    return app


app = create_app(verify_account=configured_verifier(), vault=PronoteLinkVault())


def run():
    import uvicorn
    # Local-only by design. A future public service requires separate auth,
    # legal approval and a reviewed HTTPS reverse proxy; no insecure bind flag.
    uvicorn.run("studyx_pronote.main:app", host="127.0.0.1", port=8765, access_log=False, log_level="warning")


if __name__ == "__main__":
    run()
