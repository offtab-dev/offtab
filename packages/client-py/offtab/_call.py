"""Calls Offtab over its local socket, or its named pipe on Windows."""

import io
import json
import os
import socket
import sys
import time
from typing import Any

_PROTOCOL_VERSION = 1
_PIPE_WAIT_SECONDS = 5
_PIPE_RETRY_SECONDS = 0.01


class OfftabError(Exception):
    """Why a call to Offtab failed. `code` stays the same between versions, unlike the message."""

    def __init__(self, code: str, message: str) -> None:
        super().__init__(message)
        self.code = code


def _open_pipe(path: str) -> io.RawIOBase:
    """A pipe is busy for a moment when several programs call at once."""
    deadline = time.monotonic() + _PIPE_WAIT_SECONDS
    while True:
        try:
            return open(path, "r+b", buffering=0)
        except FileNotFoundError:
            raise
        except OSError:
            if time.monotonic() > deadline:
                raise
        time.sleep(_PIPE_RETRY_SECONDS)


def _connect(path: str) -> io.RawIOBase:
    if sys.platform == "win32":
        return _open_pipe(path)
    with socket.socket(socket.AF_UNIX, socket.SOCK_STREAM) as connection:
        connection.connect(path)
        # Stays open until this file is closed.
        return connection.makefile("rwb", buffering=0)


def _send(path: str, call: dict[str, Any]) -> dict[str, Any]:
    # Outside the `try`, so a value that isn't JSON says so.
    line = json.dumps(call, allow_nan=False).encode() + b"\n"
    try:
        raw = _connect(path)
        with io.BufferedRWPair(raw, raw) as stream:
            stream.write(line)
            stream.flush()
            reply: dict[str, Any] = json.loads(stream.readline())
            return reply
    except (OSError, ValueError) as error:
        raise OfftabError("OFFTAB_UNREACHABLE", "Offtab didn't answer.") from error


def call_offtab(method: str, params: object = None) -> Any:
    """Calls Offtab as the app whose program this is. Each call has its own connection."""
    path = os.environ.get("OFFTAB_SOCKET")
    token = os.environ.get("OFFTAB_TOKEN")
    if not path or not token:
        message = "Offtab didn't start this program, so it can't call it."
        raise OfftabError("NOT_IN_OFFTAB", message)

    call = {"version": _PROTOCOL_VERSION, "id": 1, "token": token, "method": method}
    reply = _send(path, call if params is None else {**call, "params": params})
    error = reply.get("error")
    if error:
        raise OfftabError(error["code"], error["message"])
    return reply.get("result")
