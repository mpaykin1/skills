#!/usr/bin/env python3
"""K003: preserve legacy KX cursor and native 17-word Mesh_Multiply ABI."""
from pathlib import Path
import sys

if len(sys.argv) != 2:
    raise SystemExit("usage: patch-k003-mesh-multiply.py <werkkzeug3_kkrieger-root>")
path = Path(sys.argv[1]) / "kdoc.cpp"
raw = path.read_bytes()
newline = b"\r\n" if b"\r\n" in raw else b"\n"
anchor = "          switch(typeByte)\n          {\n          case 'g': *op->GetEditPtrF(j) = sReadF16(data);".encode("ascii").replace(b"\n", newline)
addition = "#if defined(__EMSCRIPTEN__)\n          // Old Mesh_Multiply exports contain a reserved zero F24 after\n          // their 17 ABI words. Consume it without touching DataAnim[0].\n          if(j>=op->GetDataWords() && typeByte!='-')\n          {\n            if(kkClassIds[op->Command&255]==0x95 &&\n               op->Convention==0x46000111 && j==17 &&\n               typeByte=='f' && !pack[j+1])\n            {\n              if(sReadF24(data)!=0.0f)\n                sFatal(\"Nonzero reserved Mesh_Multiply KX field.\");\n              continue;\n            }\n            sFatal(\"KX packing exceeds declared operator data words.\");\n            continue;\n          }\n#endif\n".encode("ascii").replace(b"\n", newline)
if raw.count(addition + anchor) == 1:
    raise SystemExit(0)
if raw.count(anchor) != 1 or addition in raw:
    raise SystemExit("K003: source anchor mismatch; refusing to patch")
path.write_bytes(raw.replace(anchor, addition + anchor, 1))
