"""Prints which requests in requests.json the Python client accepts."""

import json
import os
import time
from email.message import Message
from pathlib import Path

import offtab

requests = json.loads(Path(__file__).with_name("requests.json").read_text("utf-8"))
os.environ["OFFTAB_SECRET"] = requests["secret"]
time.time = lambda: requests["now"]


def accepts(case: dict) -> bool:
    headers = Message()
    if "header" in case:
        headers["x-offtab-proxy"] = case["header"]
    return offtab.is_from_offtab(case["method"], case["path"], headers, case["body"].encode())


print(json.dumps([case["name"] for case in requests["cases"] if accepts(case)]))
