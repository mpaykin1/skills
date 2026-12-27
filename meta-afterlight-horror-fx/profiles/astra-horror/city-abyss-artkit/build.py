from pathlib import Path
import sys
root=Path(__file__).resolve().parent
vendor=Path(sys.argv[1])
template=(root/'preview.html').read_text()
template=template.replace('/*VENDOR*/',vendor.read_text()).replace('/*ARTKIT*/',(root/'art-kit.js').read_text())
out=Path(sys.argv[2]);out.write_text(template)
