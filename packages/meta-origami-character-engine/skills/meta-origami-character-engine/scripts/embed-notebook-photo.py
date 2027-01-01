#!/usr/bin/env python3
"""Embed the exact owner-authorized notebook JPEG from the approved HTML or JPEG."""
import argparse, base64, hashlib, pathlib, re

p = argparse.ArgumentParser()
p.add_argument("image", help="Approved Origami5.html or original notebook JPEG")
p.add_argument("template", help="Writable copy of notebook-photo.js")
a = p.parse_args()
expected = "39bffdf8f6e7e91fb73d003fe5029ac7fec057b3f1ad342f6fbc4f31590020d7"
b = pathlib.Path(a.image).read_bytes()
if hashlib.sha256(b).hexdigest() != expected:
    matches = re.findall(rb"data:image/jpeg;base64,([A-Za-z0-9+/=]+)", b)
    candidates = [base64.b64decode(x, validate=True) for x in matches]
    b = next((x for x in candidates if hashlib.sha256(x).hexdigest() == expected), b"")
if not b:
    raise SystemExit("Owner photo mismatch; do not rebuild silently.")
q = pathlib.Path(a.template)
s = q.read_text()
key = "__NOTEBOOK_PHOTO_BASE64__"
if s.count(key) != 1:
    raise SystemExit("One exact template marker required")
q.write_text(s.replace(key, base64.b64encode(b).decode("ascii")))
