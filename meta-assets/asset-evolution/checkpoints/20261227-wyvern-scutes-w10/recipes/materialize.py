import base64,pathlib
for f in pathlib.Path(__file__).parent.glob('*.deflate.b64'):
 f.with_suffix('').write_bytes(base64.b64decode(f.read_bytes(),validate=True))
