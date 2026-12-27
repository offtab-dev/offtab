"""For a setup hook: fails if it can't call Offtab."""

import offtab

print("called", offtab.get_offtab_info()["name"])
