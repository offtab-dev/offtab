"""Describes the Python that runs it, as one line of JSON. Offtab passes it in on stdin."""

import importlib.util
import json
import sys
import sysconfig

print(
    json.dumps(
        {
            "path": sys.executable,
            "prefix": sys.prefix,
            "version": list(sys.version_info[:3]),
            "tag": f"{sys.implementation.cache_tag} {sysconfig.get_platform()}",
            "hasPip": importlib.util.find_spec("pip") is not None,
        }
    )
)
