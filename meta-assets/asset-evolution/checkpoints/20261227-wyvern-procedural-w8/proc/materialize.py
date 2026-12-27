import pathlib as p,base64,zlib,json
path=p.Path(__file__).resolve().parent;raw=base64.b64decode((path/'vessels.q16.deflate.b64').read_text(),validate=False);out=zlib.decompress(raw)
n=sum(v['segments'] for v in json.loads((path/'recipes.json').read_text())['panels'])
assert len(out)==n*13
(path/'vessels.q16.deflate').write_bytes(raw);(path/'vessels.q16.bin').write_bytes(out)
