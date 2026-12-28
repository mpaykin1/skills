"""Lossless secondary storage for auxiliary angle images under the shared disk budget. Preserve raw PNG SHA in capture receipt and verify every decoded RGBA byte."""
import sys,io
from PIL import Image
raw=sys.stdin.buffer.read();im=Image.open(io.BytesIO(raw)).convert('RGBA');o=io.BytesIO();im.save(o,format='WEBP',lossless=True,quality=100,method=2,exact=True);b=o.getvalue();assert Image.open(io.BytesIO(b)).convert('RGBA').tobytes()==im.tobytes(), 'lossy proof storage rejected';sys.stdout.buffer.write(b)
