"""Full-repertoire WOFF2 candidate and glyph audit. Never modifies source."""
import argparse
import base64
import hashlib
import io
import json
import pathlib
import unicodedata
from importlib.metadata import version
from fontTools.ttLib import TTFont, woff2

def normalized_table(tag, raw):
    if tag == "head":
        raw = bytearray(raw)
        raw[8:12] = bytes(4)  # sfnt checksum adjustment
        flags = int.from_bytes(raw[16:18], "big") & ~(1 << 11)  # WOFF2 lossless transform marker
        raw[16:18] = flags.to_bytes(2, "big")
        return bytes(raw)
    return raw

def audit(source, plan, manifest, output=None):
    if plan.get("status") != "CONTRACT_VALID_RUNTIME_UNVERIFIED":
        raise ValueError("Expected an actual Ajv makePlan output")
    if any(plan.get(k) != manifest.get(k) for k in ("contractHash", "game", "revision")):
        raise ValueError("Manifest/plan identity mismatch")
    cases = {(c["contractId"], c["scenarioId"]): c for c in plan["cases"]}
    raw = source.read_bytes()
    if raw[:4] not in (b"\x00\x01\x00\x00", b"OTTO", b"true"):
        raise ValueError("Only standalone sfnt TTF/OTF inputs supported")
    if len(raw) > 32_000_000:
        raise ValueError("Font exceeds 32 MB")
    if hashlib.sha256(raw).hexdigest() != manifest["fontSha256"]:
        raise ValueError("Font SHA mismatch")
    if manifest.get("licenseApproved") is not True or not manifest.get("licenseSource"):
        raise ValueError("Explicit font rights and license source required")
    surfaces = manifest["surfaces"]
    if not isinstance(surfaces, list) or not surfaces or len(surfaces) > 10000:
        raise ValueError("Invalid surface inventory")
    seen, problems, manual = set(), [], []
    with TTFont(io.BytesIO(raw), lazy=True) as font:
        cmap = font.getBestCmap() or {}
        if not cmap:
            raise ValueError("No Unicode cmap")
        if "DSIG" in font:
            raise ValueError("Signed font: do not alter signature")
        if "OS/2" in font and font["OS/2"].fsType & (0x0002 | 0x0200):
            raise ValueError("Restricted or bitmap-only embedding")
        names = {str(n.toUnicode()) for n in font["name"].names if n.nameID in (1, 16)} if "name" in font else set()
        for s in surfaces:
            sid = s["id"]
            if sid in seen:
                raise ValueError("Duplicate surface " + sid)
            seen.add(sid)
            case = cases.get((s["contractId"], s["scenarioId"]))
            if not case or case["category"] not in ("ui", "typography"):
                raise ValueError("Surface not mapped to UI/typography contract: " + sid)
            if s["classification"] not in ("essential", "narrative", "gameplay", "accessibility", "legal", "help", "developer"):
                raise ValueError("Unknown surface classification")
            if s["classification"] == "developer" and s["visible"]:
                problems.append({"surface":sid, "issue":"developer text visible"})
            if not s["visible"]:
                continue
            if s["family"] not in names:
                problems.append({"surface":sid, "issue":"declared family not in font names"})
            if not isinstance(s["text"], str) or len(s["text"]) > 100000:
                raise ValueError("Invalid text")
            for ch in set(s["text"]):
                if unicodedata.category(ch) in ("Cc", "Cf") or 0xFE00 <= ord(ch) <= 0xFE0F or 0xE0100 <= ord(ch) <= 0xE01EF:
                    manual.append({"surface":sid, "codepoint":f"U+{ord(ch):04X}", "reason":"control or variation/shaping review"})
                elif ord(ch) not in cmap or cmap[ord(ch)] == ".notdef":
                    problems.append({"surface":sid, "issue":"missing glyph", "codepoint":f"U+{ord(ch):04X}"})
        if problems:
            return {"status":"FONT_AUDIT_FAIL_RUNTIME_UNVERIFIED","problems":problems,"manual":manual}
        candidate=io.BytesIO()
        woff2.compress(io.BytesIO(raw), candidate, transform_tables=[])
        packed=candidate.getvalue()
        with TTFont(io.BytesIO(packed), lazy=True) as other:
            a,b=set(font.reader.keys()),set(other.reader.keys())
            if a != b:
                raise ValueError("Table inventory changed")
            for tag in sorted(a):
                if normalized_table(tag,font.reader[tag]) != normalized_table(tag,other.reader[tag]):
                    raise ValueError("Decoded table changed: "+tag)
        old_b64=len(base64.b64encode(raw))
        new_b64=len(base64.b64encode(packed))
        smaller=len(packed)<len(raw) and new_b64<old_b64
        if output is not None and smaller:
            if output.suffix.lower() != ".woff2":
                raise ValueError("Output must be a new .woff2 file")
            with output.open("xb") as f:
                f.write(packed)
        return {"status":"FONT_TABLE_PARITY_RUNTIME_UNVERIFIED" if smaller else "NO_SIZE_WIN_RUNTIME_UNVERIFIED",
                "contractHash":plan["contractHash"],"game":plan["game"],"revision":plan["revision"],
                "fontSha256":manifest["fontSha256"],"fonttools":version("fonttools"),"brotli":version("brotli"),
                "sourceBytes":len(raw),"candidateBytes":len(packed),"sourceBase64Bytes":old_b64,"candidateBase64Bytes":new_b64,
                "fullCmapCount":len(cmap),"surfaces":len(seen),"manual":manual,"written":bool(output is not None and smaller)}

def main():
    p=argparse.ArgumentParser()
    p.add_argument("font",type=pathlib.Path)
    p.add_argument("plan",type=pathlib.Path)
    p.add_argument("manifest",type=pathlib.Path)
    p.add_argument("--out",type=pathlib.Path)
    a=p.parse_args()
    result=audit(a.font,json.loads(a.plan.read_text(encoding="utf-8")),json.loads(a.manifest.read_text(encoding="utf-8")),a.out)
    print(json.dumps(result,ensure_ascii=False,indent=2))
    return 1 if result["status"].startswith("FONT_AUDIT_FAIL") else 0

if __name__=="__main__":
    raise SystemExit(main())
