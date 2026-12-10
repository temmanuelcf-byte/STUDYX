from datetime import date, datetime
from types import SimpleNamespace as Obj

import pytest
from fastapi.testclient import TestClient

from studyx_pronote.main import COOKIE, PREFIX, Settings, create_app
from studyx_pronote.service import ConnectorError, DEMO_URL, GuardedSession, PronoteService, TARGET_HOST, clean, instant, number, validate_url
from zoneinfo import ZoneInfo

ORIGIN = "http://127.0.0.1:5174"
HEADERS = {"Origin": ORIGIN, "X-STUDYX-Workspace": "guest"}


class FakeService:
    def __init__(self):
        self.reads = self.auths = 0
        self.fail = None

    def demo(self):
        self.auths += 1
        if self.fail:
            raise self.fail
        return Obj(username="PRIVATE_LOGIN", password="PRIVATE_TOKEN", account_pin="1234")

    def qr(self, qr, pin, account_pin):
        return self.demo()

    def account_key(self, client, instance):
        return "account_pseudonym"

    def snapshot(self, client, mode, instance, key, start, end):
        self.reads += 1
        if self.fail:
            raise self.fail
        return {"schema": 1, "source": "pronote", "mode": mode, "instance": instance, "accountKey": key, "timezone": "Pacific/Tahiti", "syncedAt": "2026-12-06T08:00:00-10:00", "window": {"start": str(start), "end": str(end)}, "periods": [], "lessons": [], "homework": [{"id": "h1"}], "grades": [{"id": "g1"}], "evaluations": [], "warnings": []}


@pytest.fixture
def api():
    service, now = FakeService(), [10000.0]
    app = create_app(service, Settings(session_seconds=3600), clock=lambda: now[0])
    with TestClient(app, headers=HEADERS) as client:
        status = client.get(PREFIX + "/status")
        client.headers["X-STUDYX-CSRF"] = status.json()["csrfToken"]
        yield client, service, now, app


def connect(client):
    result = client.post(PREFIX + "/connect/demo", json={})
    assert result.status_code == 200
    assert result.json()["connected"] is True
    return result


def test_cookie_is_opaque_httponly_and_strict(api):
    client, _, _, _ = api
    response = client.get(PREFIX + "/status")
    cookie = response.headers["set-cookie"]
    assert "HttpOnly" in cookie and "SameSite=strict" in cookie and "Path=/api/pronote" in cookie
    assert response.headers["cache-control"] == "no-store"
    assert len(client.cookies[COOKIE]) >= 32
    assert "PRIVATE" not in response.text


def test_demo_sync_cooldown_and_no_credentials(api):
    client, service, now, app = api
    connect(client)
    response = client.post(PREFIX + "/sync", json={"start": "2026-12-01", "end": "2026-12-20"})
    assert response.status_code == 200
    assert response.json()["mode"] == "demo"
    assert response.json()["changes"] == {"newHomeworkIds": [], "newGradeIds": []}
    assert "PRIVATE" not in response.text and "password" not in response.text
    limited = client.post(PREFIX + "/sync", json={})
    assert limited.status_code == 429 and app.state.settings.minimum_sync_seconds <= limited.json()["error"]["retryAfterSeconds"] <= app.state.settings.minimum_sync_seconds + 1
    assert service.reads == 1
    now[0] += app.state.settings.minimum_sync_seconds + 1
    assert client.post(PREFIX + "/sync", json={}).status_code == 200
    assert service.reads == 2


def test_csrf_origin_and_workspace_are_required(api):
    client, service, _, _ = api
    assert client.post(PREFIX + "/connect/demo", json={}, headers={"X-STUDYX-CSRF": "bad"}).status_code == 403
    assert client.get(PREFIX + "/status", headers={"Origin": "https://evil.example"}).status_code == 403
    assert client.get(PREFIX + "/status", headers={"X-STUDYX-Workspace": ""}).status_code == 400
    assert service.auths == 0


