#!/usr/bin/env python3
"""Bounded public-page diagnostics through a trusted, locally installed MCP server."""
import argparse, json, os, pathlib, queue, shutil, subprocess, sys, threading, time, tempfile
from urllib.parse import urlsplit

class Client:
    def __init__(self, p):
        self.p=p; self.seq=0; self.q=queue.Queue()
        def read():
            try:
                for line in p.stdout:
                    self.q.put(json.loads(line))
            except Exception as e: self.q.put(e)
            finally: self.q.put(EOFError('MCP stdout closed'))
        threading.Thread(target=read,daemon=True).start()
    def send(self,obj):
        self.p.stdin.write(json.dumps(obj)+'\n');self.p.stdin.flush()
    def request(self,method,params=None,timeout=90):
        self.seq+=1; i=self.seq
        self.send(dict(jsonrpc='2.0',id=i,method=method,params=params or {}))
        end=time.monotonic()+timeout
        while True:
            item=self.q.get(timeout=max(0,end-time.monotonic()))
            if isinstance(item,Exception): raise item
            if item.get('id')!=i: continue
            if 'error' in item: raise RuntimeError(str(item['error']))
            result=item['result']
            if isinstance(result,dict) and result.get('isError'): raise RuntimeError(method+': '+str(result.get('content',''))[:1000])
            return result
    def call(self,name,args=None,timeout=90):
        return self.request('tools/call',dict(name=name,arguments=args or {}),timeout)

def main():
    p=argparse.ArgumentParser();p.add_argument('url');p.add_argument('--binary',default='chrome-devtools-mcp');p.add_argument('--output',required=True);a=p.parse_args()
    u=urlsplit(a.url)
    if u.scheme!='https' or not u.hostname or u.username or u.password or u.query or u.fragment: p.error('Use an authorized public HTTPS URL without credentials, query or fragment')
    binary=shutil.which(a.binary)
    if not binary: p.error('Verified local chrome-devtools-mcp executable is not installed')
    cmd=[binary,'--headless','--isolated','--no-usage-statistics','--no-performance-crux','--no-page-id-routing','--no-file-navigations','--redact-network-headers']
    env=dict(os.environ,CHROME_DEVTOOLS_MCP_NO_CONFIG_DISCOVERY='1',CHROME_DEVTOOLS_MCP_NO_USAGE_STATISTICS='1')
    with tempfile.TemporaryFile(mode='w+t') as err:
        proc=subprocess.Popen(cmd,stdin=subprocess.PIPE,stdout=subprocess.PIPE,stderr=err,text=True,bufsize=1,env=env,start_new_session=True)
        try:
            c=Client(proc);init=c.request('initialize',dict(protocolVersion='2025-06-18',capabilities={},clientInfo={'name':'seo-site-engineer','version':'1.5.0'}));c.send(dict(jsonrpc='2.0',method='notifications/initialized'))
            specs={};params={}
            while True:
                res=c.request('tools/list',params);specs.update({t['name']:t for t in res['tools']});cursor=res.get('nextCursor')
                if not cursor:break
                params={'cursor':cursor}
            needed={'new_page','resize_page','performance_start_trace','list_network_requests','evaluate_script'}
            if needed-specs.keys(): raise RuntimeError('Missing tools: '+str(sorted(needed-specs.keys())))
            c.call('new_page',{'url':a.url});c.call('resize_page',{'width':390,'height':844})
            # Fixed read-only script; never evaluates input from inspected pages.
            check=c.call('evaluate_script',{'function':'() => ({url:location.origin+location.pathname, title:document.title, canonical:document.querySelector("link[rel=canonical]")?.href || null, h1:document.querySelectorAll("h1").length, navigationStatus:performance.getEntriesByType("navigation")[0]?.responseStatus || null})'})
            trace=c.call('performance_start_trace',{'autoStop':True,'reload':True},timeout=120)
            network=c.call('list_network_requests',{'resourceTypes':['Document','Script','Stylesheet','Image','Font']}) if 'resourceTypes' in specs['list_network_requests'].get('inputSchema',{}).get('properties',{}) else c.call('list_network_requests')
            out={'scope':a.url,'server':init.get('serverInfo'), 'viewport':[390,844],'mode':'lab-diagnostic','dom':check,'trace':trace,'network':network,'status':'diagnostics_collected_not_seo_pass'}
            dest=pathlib.Path(a.output);dest.parent.mkdir(parents=True,exist_ok=True);dest.write_text(json.dumps(out,ensure_ascii=False,indent=2)+'\n')
        finally:
            proc.terminate()
            try:proc.wait(timeout=10)
            except subprocess.TimeoutExpired:proc.kill();proc.wait()
    return 0
if __name__=='__main__':sys.exit(main())
