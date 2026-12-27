"""What Offtab gives to apps' Python programs. Needs Python 3.10 or newer, and nothing else."""

import hashlib
import hmac
import os
import re
import time
from typing import Any, Protocol, TypedDict, cast

from ._call import OfftabError, call_offtab

__all__ = ["OfftabError", "OfftabInfo", "get_offtab_info", "is_from_offtab"]

_MAX_AGE_SECONDS = 60
# {timestamp}:{signature}
_HEADER = re.compile(r"([0-9]{1,12}):([0-9a-f]{64})")


class _Headers(Protocol):
    def get(self, name: str, /) -> Any: ...


def is_from_offtab(method: str, path: str, headers: _Headers, body: bytes = b"") -> bool:
    """Whether Offtab sent a request.

    `path` includes the query, exactly as it arrived. `body` is the whole body, before it's parsed.
    Always false when the backend wasn't started by Offtab.
    """
    secret = os.environ.get("OFFTAB_SECRET")
    match = _HEADER.fullmatch(headers.get("X-Offtab-Proxy") or "")
    if not secret or not match:
        return False
    timestamp, signature = match.groups()
    if abs(time.time() - int(timestamp)) > _MAX_AGE_SECONDS:
        return False

    message = ":".join([timestamp, method, path, hashlib.sha256(body).hexdigest()])
    # A path that isn't valid text must fail the check, not raise.
    data = message.encode("utf-8", "surrogatepass")
    expected = hmac.new(secret.encode(), data, hashlib.sha256).hexdigest()
    return hmac.compare_digest(expected, signature)


class OfftabInfo(TypedDict):
    name: str
    version: str
    platform: str
    """Node's name for the system: `linux`, `darwin` or `win32`."""


def get_offtab_info() -> OfftabInfo:
    """Which Offtab this is. Like every call, it raises an `OfftabError` if it fails."""
    return cast(OfftabInfo, call_offtab("app.getInfo"))
