"""Verify the STUDYX account with the project's configured Supabase Auth."""
import json
import os
import re
from pathlib import Path

import requests

from .service import ConnectorError


def configured_verifier():
    path = Path(__file__).resolve().parents[2] / "src" / "account" / "project.json"
    try:
        project = json.loads(path.read_text())
    except (OSError, ValueError):
        project = {}
    url = os.environ.get("VITE_SUPABASE_URL") or project.get("url", "")
    key = os.environ.get("VITE_SUPABASE_PUBLISHABLE_KEY") or project.get("publishableKey", "")
    if not re.fullmatch(r"https://[a-z0-9-]+\.supabase\.co/?", url) or not key or "REMPLACER" in key:
        return None
    endpoint = url.rstrip("/") + "/auth/v1/user"

    def verify(token: str):
        try:
            with requests.Session() as http:
                http.trust_env = False
                response = http.get(
                    endpoint,
                    headers={"apikey": key, "Authorization": "Bearer " + token},
                    timeout=(3, 5),
                    allow_redirects=False,
                )
                if response.status_code in (400, 401, 403):
                    return None
                if response.status_code != 200:
                    raise ValueError("Auth unavailable")
                return response.json().get("id")
        except (requests.RequestException, ValueError, AttributeError):
            raise ConnectorError(
                "AUTH_UNAVAILABLE", "La vérification du compte STUDYX est indisponible.", 503
            ) from None

    return verify
