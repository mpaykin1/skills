#!/usr/bin/env python3
"""Validate only HTML files under an explicitly selected site directory."""
import argparse, json, pathlib, shutil, subprocess, sys, tempfile
from html.parser import HTMLParser
from collections import Counter

class Basic(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.ids=[]; self.h1=0; self.lang=None; self.titles=0; self.missing_alt=0
    def handle_starttag(self, tag, attrs):
        a=dict(attrs)
        if 'id' in a: self.ids.append(a['id'])
        if tag=='html': self.lang=a.get('lang')
        if tag=='h1': self.h1+=1
        if tag=='title': self.titles+=1
        if tag=='img' and 'alt' not in a: self.missing_alt+=1
    handle_startendtag=handle_starttag
    def issues(self):
        out=[]
        if not self.lang or not self.lang.strip(): out.append('missing html lang')
        if self.h1!=1: out.append(f'H1 count={self.h1}')
        if self.titles!=1: out.append(f'title count={self.titles}')
        if self.missing_alt: out.append(f'images without alt={self.missing_alt}')
        out += ['duplicate id: '+str(k) for k,v in Counter(self.ids).items() if v>1]
        return out

def main():
    p=argparse.ArgumentParser(); p.add_argument('root'); p.add_argument('--output',required=True); p.add_argument('--binary',default='html-validate'); p.add_argument('--basic-only',action='store_true'); p.add_argument('--expected-pages',type=int); a=p.parse_args()
    root=pathlib.Path(a.root).resolve()
    if not root.is_dir(): p.error('root must be a site directory')
    files=sorted(x for x in root.rglob('*.html') if x.is_file() and x.resolve().is_relative_to(root) and not any(k in ('node_modules','.git') for k in x.relative_to(root).parts))
    if not files or (a.expected_pages is not None and len(files)!=a.expected_pages): p.error(f'unexpected page count: {len(files)}')
    rows=[]; failed=False; blocked=False
    binary=shutil.which(a.binary) if not a.basic_only else None
    version=None
    if binary:
        try:
            v=subprocess.run([binary,'--version'],capture_output=True,text=True,timeout=20)
            if v.returncode: blocked=True; binary=None
            else: version=v.stdout.strip()
        except (OSError,subprocess.TimeoutExpired): blocked=True; binary=None
    elif not a.basic_only: blocked=True
    with tempfile.TemporaryDirectory() as td:
        # Root config prevents loading executable project-local config. Copy HTML
        # into isolated directory; use installed package's documented preset.
        base=pathlib.Path(td); cfg=base/'htmlvalidate.json'
        cfg.write_text(json.dumps({'root':True,'extends':['html-validate:recommended']}))
        for i,f in enumerate(files):
            raw=f.read_text(encoding='utf-8'); parser=Basic(); parser.feed(raw); parser.close()
            issues=parser.issues(); row={'path':str(f.relative_to(root)), 'basic_issues':issues}; failed |= bool(issues)
            if binary:
                copy=base/f'page-{i}.html'; copy.write_text(raw,encoding='utf-8')
                try:
                    r=subprocess.run([binary,'--config',str(cfg),'--formatter','json',str(copy)],cwd=base,capture_output=True,text=True,timeout=60)
                    try: data=json.loads(r.stdout)
                    except ValueError: data=None
                    if r.returncode not in (0,1) or not isinstance(data,list) or not data or any(not isinstance(d,dict) or not isinstance(d.get('messages'),list) for d in data):
                        row['validator']='BLOCKED'; row['detail']=r.stderr[-1000:]; blocked=True
                    else:
                        row['validator']='FAIL' if r.returncode or any(d.get('errorCount',0)>0 for d in data) else 'PASS'; row['messages']=[m for d in data for m in d['messages']]; failed |= row['validator']=='FAIL'
                except (OSError,subprocess.TimeoutExpired) as e: row['validator']='BLOCKED'; row['detail']=str(e); blocked=True
            else: row['validator']='NOT_RUN' if a.basic_only else 'BLOCKED'
            rows.append(row)
    out=pathlib.Path(a.output); out.parent.mkdir(parents=True,exist_ok=True)
    status='BLOCKED' if blocked else 'FAIL' if failed else 'BASIC_ONLY' if a.basic_only else 'PASS'
    out.write_text(json.dumps({'status':status,'version':version,'pages':len(rows),'results':rows},ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
    print(status, len(rows)); return 2 if blocked else 1 if failed else 0
if __name__=='__main__': sys.exit(main())
