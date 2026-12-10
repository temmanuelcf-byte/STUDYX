from fastapi.testclient import TestClient
from vercel_app import deployment_settings
from studyx_pronote.main import create_app


def test_public_backend_requires_account(monkeypatch):
    monkeypatch.setenv('VERCEL_URL', 'studyx-test.vercel.app')
    settings = deployment_settings()
    assert settings.secure_cookie and settings.require_account
    with TestClient(create_app(settings=settings), base_url='https://studyx-test.vercel.app') as client:
        response = client.get('/api/pronote/status', headers={
            'Origin': 'https://studyx-test.vercel.app', 'X-STUDYX-Workspace': 'guest'})
        assert response.status_code == 401
        response = client.get('/api/pronote/status', headers={'Origin': 'https://evil.example'})
        assert response.status_code == 403


def test_custom_origin_rejects_http(monkeypatch):
    import pytest
    monkeypatch.setenv('STUDYX_PUBLIC_ORIGINS', 'http://evil.example')
    with pytest.raises(ValueError):
        deployment_settings()
