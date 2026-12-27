import pathlib,gzip,base64,json,hashlib
p=pathlib.Path('.');m=json.loads((p/'proof-index.json').read_text())['clock-native-proof.json'];e=(p/m['encodedPath']).read_bytes();assert hashlib.sha256(e).hexdigest()==m['encodedSHA256'];z=base64.b64decode(e);assert hashlib.sha256(z).hexdigest()==m['gzipSHA256'];b=gzip.decompress(z);assert hashlib.sha256(b).hexdigest()==m['rawSHA256'];(p/'clock-native-proof.json').write_bytes(b)
print('Actual original native proof reconstructed exactly:',len(b))
