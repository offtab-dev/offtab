"""Prints what the Python client gives for calls that work, and the codes of ones that don't."""

import json
import os
from collections.abc import Callable
from concurrent.futures import ThreadPoolExecutor

import offtab
from offtab._call import call_offtab

CALLS_AT_ONCE = 20


def code_of(call: Callable[[], object]) -> str:
    try:
        call()
    except offtab.OfftabError as error:
        return error.code
    return "no error"


with ThreadPoolExecutor(CALLS_AT_ONCE) as pool:
    calls = [pool.submit(offtab.get_offtab_info) for _ in range(CALLS_AT_ONCE)]
    results = [call.result() for call in calls]
codes = [code_of(lambda: call_offtab("apps.list"))]
os.environ["OFFTAB_SOCKET"] += "-gone"
codes.append(code_of(offtab.get_offtab_info))
del os.environ["OFFTAB_SOCKET"]
codes.append(code_of(offtab.get_offtab_info))
print(json.dumps({"results": results, "codes": codes}))
