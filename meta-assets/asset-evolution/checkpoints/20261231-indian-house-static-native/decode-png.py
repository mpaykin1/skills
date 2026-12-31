"""CPU-only diagnostic actual PNG RGBA decode, not a browser output claim."""
import sys,struct,io
from PIL import Image
im=Image.open(io.BytesIO(sys.stdin.buffer.read()));assert im.format=='PNG'
im=im.convert('RGBA')
sys.stdout.buffer.write(struct.pack('<II',*im.size)+im.tobytes())