def test_same_origin_get_without_origin_uses_fetch_metadata(api):
    client, _, _, _ = api
    response = client.get(PREFIX + "/status", headers={"Origin": "", "Referer": ORIGIN + "/", "Sec-Fetch-Site": "same-origin"})
    assert response.status_code == 403  # present but empty Origin is never trusted
    del client.headers["Origin"]
    assert client.get(PREFIX + "/status", headers={"Referer": ORIGIN + "/#/parametres", "Sec-Fetch-Site": "same-origin"}).status_code == 200
    assert client.get(PREFIX + "/status").status_code == 403


def test_unverified_workspace_does_not_disrupt_guest_connection(api):
    client, _, _, app = api
    connect(client)
    original = next(iter(app.state.sessions.values())).client
    headers = {"X-STUDYX-Workspace": "12345678-1234-1234-1234-123456789012"}
    assert client.post(PREFIX + "/sync", json={}, headers=headers).status_code == 401
    assert client.get(PREFIX + "/status", headers=headers).status_code == 401
    assert original.password == "PRIVATE_TOKEN"
    assert client.get(PREFIX + "/status").json()["connected"] is True
    assert len(app.state.sessions) == 1


def test_expiration_and_disconnect_remain_available(api):
    client, _, now, app = api
    connect(client)
    now[0] += 3601
    assert client.post(PREFIX + "/sync", json={}).status_code == 401
    assert client.post(PREFIX + "/disconnect", json={}).status_code == 200
    assert not app.state.sessions
    assert COOKIE not in client.cookies


def test_disconnect_purges_volatile_client(api):
    client, _, _, app = api
    connect(client)
    old = next(iter(app.state.sessions.values())).client
    assert client.post(PREFIX + "/disconnect", json={}).json() == {"disconnected": True}
    assert old.password == "" and old.username == ""
    assert not app.state.sessions


def test_invalid_qr_never_echoes_input(api):
    client, service, _, _ = api
    secret = "SUPER_PRIVATE_QR_TOKEN"
    response = client.post(PREFIX + "/connect/qr", json={"qrCode": secret, "pin": "12"})
    assert response.status_code == 422 and secret not in response.text
    assert service.auths == 0


@pytest.mark.parametrize("url", ["http://9840394f.index-education.net/pronote/eleve.html", "https://evil.example/pronote/eleve.html", "https://9840394f.index-education.net:8443/pronote/eleve.html", "https://demo.index-education.net@127.0.0.1/pronote/eleve.html", "https://9840394f.index-education.net/pronote/parent.html", "https://9840394f.index-education.net/pronote/../private", "https://9840394f.index-education.net/pronote/eleve.html#secret"])
def test_url_allowlist(url):
    with pytest.raises(ConnectorError):
        validate_url(url, entry=True)


def test_qr_school_and_demo_qr_both_use_qr_method(api):
    client, service, _, _ = api
    for host in ("demo.index-education.net", "9840394f.index-education.net"):
        result = client.post(PREFIX + "/connect/qr", json={"qrCode": {"url": "https://" + host + "/pronote/eleve.html", "login": "aa", "jeton": "bb"}, "pin": "1234"})
        assert result.status_code == 200
        assert result.json()["mode"] == ("demo" if host.startswith("demo.") else "school")
        assert "jeton" not in result.text


def test_host_header_rebinding_rejected(api):
    client, _, _, _ = api
    assert client.get(PREFIX + "/status", headers={"Host": "evil.example"}).status_code == 400


def test_global_auth_throttle_survives_cookie_rotation(api):
    client, service, _, _ = api
    for index in range(5):
        if index:
            client.cookies.clear()
            client.headers["X-STUDYX-CSRF"] = client.get(PREFIX + "/status").json()["csrfToken"]
        connect(client)
    assert client.post(PREFIX + "/connect/demo", json={}).status_code == 429
    assert service.auths == 5


def test_upstream_error_is_controlled_and_no_secret_logged(api, caplog):
    client, service, _, _ = api
    service.fail = RuntimeError("PRIVATE_RAW_RESPONSE_WITH_TOKEN")
    response = client.post(PREFIX + "/connect/demo", json={})
    assert response.status_code == 500
    assert "PRIVATE" not in response.text and "PRIVATE" not in caplog.text


def test_failure_also_throttles_network(api):
    client, service, _, _ = api
    connect(client)
    service.fail = ConnectorError("UPSTREAM_UNAVAILABLE", "PRONOTE est injoignable.")
    assert client.post(PREFIX + "/sync", json={}).status_code == 502
    assert client.post(PREFIX + "/sync", json={}).status_code == 429
    assert service.reads == 1


