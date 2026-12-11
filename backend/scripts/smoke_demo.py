"""Read-only live demo check. Prints counts only; no names, tokens or responses."""
import json
import sys
from datetime import datetime, timedelta
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from studyx_pronote.service import ConnectorError, DEMO_URL, PronoteService, close_client


def main():
    service, client = PronoteService(), None
    try:
        client = service.demo()
        # The demo's school year is not necessarily today's calendar year.
        start = client.start_day
        if isinstance(start, datetime):
            start = start.date()
        snapshot = service.snapshot(client, "demo", DEMO_URL, service.account_key(client, DEMO_URL), start, start + timedelta(days=14))
        print(json.dumps({"ok": True, "mode": "live-demo", "pronotepy": "2.15.7", "counts": {key: len(snapshot[key]) for key in ("periods", "lessons", "homework", "grades", "evaluations")}, "timezone": snapshot["timezone"], "warnings": [w["code"] for w in snapshot["warnings"]]}))
        return 0
    except ConnectorError as exc:
        print(json.dumps({"ok": False, "code": exc.code, "message": exc.message}))
        return 1
    except Exception:
        print(json.dumps({"ok": False, "code": "UNEXPECTED_ERROR", "message": "Vérification interrompue sans exposer la réponse distante."}))
        return 1
    finally:
        close_client(client)


if __name__ == "__main__":
    raise SystemExit(main())
