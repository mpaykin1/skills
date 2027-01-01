"""Independent subset of documented Playgama package checks; NOT server certification."""
import argparse,json,re
from pathlib import Path
p=argparse.ArgumentParser();p.add_argument('directory');a=p.parse_args()
root=Path(a.directory);files=[p for p in root.rglob('*') if p.is_file()]
entry=root/'index.html'
checks={'root_index':entry.is_file(),'latin_file_paths':all(x.relative_to(root).as_posix().isascii() for x in files),
'no_localhost_asset_reference':not any(re.search(r'(?:src|href)\s*=\s*["\'](?:https?://)?(?:localhost|127\.0\.0\.1)(?:[:/])',x.read_text(errors='replace'),re.I) for x in files if x.suffix in ('.html','.htm')),
'unpacked_bytes':sum(x.stat().st_size for x in files)}
print(json.dumps({'checks':checks,'not_tested':['compressed archive <= 300 MB','runtime startup memory','SDK behavior','real mobile touch and desktop keyboard','external link consent','offline runtime and all assets','manual moderation']},indent=2))