def test_projection_converts_timezone_and_preserves_non_numeric_grades():
    subj = Obj(name="Mathématiques")
    grade = Obj(subject=subj, comment="Contrôle", date=date(2026, 12, 2), grade="Absent", out_of="20", coefficient="1,5", is_bonus=False, is_optionnal=False)
    period = Obj(name="Trimestre 1", start=datetime(2026, 9, 1), end=datetime(2026, 12, 31), grades=[grade], evaluations=[])
    lesson = Obj(subject=subj, start=datetime(2026, 12, 2, 8), end=datetime(2026, 12, 2, 9), classroom="D24", teacher_name="Prof", canceled=False, status=None, group_names=["Q2"], group_name="Q2")
    homework = Obj(subject=subj, date=date(2026, 12, 3), description="<b>Exercice</b> 3", done=False)
    client = Obj(periods=[period], session_check=lambda: False, logged_in=True, lessons=lambda *_: [lesson, lesson], homework=lambda *_: [homework, homework])
    result = PronoteService().snapshot(client, "school", "https://9840394f.index-education.net/pronote/eleve.html", "account", date(2026, 12, 1), date(2026, 12, 10))
    assert len(result["lessons"]) == len(result["homework"]) == 1
    assert result["lessons"][0]["start"] == "2026-12-02T08:00:00-10:00"
    assert result["lessons"][0]["sourceCycle"] is None
    assert result["lessons"][0]["groups"] == ["Q2"]
    assert result["grades"][0]["value"] is None and result["grades"][0]["coefficient"] == 1.5
    assert result["homework"][0]["description"] == "Exercice  3"
    assert result["periods"][0]["name"] == "Trimestre 1"


def test_transport_blocks_redirects_and_cross_host(monkeypatch):
    from requests import Response
    token = TARGET_HOST.set("demo.index-education.net")
    transport = GuardedSession()
    TARGET_HOST.reset(token)
    response = Response()
    response.status_code = 302
    response.headers["location"] = "http://127.0.0.1/private"
    response.raw = Obj(close=lambda: None)
    monkeypatch.setattr("requests.sessions.Session.request", lambda *a, **kw: response)
    with pytest.raises(ConnectorError, match="REDIRECT_BLOCKED"):
        transport.request("GET", DEMO_URL)
    with pytest.raises(ConnectorError, match="INSTANCE_NOT_ALLOWED"):
        transport.request("GET", "https://9840394f.index-education.net/pronote/eleve.html")


def test_helpers_unicode_and_numeric():
    assert clean("<script>bad</script> L’e\u0301cole") == "bad  L’école"
    assert number("Absent") is None and number("nan") is None and number("12,5") == 12.5
    assert instant(datetime(2026, 12, 2, 8), ZoneInfo("Europe/Paris")) == "2026-12-01T21:00:00-10:00"


def test_password_login_endpoint_and_no_secret_echo(api):
    client, service, _, app = api
    service.password_login = lambda username, password, account_pin, instance: service.demo()
    result = client.post(PREFIX + '/connect/password', json={'username':'PRIVATE_LOGIN','password':'PRIVATE_PASSWORD'})
    assert result.status_code == 200 and result.json()['connected']
    assert result.json()['mode'] == 'school'
    assert 'PRIVATE' not in result.text
    assert client.post(PREFIX + '/sync',json={}).status_code == 200
    invalid = client.post(PREFIX + '/connect/password',json={'username':'x','password':'PRIVATE_PASSWORD','unexpected':'secret'})
    assert invalid.status_code == 422 and 'PRIVATE' not in invalid.text


def test_password_login_removes_password_after_authentication(monkeypatch):
    obj = Obj(logged_in=True, password='PRIVATE_PASSWORD', account_pin='1234')
    monkeypatch.setattr('pronotepy.Client', lambda *args, **kwargs: obj)
    result = PronoteService().password_login('login','PRIVATE_PASSWORD','1234',DEMO_URL)
    assert result.password == '' and result.account_pin is None
    assert result._studyx_direct_login is True
