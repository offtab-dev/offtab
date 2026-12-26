"""The Python version of api.ts, without its other pages."""

import os
from http.server import BaseHTTPRequestHandler, HTTPServer
from socketserver import TCPServer

import offtab


class Handler(BaseHTTPRequestHandler):
    def do_POST(self) -> None:
        body = self.rfile.read(int(self.headers["Content-Length"]))
        if not offtab.is_from_offtab(self.command, self.path, self.headers, body):
            self.send_error(401)
            return
        self.reply(f"{self.command} {self.path} ".encode() + body)

    def do_GET(self) -> None:
        self.reply(b"ok")

    def reply(self, body: bytes) -> None:
        self.send_response(200)
        self.end_headers()
        self.wfile.write(body)


class Server(HTTPServer):
    # HTTPServer looks up the computer's name here, which can stall on macOS.
    def server_bind(self) -> None:
        TCPServer.server_bind(self)
        self.server_name, self.server_port = self.server_address


Server(("127.0.0.1", int(os.environ["PORT"])), Handler).serve_forever()
