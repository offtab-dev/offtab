import json
import os
import sys
from http.server import BaseHTTPRequestHandler, HTTPServer
from pathlib import Path
from socketserver import TCPServer

import offtab

# Offtab keeps this folder when the app is updated.
FILE = Path(offtab.get_data_dir(), "count.txt")


def read_count() -> int:
    return int(FILE.read_text() or 0) if FILE.exists() else 0


def tell_offtab(count: int) -> None:
    """Shows the count in the sidebar, and in a notification."""
    try:
        offtab.set_badge(count)
        offtab.notify("Hello", f"Hellos so far: {count}")
    except offtab.OfftabError as error:
        # Such as when you run this in a terminal, without Offtab.
        print(error, file=sys.stderr)


class Handler(BaseHTTPRequestHandler):
    def do_GET(self) -> None:
        if self.path == "/health":
            self.reply(200, "ok")
        elif self.is_allowed():
            self.reply(200, {"count": read_count()})

    def do_POST(self) -> None:
        if self.is_allowed():
            count = read_count() + 1
            FILE.write_text(str(count))
            tell_offtab(count)
            self.reply(200, {"count": count})

    def is_allowed(self) -> bool:
        """Whether to answer. If not, it has already refused."""
        # The page sends no body. A request with a body would need it checked here too.
        if not offtab.is_from_offtab(self.command, self.path, self.headers):
            self.send_error(401)
            return False
        if self.path != "/api/hellos":
            self.send_error(404)
            return False
        return True

    def reply(self, status: int, answer: object) -> None:
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.end_headers()
        self.wfile.write(json.dumps(answer).encode())


class Server(HTTPServer):
    # HTTPServer looks up the computer's name here, which can stall on macOS.
    def server_bind(self) -> None:
        TCPServer.server_bind(self)
        self.server_name, self.server_port = self.server_address


Server(("127.0.0.1", int(os.environ["PORT"])), Handler).serve_forever()
