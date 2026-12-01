#!/usr/bin/env python3
"""Audit a static site's local targets/anchors and explicitly allowed public URLs."""
import argparse, html, json, pathlib, re, shutil, subprocess, sys, tempfile
from html.parser import HTMLParser
from urllib.parse import urlsplit, urljoin, unquote, urldefrag

class Page(HTMLParser):
    def __init__(self, text):
        super().__init__(convert_charrefs=True); self.links=[]; self.ids=set(); self.base=None; self.feed(text)
    def handle_starttag(self, tag, attrs):
        a=dict(attrs)
        if a.get('id'): self.ids.add(a['id'])
        if tag=='a' and a.get('name'): self.ids.add(a['name'])
        if tag=='base' and a.get('href'): self.base=a['href']
        key='href' if tag in ('a','area','link') else 'src' if tag in ('img','audio','video','source','script','iframe') else None
        if key and a.get(key): self.links.append(a[key])
        if tag=='video' and a.get('poster'): self.links.append(a['poster'])
        if tag=='meta' and (a.get('property','').startswith('og:image') or a.get('name')=='twitter:image') and a.get('content','').startswith('https://'): self.links.append(a['content'])

def main():
    p=argparse.ArgumentParser(); p.add_argument('root',type=pathlib.Path); p.add_argument('--base',required=True); p.add_argument('--output',type=pathlib.Path,required=True); p.add_argument('--online',action='store_true'); p.add_argument('--allow-host',action='append',default=[]); p.add_argument('--binary',default='lychee'); a=p.parse_args()
    root=a.root.resolve(); base=urlsplit(a.base)
    if not root.is_dir() or base.scheme!='https' or not base.hostname or base.username or base.password or base.query or base.fragment or not base.path.endswith('/'): p.error('Use existing site directory and HTTPS production root ending in /')
    allowed={base.hostname,*a.allow_host}; errors=[]; external=set(); network=set(); skipped=set(); pages={}
    files=sorted(x for x in root.rglob('*.html') if x.is_file() and x.resolve().is_relative_to(root))
    if not files: p.error('No HTML pages found')
    def parse(f):
        if f not in pages: pages[f]=Page(f.read_text(encoding='utf-8'))
        return pages[f]
    def local_path(path):
        rel=unquote(path[len(base.path):]); f=(root/rel).resolve()
        if not f.is_relative_to(root): return None
        if f.is_dir(): f=f/'index.html'
        return f if f.is_file() else None
    for f in files:
        page=parse(f); rel=f.relative_to(root).as_posix(); pageurl=urljoin(a.base,rel[:-10] if rel.endswith('index.html') else rel)
        network.add(pageurl)
        for raw in page.links:
            url=urljoin(urljoin(pageurl,page.base or ''),raw); u=urlsplit(url)
            if u.scheme not in ('http','https'): continue
            if u.username or u.password or not u.hostname:
                errors.append([rel,raw,'invalid URL']); continue
            if u.netloc==base.netloc and u.path.startswith(base.path):
                target=local_path(u.path)
                if target is None: errors.append([rel,raw,'missing local target']); continue
                if u.fragment and target.suffix.lower() in ('.html','.htm') and not u.fragment.startswith(':~:text=') and unquote(u.fragment) not in parse(target).ids: errors.append([rel,raw,'missing anchor']); continue
                network.add(url)
            else:
                external.add(url)
                if u.scheme=='https' and u.hostname in allowed and u.port in (None,443): network.add(url)
                else: skipped.add(url)
    report={'local_pages':len(files),'local_errors':errors,'external_urls':len(external),'network_candidates':len(network),'unapproved_urls':len(skipped),'network_status':'NOT_RUN'}
    def save():
        a.output.parent.mkdir(parents=True,exist_ok=True); a.output.write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n')
    save()
    if errors: return 1
    if not a.online: return 0
    binary=shutil.which(a.binary)
    if not binary: report['network_status']='BLOCKED: Lychee not installed'; save(); return 2
    if len(network)>2000: report['network_status']='BLOCKED: too many URLs; split site scope'; save(); return 2
    with tempfile.TemporaryDirectory() as d:
        tmp=pathlib.Path(d); inp=tmp/'links.html'; out=tmp/'lychee.json'; config=tmp/'lychee.toml'; config.write_text('')
        inp.write_text('<html><body>'+''.join('<a href="'+html.escape(u,quote=True)+'">link</a>\n' for u in sorted(network))+'</body></html>')
        cmd=[binary,'--config',str(config),'--format','json','--output',str(out),'--no-progress','--exclude-all-private','--max-concurrency','4','--host-concurrency','1','--host-request-interval','500ms','--timeout','20','--max-retries','1','--include-fragments=anchor-only','--method','get',str(inp)]
        try:
            run=subprocess.run(cmd,cwd=tmp,timeout=1200)
            if not out.is_file(): raise RuntimeError('Lychee produced no JSON')
            data=json.loads(out.read_text());
            if not isinstance(data,dict) or not data: raise RuntimeError('invalid report')
            report['lychee']=data; report['exit_code']=run.returncode
            report['network_status']='COMPLETED_REVIEW_REQUIRED' if run.returncode==0 else 'FAIL_OR_INCONCLUSIVE'
        except (OSError,ValueError,RuntimeError,subprocess.TimeoutExpired) as e:
            report['network_status']='BLOCKED: '+str(e); save(); return 2
    save(); return run.returncode
if __name__=='__main__': sys.exit(main())
