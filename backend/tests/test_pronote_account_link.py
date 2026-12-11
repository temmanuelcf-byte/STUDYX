from copy import deepcopy
from types import SimpleNamespace

from fastapi.testclient import TestClient

from studyx_pronote.main import PREFIX, Settings, create_app
from studyx_pronote.service import ConnectorError
from test_connector import FakeService, HEADERS


ALICE = "aaaaaaaa-0000-0000-0000-000000000001"
BOB = "bbbbbbbb-0000-0000-0000-000000000002"
QR = {"qrCode": {"url": "https://9840394f.index-education.net/pronote/eleve.html", "login": "aa", "jeton": "bb"}, "pin": "1234"}


class Vault:
    def __init__(self):
        self.rows = {}

    def get(self, workspace):
        return deepcopy(self.rows.get(workspace))

    def put(self, workspace, value):
        self.rows[workspace] = deepcopy(value)

    def delete(self, workspace):
        self.rows.pop(workspace, None)


class LinkService(FakeService):
    def __init__(self):
        super().__init__()
        self.resumes = 0
        self.resume_error = None
        self.rotation = 0

    def export_link(self, client, instance):
        return {"fixtureToken": f"PRIVATE_DEVICE_{self.rotation}"}

    def resume_link(self, credentials, instance):
        self.resumes += 1
        if self.resume_error:
            raise self.resume_error
        assert credentials == {"fixtureToken": f"PRIVATE_DEVICE_{self.rotation}"}
        self.rotation += 1
        return SimpleNamespace(username="fixture")

    def password_login(self, username, password, pin, instance):
        return SimpleNamespace(username="fixture", password="")

    def make_persistent(self, client, instance, account_pin):
        return SimpleNamespace(username="fixture")

    def snapshot(self, *args):
        self.rotation += 1
        return super().snapshot(*args)


def app_for(service, vault, now=None):
    return create_app(
        service, Settings(),
        clock=lambda: now[0] if now else 10_000,
        verify_account={"alice-login": ALICE, "alice-returned": ALICE, "bob-login": BOB}.get,
        vault=vault,
    )


def request(client, route, workspace=ALICE, token="alice-login", body=None, csrf=None):
    headers = {**HEADERS, "X-STUDYX-Workspace": workspace}
    if token:
        headers["Authorization"] = f"Bearer {token}"
    if csrf:
        headers["X-STUDYX-CSRF"] = csrf
    if body is None:
        return client.get(PREFIX + route, headers=headers)
    return client.post(PREFIX + route, headers=headers, json=body)


def enroll(client, route="/connect/qr", payload=QR):
    opening = request(client, "/status")
    csrf = opening.json()["csrfToken"]
    response = request(client, route, body=payload, csrf=csrf)
    assert response.status_code == 200
    assert response.json()["linked"] is True
    assert "PRIVATE_DEVICE" not in response.text
    return csrf


def test_same_studyx_account_reopens_with_new_browser_and_other_account_is_isolated():
    service, vault = LinkService(), Vault()
    with TestClient(app_for(service, vault)) as client:
        enroll(client)
        assert request(client, "/status", "guest", None).json()["connected"] is False
        assert request(client, "/status", BOB, "bob-login").json()["connected"] is False
        assert request(client, "/status", ALICE, "bob-login").status_code == 401
        assert request(client, "/status", ALICE, None).status_code == 401
        client.cookies.clear()
        assert request(client, "/status", ALICE, "alice-returned").json()["connected"] is True
        assert service.resumes == 0
    assert set(vault.rows) == {ALICE}


def test_restart_restores_and_rotates_credential_and_disconnect_forgets_link():
    service, vault = LinkService(), Vault()
    with TestClient(app_for(service, vault)) as client:
        enroll(client, "/connect/password", {"username": "fixture", "password": "NEVER_SAVE"})
    with TestClient(app_for(service, vault)) as client:
        status = request(client, "/status").json()
        assert status["linked"] is True and status["linkState"] == "remembered" and not status["connected"]
        assert request(client, "/resume", body={}, csrf="wrong").status_code == 403
        csrf = status["csrfToken"]
        restored = request(client, "/resume", body={}, csrf=csrf)
        assert restored.status_code == 200 and restored.json()["connected"]
        assert vault.rows[ALICE]["credentials"] == {"fixtureToken": "PRIVATE_DEVICE_1"}
        assert "NEVER_SAVE" not in str(vault.rows)
        assert request(client, "/sync", body={}, csrf=csrf).status_code == 200
        assert vault.rows[ALICE]["credentials"] == {"fixtureToken": "PRIVATE_DEVICE_2"}
        assert request(client, "/disconnect", body={}, csrf=csrf).status_code == 200
        assert vault.rows == {}


def test_transient_resume_failure_keeps_link_and_rejected_token_is_forgotten():
    service, vault, now = LinkService(), Vault(), [10_000]
    with TestClient(app_for(service, vault, now)) as client:
        enroll(client)
    with TestClient(app_for(service, vault, now)) as client:
        csrf = request(client, "/status").json()["csrfToken"]
        service.resume_error = ConnectorError("UPSTREAM_UNAVAILABLE", "Hors service")
        assert request(client, "/resume", body={}, csrf=csrf).status_code == 502
        assert request(client, "/resume", body={}, csrf=csrf).status_code == 429
        assert ALICE in vault.rows
        now[0] += 301
        service.resume_error = ConnectorError("SESSION_EXPIRED", "Expiré", 401)
        response = request(client, "/resume", body={}, csrf=csrf)
        assert response.json()["linkState"] == "reconnect"
        assert ALICE not in vault.rows
