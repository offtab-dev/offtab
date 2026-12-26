"""The Python version of server.ts."""

import json
import os
import subprocess
import sys
from http.server import BaseHTTPRequestHandler, HTTPServer
from pathlib import Path
from socketserver import TCPServer


class Handler(BaseHTTPRequestHandler):
    def do_GET(self) -> None:
        self.send_response(200)
        self.end_headers()
        self.wfile.write(b"ok")


class Server(HTTPServer):
    # HTTPServer looks up the computer's name here, which can stall on macOS.
    def server_bind(self) -> None:
        TCPServer.server_bind(self)
        self.server_name, self.server_port = self.server_address


helper = subprocess.Popen([sys.executable, "-c", "import time; time.sleep(600)"])
server = Server(("127.0.0.1", int(os.environ["PORT"])), Handler)
print(os.environ["OFFTAB_APP_NAME"], "is listening")
started = {
    "pids": [os.getpid(), helper.pid],
    "folder": os.getcwd(),
    "secretLength": len(os.environ["OFFTAB_SECRET"]),
}
Path(os.environ["OFFTAB_DATA_DIR"], "started.json").write_text(json.dumps(started))
server.serve_forever()
