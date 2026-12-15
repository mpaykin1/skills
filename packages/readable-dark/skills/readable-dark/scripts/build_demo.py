#!/usr/bin/env python3
"""Inline readable-dark.js + readable-dark-glsl.js into demo.src.html -> demo.html (one standalone file)."""
import pathlib, re, sys
d = pathlib.Path(__file__).resolve().parent.parent
ref, rt = d / 'references', d / 'runtime'
strip = lambda t: re.sub(r"\nif\(typeof module!=='undefined'\)[^\n]*", "", t)
src = (ref / 'demo.src.html').read_text()
for mark, f in (('/*RD_JS*/', 'readable-dark.js'), ('/*RD_GLSL*/', 'readable-dark-glsl.js')):
    if src.count(mark) != 1: sys.exit('marker missing: ' + mark)
    src = src.replace(mark, strip((rt / f).read_text()))
(ref / 'demo.html').write_text(src)
print('demo.html', round(len(src.encode()) / 1024, 1), 'KB')
