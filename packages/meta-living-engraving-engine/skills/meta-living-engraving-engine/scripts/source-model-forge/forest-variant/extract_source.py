"""Extract authorized Violet3 forest descriptors, no asset fetch."""
import argparse, hashlib, json, pathlib
p=argparse.ArgumentParser();p.add_argument('html',type=pathlib.Path); p.add_argument('--out',type=pathlib.Path,default=pathlib.Path('forest_data.json'));a=p.parse_args()
b=a.html.read_bytes()
if hashlib.sha256(b).hexdigest()!='463b58f864f293a450d69d205f16e5a36d226008bce5983ba758d8a302ee4ab0':raise SystemExit('HOLD: exact source revision required')
s=b.decode();k=s.index('"DATA":',s.index('const X_BAG='))+7; data,_=json.JSONDecoder().raw_decode(s[k:])
if len(data)!=57 or sum(x['kind']=='wood' for x in data)!=29 or sum(x['kind']=='vine' for x in data)!=28:raise SystemExit('HOLD source registry mismatch')
a.out.write_text(json.dumps(data,separators=(',',':')))
