"""HTTPS entrypoint; native Mac storage remains exclusive to the local app."""
import os
from urllib.parse import urlsplit

from studyx_pronote.identity import configured_verifier
from studyx_pronote.main import Settings, create_app


def deployment_settings():
    origins = set()
    for name in ("VERCEL_URL", "VERCEL_PROJECT_PRODUCTION_URL"):
        host = os.environ.get(name, "")
        if host and "/" not in host and ":" not in host:
            origins.add("https://" + host)
    for origin in os.environ.get("STUDYX_PUBLIC_ORIGINS", "").split(","):
        origin = origin.strip().rstrip("/")
        parsed = urlsplit(origin)
        if origin and (parsed.scheme != "https" or not parsed.hostname or
                       parsed.username or parsed.password or parsed.path or
                       parsed.query or parsed.fragment or parsed.port not in (None, 443)):
            raise ValueError("STUDYX_PUBLIC_ORIGINS requires exact HTTPS origins")
        if origin:
            origins.add(origin)
    return Settings(origins=tuple(sorted(origins)),
                    allowed_hosts=tuple(sorted({urlsplit(o).hostname for o in origins})),
                    secure_cookie=True, require_account=True)


# No local filesystem or macOS Keychain fallback in a cloud function.
# Connections are temporary until a durable encrypted vault is configured.
app = create_app(settings=deployment_settings(), verify_account=configured_verifier())
