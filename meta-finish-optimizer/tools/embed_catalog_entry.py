"""Embed a verified private HTML entry in the current complete catalog."""
import argparse
import base64
import hashlib
import json
from pathlib import Path

from repair_catalog import MARK, inspect

PLAY_BUTTON = "let play=el('button','▶ Играть');".encode()
DIAGNOSTIC_BUTTON = "let play=el('button',g.diagnostic?'Открыть инструмент':'▶ Играть');".encode()


def embed(catalog, metadata, html):
    begin, entries, tail, payloads = inspect(catalog)
    if not tail.startswith(b";") or not tail.rstrip().endswith(b"</script></html>"):
        raise ValueError("Expected a complete catalog")
    digest = hashlib.sha256(html).hexdigest()
    if metadata["visibility"] != "private" or digest != metadata["sha256"]:
        raise ValueError("Entry visibility or payload digest mismatch")

    entry_id = metadata["id"]
    if not entry_id or not entry_id.isascii() or not entry_id.replace("-", "").isalnum():
        raise ValueError("Invalid entry ID")
    payload_id = entry_id + "-html"
    if (any(item.get("id") == entry_id for item in entries)
            or payload_id in payloads
            or any(saved_digest == digest for _, saved_digest in payloads.values())):
        raise ValueError("Entry or payload already exists")
    if tail.count(PLAY_BUTTON) != 1:
        raise ValueError("Expected exactly one catalog launch button template")

    head = catalog[:begin - len(MARK)]
    insertion = head.rfind(b"<script>")
    if insertion < 0:
        raise ValueError("Catalog runtime script missing")
    payload = (
        f'<script type="application/octet-stream" id="{payload_id}">'.encode()
        + base64.b64encode(html) + b"</script>\n"
    )
    entry = {
        "id": entry_id,
        "name": metadata["title"],
        "kind": "private",
        "date": metadata["version"],
        "size": len(html),
        "filename": entry_id + ".html",
        "sha256": digest,
        "payload": payload_id,
        "skills": metadata["skills"],
        "diagnostic": True,
    }
    if metadata.get("source_ref"):
        source_ref = metadata["source_ref"]
        if len(source_ref) != 40 or any(c not in "0123456789abcdef" for c in source_ref):
            raise ValueError("Expected a Git commit SHA")
        entry["source"] = "https://github.com/mpaykin1/skills/commit/" + source_ref
    # Append to the original manifest text so existing entries are preserved byte for byte.
    manifest = catalog[begin:len(catalog) - len(tail)]
    addition = json.dumps(entry, ensure_ascii=False).encode()
    manifest = manifest[:-1] + (b"," if entries else b"") + addition + b"]"
    result = (head[:insertion] + payload + head[insertion:] + MARK + manifest
              + tail.replace(PLAY_BUTTON, DIAGNOSTIC_BUTTON, 1))
    _, final_entries, _, final_payloads = inspect(result)
    if final_entries != [*entries, entry] or final_payloads != {
        **payloads, payload_id: (len(html), digest)
    }:
        raise ValueError("Catalog entries or payloads changed unexpectedly")
    return result


def main():
    parser = argparse.ArgumentParser()
    for name in ("catalog", "entry", "html", "output"):
        parser.add_argument(name, type=Path)
    args = parser.parse_args()
    result = embed(args.catalog.read_bytes(), json.loads(args.entry.read_text(encoding="utf-8")),
                   args.html.read_bytes())
    with args.output.open("xb") as handle:
        handle.write(result)


if __name__ == "__main__":
    main()
