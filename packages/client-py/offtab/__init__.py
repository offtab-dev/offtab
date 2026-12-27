"""What Offtab gives to apps' Python programs. Needs Python 3.10 or newer, and nothing else."""

import hashlib
import hmac
import os
import re
import time
from collections.abc import Mapping, Sequence
from typing import Any, Protocol, TypedDict, cast

from ._call import OfftabError, call_offtab

__all__ = [
    "Notification",
    "OfftabError",
    "OfftabInfo",
    "ack_notifications",
    "delete_data",
    "delete_secret",
    "get_app_config",
    "get_data",
    "get_data_dir",
    "get_offtab_info",
    "get_secret",
    "is_from_offtab",
    "list_notifications",
    "notify",
    "set_app_config",
    "set_badge",
    "set_data",
    "set_secret",
]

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


class Notification(TypedDict):
    """A notification the app has sent."""

    id: str
    title: str
    body: str
    link: str | None
    route: str | None
    created_at: int
    """Milliseconds since 1970."""
    is_read: bool


def notify(title: str, body: str, *, link: str | None = None, route: str | None = None) -> None:
    """Shows a desktop pop-up and adds it to Offtab's notifications panel.

    Choosing it opens `link` in the browser, or `route`, which is one of the app's pages. Give one
    or the other. With neither, it opens the app's first page.
    """
    opens = {"link": link, "route": route}
    given = {name: value for name, value in opens.items() if value is not None}
    call_offtab("app.notify", {"title": title, "body": body, **given})


def list_notifications() -> list[Notification]:
    """The app's own notifications, oldest first."""
    return [
        Notification(
            id=each["id"],
            title=each["title"],
            body=each["body"],
            link=each.get("link"),
            route=each.get("route"),
            created_at=each["createdAt"],
            is_read=each["isRead"],
        )
        for each in call_offtab("app.listNotifications")
    ]


def ack_notifications(ids: Sequence[str] | None = None) -> None:
    """Marks the app's notifications read: the ones with these ids, or all of them."""
    call_offtab("app.ackNotifications", {} if ids is None else {"ids": list(ids)})


def set_badge(badge: int | str) -> None:
    """Shows a number, or a short word such as "Live", beside the app in the sidebar.

    It stays until the app changes it. 0 or empty text removes it.
    """
    call_offtab("app.setBadge", {"badge": badge})


def get_app_config() -> dict[str, Any]:
    """The app's settings, with the defaults from `setup.configSchema` in `app.json`."""
    return cast(dict[str, Any], call_offtab("app.getConfig"))


def set_app_config(config: Mapping[str, Any]) -> None:
    """Replaces all the settings. Fails if they don't match `setup.configSchema`."""
    call_offtab("app.setConfig", {"config": dict(config)})


def get_data(key: str) -> Any:
    """What was saved with this key, or `None`."""
    return call_offtab("app.getData", {"key": key})


def set_data(key: str, value: Any) -> None:
    """Saves a JSON value. The app's pages can read it too."""
    call_offtab("app.setData", {"key": key, "value": value})


def delete_data(key: str) -> None:
    call_offtab("app.deleteData", {"key": key})


def get_secret(key: str) -> str | None:
    """The secret saved with this key, or `None`. Never log it."""
    return cast("str | None", call_offtab("app.getSecret", {"key": key}))


def set_secret(key: str, value: str) -> None:
    """Saves text encrypted, such as an access token."""
    call_offtab("app.setSecret", {"key": key, "value": value})


def delete_secret(key: str) -> None:
    call_offtab("app.deleteSecret", {"key": key})


def get_data_dir() -> str:
    """The folder for the app's data. It's kept when the app is updated."""
    folder = os.environ.get("OFFTAB_DATA_DIR")
    if folder:
        return folder
    message = "OFFTAB_DATA_DIR is only set for programs Offtab starts."
    raise OfftabError("NOT_IN_OFFTAB", message)
