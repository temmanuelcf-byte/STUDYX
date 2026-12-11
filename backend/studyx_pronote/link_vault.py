"""Store linked PRONOTE devices in the local macOS Keychain."""

from __future__ import annotations

import re
from typing import Any

from studyx_sync.vault import KeychainVault


class PronoteLinkVault(KeychainVault):
    """Use the shared native Keychain calls with a separate PRONOTE service."""

    service = b"STUDYX PRONOTE linked device"

    @staticmethod
    def _account(workspace: str) -> str:
        if workspace == "guest" or not re.fullmatch(r"[a-zA-Z0-9][a-zA-Z0-9_-]{0,127}", workspace):
            raise ValueError("PRONOTE_LINK_ACCOUNT_REQUIRED")
        return f"account:{workspace}"

    def get(self, workspace: str) -> dict[str, Any] | None:
        return super().get(self._account(workspace))

    def put(self, workspace: str, value: dict[str, Any]) -> None:
        super().put(self._account(workspace), value)

    def delete(self, workspace: str) -> None:
        super().delete(self._account(workspace))
