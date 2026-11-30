#!/usr/bin/env python3
"""Offline JSON-LD preflight and SchemaOrg-RS CLI adapter; no network or installs."""
import argparse
from html.parser import HTMLParser
import json
from pathlib import Path
import shutil
import subprocess
import sys

class Extract(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=False)
        self.blocks=[]; self.current=None
    def handle_starttag(self, tag, attrs):
        if tag=='script' and dict(attrs).get('type','').strip().lower()=='application/ld+json':
            self.current=[]
    def handle_data(self, data):
        if self.current is not None: self.current.append(data)
    def handle_endtag(self, tag):
        if tag=='script' and self.current is not None:
            self.blocks.append(''.join(self.current)); self.current=None

def unique(pairs):
    result={}
    for k,v in pairs:
        if k in result: raise ValueError('duplicate JSON key: '+k)
        result[k]=v
    return result

def reject_constant(s):
    raise ValueError('invalid JSON constant: '+s)

def syntax(path):
    parser=Extract(); parser.feed(path.read_text(encoding='utf-8')); parser.close()
    if parser.current is not None: raise ValueError('unclosed JSON-LD script')
    if not parser.blocks: raise ValueError('no JSON-LD')
    types=set()
    def walk(x):
        if isinstance(x,dict):
            if '@type' in x:
                t=x['@type']; t=[t] if isinstance(t,str) else t
                if not isinstance(t,list) or not t or not all(isinstance(v,str) and v.strip() for v in t): raise ValueError('invalid @type')
                types.update(t)
            for v in x.values(): walk(v)
        elif isinstance(x,list):
            for v in x: walk(v)
    for b in parser.blocks:
        x=json.loads(b,object_pairs_hook=unique,parse_constant=reject_constant)
        if not isinstance(x,(dict,list)) or not x: raise ValueError('empty or non-object JSON-LD')
        walk(x)
    if not types: raise ValueError('no typed entities')
    return sorted(types)

def main():
    p=argparse.ArgumentParser();p.add_argument('root',type=Path);p.add_argument('--file',action='append',default=[]);p.add_argument('--min-pages',type=int,default=1);p.add_argument('--binary',default='schemaorg-validate');p.add_argument('--syntax-only',action='store_true');a=p.parse_args()
    root=a.root.resolve()
    if not root.is_dir() or a.min_pages<1: p.error('valid root and positive min-pages required')
    paths=sorted({(root/f).resolve() for f in a.file} if a.file else {f.resolve() for f in root.rglob('*.html') if not any(k.startswith('.') or k in ('node_modules','tools') for k in f.relative_to(root).parts)})
    if len(paths)<a.min_pages or any(not f.is_relative_to(root) or not f.is_file() or f.suffix.lower()!='.html' for f in paths): p.error('missing, insufficient, or out-of-scope HTML')
    binary=None if a.syntax_only else shutil.which(a.binary)
    if not a.syntax_only and not binary: p.error('BLOCKED: schemaorg-validate not installed; use --syntax-only for partial check')
    bad=blocked=0
    for f in paths:
        name=str(f.relative_to(root))
        try: types=syntax(f)
        except (ValueError,OSError) as e:
            bad+=1; print(json.dumps({'file':name,'status':'FAIL','error':str(e)},ensure_ascii=False)); continue
        result={'file':name,'types':types,'status':'SYNTAX_ONLY'}
        if binary:
            try:
                proc=subprocess.run([binary,'--file',str(f),'--profile','none','--format','json','--severity','info'],capture_output=True,text=True,timeout=60)
                if proc.returncode not in (0,1): raise ValueError('validator input/process error: '+str(proc.returncode))
                data=json.loads(proc.stdout); nodes=data['extraction']['node_count']; errors=data['vocabulary']['error_count']; warnings=data['vocabulary']['warning_count']
                if type(nodes)!=int or nodes<1 or type(errors)!=int or errors<0 or type(warnings)!=int or warnings<0: raise ValueError('invalid or empty validator result')
                result.update(status='FAIL' if errors or proc.returncode else 'VOCABULARY_PASS',nodes=nodes,errors=errors,warnings=warnings,diagnostics=data['vocabulary']['diagnostics'])
                if result['status']=='FAIL': bad+=1
            except (ValueError,KeyError,TypeError,OSError,subprocess.TimeoutExpired) as e:
                blocked+=1;result.update(status='BLOCKED',error=str(e))
        print(json.dumps(result,ensure_ascii=False))
    print(json.dumps({'pages':len(paths),'failed':bad,'blocked':blocked,'mode':'syntax-only' if a.syntax_only else 'vocabulary'}))
    return 2 if blocked else 1 if bad else 0
if __name__=='__main__': sys.exit(main())
