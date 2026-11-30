#!/usr/bin/env python3
"""Scoped IndexNow submission; batch payload adapted from gonzague/indexnow-submitter (MIT)."""
import argparse, hashlib, json, os, re, sys, tempfile, time
from pathlib import Path
from urllib.parse import urlsplit, unquote, urljoin
from urllib.request import Request, build_opener, HTTPRedirectHandler
from urllib.error import HTTPError
from urllib.robotparser import RobotFileParser
from html.parser import HTMLParser
import xml.etree.ElementTree as ET

ENDPOINT = 'https://api.indexnow.org/indexnow'
LIMIT = 8_000_000
class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self,*a,**kw): return None
opener=build_opener(NoRedirect())

def fetch(url, data=None, missing=False):
    req=Request(url,data=data,headers={'User-Agent':'SEO-Site-Engineer/1.10','Content-Type':'application/json; charset=utf-8'} if data is not None else {'User-Agent':'SEO-Site-Engineer/1.10'})
    try:
        with opener.open(req,timeout=15) as r:
            b=r.read(LIMIT+1)
            if len(b)>LIMIT: raise ValueError('Response too large')
            return r.status,r.headers,b
    except HTTPError as e:
        if missing and e.code==404: return 404,e.headers,b''
        raise ValueError('HTTP '+str(e.code)) from None

def parsed(url):
    p=urlsplit(url)
    if p.scheme!='https' or not p.hostname or p.username or p.password or p.port or p.query or p.fragment or not p.path.startswith('/') or '%' in p.path or '\\' in p.path or any(x in ('.','..') for x in p.path.split('/')) or any(c.isspace() or ord(c)<32 for c in url):
        raise ValueError('Unsupported or unsafe HTTPS URL')
    return p

def within(url,root):
    p,q=parsed(url),parsed(root)
    if not q.path.endswith('/') or p.netloc!=q.netloc or not p.path.startswith(q.path): raise ValueError('URL outside authorized root')
    return p

class Page(HTMLParser):
    def __init__(self): super().__init__();self.canon=[];self.robots=[]
    def handle_starttag(self,tag,attrs):
        a=dict(attrs)
        if tag=='link' and 'canonical' in (a.get('rel') or '').lower().split(): self.canon.append(a.get('href'))
        if tag=='meta' and (a.get('name') or '').lower() in ('robots','googlebot','bingbot','yandex','yandexbot','naverbot'): self.robots.append(a.get('content') or '')

def forbidden(s): return bool(re.search(r'\b(noindex|none)\b',s,re.I))

def chunks(urls,host,key,location,size=100):
    # Adapted from IndexNowSubmitter._chunk_urls, with explicit keyLocation.
    for i in range(0,len(urls),size):
        yield {'host':host,'key':key,'keyLocation':location,'urlList':urls[i:i+size]}

def save(path,state):
    path.parent.mkdir(parents=True,exist_ok=True)
    fd,tmp=tempfile.mkstemp(dir=path.parent,prefix='.indexnow-')
    try:
        with os.fdopen(fd,'w') as f: json.dump(state,f,indent=2);f.write('\n')
        os.replace(tmp,path)
    finally:
        if os.path.exists(tmp): os.unlink(tmp)

def main():
    p=argparse.ArgumentParser();p.add_argument('--root',required=True);p.add_argument('--sitemap',required=True);p.add_argument('--key-location',required=True);p.add_argument('--changed',type=Path,required=True);p.add_argument('--state',type=Path,required=True);p.add_argument('--submit',action='store_true');a=p.parse_args()
    root=parsed(a.root);within(a.sitemap,a.root);kurl=within(a.key_location,a.root)
    key=os.getenv('INDEXNOW_KEY','')
    if not re.fullmatch('[A-Za-z0-9-]{8,128}',key): raise ValueError('INDEXNOW_KEY missing or invalid')
    keydir=kurl.path.rsplit('/',1)[0]+'/'
    if not root.path.startswith(keydir): raise ValueError('Key location does not authorize root')
    status,headers,b=fetch(a.key_location)
    if status!=200 or b.decode('utf-8').strip()!=key or 'text/plain' not in headers.get('Content-Type','').lower(): raise ValueError('Published key verification failed')
    time.sleep(.5)
    status,_,b=fetch(a.sitemap)
    if status!=200 or re.search(br'<!\s*(DOCTYPE|ENTITY)',b,re.I): raise ValueError('Unsafe or unavailable sitemap')
    xml=ET.fromstring(b);ns='{http://www.sitemaps.org/schemas/sitemap/0.9}'
    if xml.tag!=ns+'urlset': raise ValueError('Expected flat sitemap urlset')
    locs=set()
    for el in xml.findall(ns+'url'):
        u=(el.findtext(ns+'loc') or '').strip();within(u,a.root);locs.add(u)
    if not locs: raise ValueError('Empty sitemap')
    changed=list(dict.fromkeys(x.strip() for x in a.changed.read_text(encoding='utf-8').splitlines() if x.strip()))
    if not changed or len(changed)>300: raise ValueError('Expected 1–300 explicit changed URLs')
    for u in changed:
        within(u,a.root)
        if u not in locs: raise ValueError('Changed URL not in published sitemap')
    time.sleep(.5)
    status,_,b=fetch('https://'+root.netloc+'/robots.txt',missing=True)
    if status not in (200,404): raise ValueError('robots unavailable')
    robot=RobotFileParser();robot.parse(b.decode('utf-8').splitlines())
    state=json.loads(a.state.read_text()) if a.state.exists() else {'root':a.root,'urls':{}}
    if state.get('root')!=a.root or not isinstance(state.get('urls'),dict): raise ValueError('State root mismatch')
    verified={}
    for u in changed:
        if not all(robot.can_fetch(bot,u) for bot in ('*','bingbot','YandexBot','Googlebot')): raise ValueError('robots blocks changed URL')
        time.sleep(.5)
        status,h,b=fetch(u)
        if status!=200 or 'text/html' not in h.get('Content-Type','').lower() or forbidden(' '.join(h.get_all('X-Robots-Tag',[]))): raise ValueError('Page not eligible')
        page=Page();page.feed(b.decode('utf-8'));page.close()
        if len(page.canon)!=1 or not page.canon[0] or urljoin(u,page.canon[0])!=u or any(map(forbidden,page.robots)): raise ValueError('Canonical or robots mismatch')
        digest=hashlib.sha256(b).hexdigest()
        if state['urls'].get(u,{}).get('sha256')!=digest: verified[u]=digest
    print(json.dumps({'verified':len(changed),'changed_not_submitted':len(verified),'mode':'submit' if a.submit else 'dry-run'}))
    if not a.submit: return 0
    for payload in chunks(list(verified),root.netloc,key,a.key_location):
        time.sleep(.5);status,_,_=fetch(ENDPOINT,json.dumps(payload).encode('utf-8'))
        if status not in (200,202): raise ValueError('Unexpected IndexNow response')
        for u in payload['urlList']: state['urls'][u]={'sha256':verified[u],'status':'accepted' if status==200 else 'key_pending'}
        save(a.state,state);print('HTTP',status,'URLs',len(payload['urlList']),'(not proof of indexing)')
    return 0
if __name__=='__main__':
    try: sys.exit(main())
    except Exception as e: print('BLOCKED: '+str(e),file=sys.stderr);sys.exit(2)
