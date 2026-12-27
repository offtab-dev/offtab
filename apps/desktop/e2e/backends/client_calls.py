"""Makes the same calls as client-calls.ts, and prints what happened."""

import json
import os
from collections.abc import Callable
from concurrent.futures import ThreadPoolExecutor

import offtab

CALLS_AT_ONCE = 20


def code_of(call: Callable[[], object]) -> str:
    try:
        call()
    except offtab.OfftabError as error:
        return error.code
    return "no error"


def read_flags() -> list[bool]:
    return [each["is_read"] for each in offtab.list_notifications()]


with ThreadPoolExecutor(CALLS_AT_ONCE) as pool:
    calls = [pool.submit(offtab.get_offtab_info) for _ in range(CALLS_AT_ONCE)]
    platforms = [call.result()["platform"] for call in calls]

offtab.notify("Goal", "Zoë 1-0", route="/scores")
offtab.notify("Report", "Full time", link="https://example.com")
offtab.notify("Hello", "")
sent = offtab.list_notifications()
flags = []
offtab.ack_notifications([])
flags.append(read_flags())
offtab.ack_notifications([sent[1]["id"], "unknown"])
flags.append(read_flags())
offtab.ack_notifications()
flags.append(read_flags())
offtab.set_badge("Live")

configs = [offtab.get_app_config()]
offtab.set_app_config({"minutes": 5})
configs.append(offtab.get_app_config())
offtab.set_data("notes", [{"text": "Zoë"}, None])
offtab.set_data("old", 1)
offtab.delete_data("old")
data = [offtab.get_data("notes"), offtab.get_data("old")]
offtab.set_secret("token", "Zoë")
offtab.set_secret("old", "1")
offtab.delete_secret("old")
secrets = [offtab.get_secret("token"), offtab.get_secret("old")]

codes = [
    code_of(lambda: offtab.notify("Both", "", link="https://example.com", route="/")),
    code_of(lambda: offtab.notify("File", "", link="file:///etc/passwd")),
    code_of(lambda: offtab.set_app_config({"minutes": "five"})),
]
data_dir = offtab.get_data_dir()
os.environ["OFFTAB_SOCKET"] += "-gone"
codes.append(code_of(offtab.get_offtab_info))
del os.environ["OFFTAB_SOCKET"], os.environ["OFFTAB_DATA_DIR"]
codes += [code_of(offtab.get_offtab_info), code_of(offtab.get_data_dir)]

texts = [[each["title"], each["body"], each["link"], each["route"]] for each in sent]
results = {"platforms": platforms, "sent": texts, "read": flags, "codes": codes}
saved = {"configs": configs, "data": data, "secrets": secrets}
print(json.dumps({**results, **saved, "dataDir": data_dir}))
