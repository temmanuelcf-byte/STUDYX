from types import SimpleNamespace

import pytest

from studyx_pronote.link_vault import PronoteLinkVault
from studyx_pronote.service import ConnectorError, DEMO_URL, SCHOOL_URL, PronoteService
from studyx_sync.vault import KeychainVault


def token_client(**overrides):
    payload = {
        "pronote_url": SCHOOL_URL.replace("eleve.html", "mobile.eleve.html") + "?login=true",
        "username": "fixture-login",
        "password": "fixture-rotating-token",
        "uuid": "d8ea6a3c-5c22-4b38-bb73-50143231da8d",
        "client_identifier": "fixture-client",
        "account_pin": "fixture-never-export",
    }
    values = {
        "logged_in": True,
        "login_mode": "token",
        "account_pin": "fixture-transient-pin",
        "info": SimpleNamespace(name="Compte de test", class_name="Classe de test"),
        "export_credentials": lambda: payload,
    }
    return SimpleNamespace(**{**values, **overrides})


def test_only_mobile_credentials_can_be_exported():
    service = PronoteService()
    assert service.export_link(token_client(login_mode="normal"), SCHOOL_URL) is None

    exported = service.export_link(token_client(), SCHOOL_URL)
    assert set(exported) == {"pronote_url", "username", "password", "uuid", "client_identifier"}
    assert exported["password"] == "fixture-rotating-token"


def test_password_session_is_converted_with_an_ephemeral_qr(monkeypatch):
    service = PronoteService()
    requested = []

    def request_qr(pin):
        requested.append(pin)
        return {"login": "ab", "jeton": "cd", "url": SCHOOL_URL}

    direct = token_client(_studyx_direct_login=True, login_mode="normal", request_qr_code_data=request_qr)
    mobile = token_client()
    monkeypatch.setattr(
        service,
        "qr",
        lambda qr, pin, account_pin: mobile if pin == requested[0] and account_pin == "1234" else None,
    )

    assert service.make_persistent(direct, SCHOOL_URL, account_pin="1234") is mobile
    assert len(requested) == 1 and len(requested[0]) == 4 and requested[0].isdigit()
    assert direct.logged_in


def test_refused_device_conversion_keeps_the_authenticated_direct_client():
    service = PronoteService()
    direct = token_client(
        _studyx_direct_login=True,
        login_mode="normal",
        request_qr_code_data=lambda pin: {"login": "ab", "jeton": "cd", "url": DEMO_URL},
    )
    assert service.make_persistent(direct, SCHOOL_URL) is direct


def test_resume_preserves_device_identity_and_excludes_stored_pin(monkeypatch):
    service = PronoteService()
    mobile = token_client()
    calls = []

    def fake_login(**args):
        calls.append(args)
        return mobile

    monkeypatch.setattr("studyx_pronote.service.pronotepy.Client.token_login", fake_login)
    credentials = mobile.export_credentials()
    assert service.resume_link(credentials, SCHOOL_URL) is mobile
    assert mobile.account_pin is None
    assert calls[0]["uuid"] == credentials["uuid"]
    assert "account_pin" not in calls[0]
    assert service.export_link(mobile, SCHOOL_URL)["password"] == credentials["password"]
    with pytest.raises(ConnectorError, match="INSTANCE_NOT_ALLOWED"):
        service.resume_link({**credentials, "pronote_url": DEMO_URL}, SCHOOL_URL)
    assert len(calls) == 1


def test_vault_uses_dedicated_service_and_account(monkeypatch):
    calls = []
    monkeypatch.setattr(
        KeychainVault, "put",
        lambda vault, name, value: calls.append((vault.service, name, value)),
    )
    vault = PronoteLinkVault()
    vault.put("account-A", {"mode": "school"})
    assert calls == [(b"STUDYX PRONOTE linked device", "account:account-A", {"mode": "school"})]
    with pytest.raises(ValueError, match="PRONOTE_LINK_ACCOUNT_REQUIRED"):
        vault.put("guest", {})
