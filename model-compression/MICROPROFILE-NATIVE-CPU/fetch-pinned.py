#!/usr/bin/env python3
"""Fetch only pinned official read-only sources. Run separately from offline build.
No untrusted install scripts. Existing unverified file is rejected, not overwritten."""
import hashlib,pathlib,sys,urllib.request
P=pathlib.Path; root=P(sys.argv[1] if len(sys.argv)>1 else "upstream")
MP="https://raw.githubusercontent.com/jonasmr/microprofile/d95ba1c060eb7ffc0b178e6cb4e2c2da51de4683/"
STB="https://raw.githubusercontent.com/nothings/stb/af1a5bc352164740c1cc1354942b1c6b72eacb8a/"
PIN={
 "LICENSE":(MP+"LICENSE","83357a50f4bff590734e9758dd78b5ccf97999ca302105eedf0634c5e17a7208"),
 "microprofile.h":(MP+"microprofile.h","a3b4ee9991aaf8d28b82c6634f10af13386a071161df66d9a16719d43c7d0fac"),
 "microprofile.cpp":(MP+"microprofile.cpp","d22c48ce04320c1898e225acd6035e260183b914285487afea87f35f9dda8c66"),
 "microprofile_html.h":(MP+"microprofile_html.h","f2c4d3317d3c6078cf5a5ef06934afa6b01ba1cce708bfb3a0b5b2abe4b73695"),
 "microprofile_icons.h":(MP+"microprofile_icons.h","2dfa6e5159948f07a920522c45bf21e68fd9e076517584e2fe83831c91fbfd3d"),
 "stb/stb_sprintf.h":(STB+"stb_sprintf.h","e0b8c56e1084602290b9a17ef59f429b5293deb8cb9d8b0f20a14abc39b56520"),
 "stb/LICENSE":(STB+"LICENSE","bebfe904b14301657e4e5d655c811d51fd31b97c455b9cc2d8600d6bac6cff63"),
}
verify_only="--verify-only" in sys.argv[2:]
for rel,(url,expected) in PIN.items():
 p=root/rel
 if p.exists(): payload=p.read_bytes()
 elif verify_only: raise SystemExit(f"missing pinned source: {rel}")
 else:
  with urllib.request.urlopen(url,timeout=30) as req: payload=req.read(2*1024*1024+1)
 if hashlib.sha256(payload).hexdigest()!=expected: raise SystemExit(f"pin mismatch: {rel}")
 if not p.exists(): p.parent.mkdir(parents=True,exist_ok=True);p.write_bytes(payload)
 print(f"PIN_OK {rel} {expected}")
