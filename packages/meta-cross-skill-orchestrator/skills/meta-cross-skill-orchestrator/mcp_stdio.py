#!/usr/bin/env python3
"""Local, explicitly configured MCP bridge (legacy 2025-11-25 stdio).
No HTTP listener, arbitrary commands, model API, background jobs or remote uploads.
"""
import argparse
import json
import re
import sys
from pathlib import Path
from dispatcher import digest
from run_html_pipeline import run, SOURCES

VERSION = '0.1.7'
PROTOCOLS = {'2025-03-26', '2025-06-18', '2025-11-25'}
MAX_LINE = 65536
EMPTY = {'type': 'object', 'properties': {}, 'additionalProperties': False}
TOOLS = [
    {'name': 'meta_cross_skill_status', 'description': 'Read the configured local run status; no game changes or publication.', 'inputSchema': EMPTY,
     'annotations': {'readOnlyHint': True, 'openWorldHint': False}},
    {'name': 'meta_cross_skill_run', 'description': 'Execute the three pinned offline META tools on the configured authorized HTML copy. Writes private candidate artifacts and checkpoint; does not change the original or verify gameplay.', 'inputSchema': EMPTY,
     'annotations': {'readOnlyHint': False, 'destructiveHint': False, 'idempotentHint': True, 'openWorldHint': False}},
]

class RpcError(Exception):
    def __init__(self, code, message): self.code, self.message = code, message

class Bridge:
    def __init__(self, args):
        self.args = args
        self.source = Path(args.html).resolve(strict=True)
        self.work = Path(args.work_root).resolve()
        self.library = Path(args.library).resolve()
        if not self.source.is_file() or self.source.suffix.lower() not in ('.html', '.htm') or self.source.stat().st_size > 256*1024*1024:
            raise ValueError('expected authorized HTML <=256 MiB')
        if self.work == self.library or self.work.is_relative_to(self.library) or self.library.is_relative_to(self.work):
            raise ValueError('work and private library must be separate roots')
        if self.source.is_relative_to(self.work) or self.source.is_relative_to(self.library):
            raise ValueError('original must be outside output roots')
        if not re.fullmatch(r'[A-Za-z0-9_-]{1,128}', args.run_id): raise ValueError('invalid run ID')
        if not re.fullmatch(r'[A-Za-z0-9][A-Za-z0-9._-]{0,105}', args.project_id): raise ValueError('invalid project ID')
        self.source_hash = digest(self.source)
        if self.source_hash != args.source_sha256: raise ValueError('authorized source SHA-256 mismatch')
        self.registry = json.loads(Path(args.registry).read_text(encoding='utf8')) if args.registry else {k:v['version'] for k,v in SOURCES.items()}
        if not isinstance(self.registry, dict) or not 1 <= len(self.registry) <= 512 or not all(isinstance(k,str) and isinstance(v,str) and 0<len(k)<=128 and 0<len(v)<=128 for k,v in self.registry.items()):
            raise ValueError('invalid registry')
        if any(self.registry.get(n)!=r['version'] for n,r in SOURCES.items()): raise ValueError('registry does not match pinned source versions')
        self.statepath = self.library / 'cross-skill' / args.run_id / 'state.json'
        self.phase = 'new'

    def summarize(self, state):
        jobs = {}
        for name, job in state.get('jobs', {}).items():
            jobs[name] = {'skill': job['skill'], 'status': job['status'], 'attempts': job.get('attempts',0),
                          'artifacts': [{'name': a['name'], 'sha256': a['sha256']} for a in job.get('artifacts',[])]}
        return {'project_id':self.args.project_id, 'run_id': self.args.run_id, 'source_sha256':self.source_hash,
                'registry_count': len(self.registry), 'available_adapters': sorted(SOURCES),
                'skills':{k:v['status'] for k,v in state.get('skills',{}).items()}, 'jobs':jobs,
                'scope':'static private candidate pack only; gameplay, publication and autonomous AI execution unverified'}

    def status(self):
        if digest(self.source) != self.source_hash: raise ValueError('source changed')
        if self.statepath.is_symlink() or not self.statepath.resolve().is_relative_to(self.library): raise ValueError('unsafe checkpoint path')
        if not self.statepath.exists(): return self.summarize({})
        state = json.loads(self.statepath.read_text(encoding='utf8'))
        if state['registry']!=self.registry or state['project']['source_sha256']!=self.source_hash or state['project']['project_id']!=self.args.project_id or state['project']['staging']!=str(self.work/self.args.run_id):
            raise ValueError('checkpoint identity mismatch')
        for j in state['jobs'].values():
            if j['status']=='saved_local':
                for a in j['artifacts']:
                    h=a['sha256']; dest=self.library/a['path']
                    if not re.fullmatch(r'[0-9a-f]{64}',h) or a['path']!=f'objects/{h[:2]}/{h}' or dest.is_symlink() or not dest.resolve().is_relative_to(self.library) or not dest.is_file() or digest(dest)!=h:
                        raise ValueError('checkpoint artifact missing or corrupt')
        return self.summarize(state)

    def execute(self):
        self.status()
        # Only the preconfigured input can reach the existing pipeline.
        run(self.source,self.work,self.library,self.args.run_id,self.registry,self.args.project_id)
        return self.status()

    def request(self, method, params):
        if method=='initialize':
            if self.phase!='new': raise RpcError(-32600,'already initialized')
            version=params.get('protocolVersion')
            if not isinstance(version,str): raise RpcError(-32602,'protocolVersion required')
            self.phase='initializing'
            return {'protocolVersion':version if version in PROTOCOLS else '2025-11-25',
                    'capabilities':{'tools':{}}, 'serverInfo':{'name':'meta-cross-skill-orchestrator-local','version':VERSION}}
        if method=='ping': return {}
        if self.phase!='ready': raise RpcError(-32002,'initialize and send notifications/initialized first')
        if method=='tools/list':
            if params.get('cursor') is not None: raise RpcError(-32602,'no pagination cursor')
            return {'tools':TOOLS}
        if method=='tools/call':
            name=params.get('name'); arguments=params.get('arguments',{})
            if name not in {t['name'] for t in TOOLS} or not isinstance(arguments,dict) or arguments:
                raise RpcError(-32602,'unknown tool or unexpected arguments')
            try:
                data=self.status() if name=='meta_cross_skill_status' else self.execute()
                is_error=name=='meta_cross_skill_run' and (len(data['jobs'])!=len(SOURCES) or any(x['status']!='saved_local' for x in data['jobs'].values()))
            except Exception as e:
                # Do not expose arbitrary exception strings or private paths to the client.
                print(f'Local META operation blocked: {type(e).__name__}',file=sys.stderr)
                data={'status':'blocked','error_type':type(e).__name__,'message':'Inspect local authorized run configuration and checkpoint.'};is_error=True
            return {'content':[{'type':'text','text':json.dumps(data,ensure_ascii=False)}], 'isError':is_error}
        raise RpcError(-32601,'method not found')

    def process(self, m):
        if not isinstance(m,dict) or m.get('jsonrpc')!='2.0' or not isinstance(m.get('method'),str):
            raise RpcError(-32600,'invalid request')
        if 'id' not in m:
            if m['method']=='notifications/initialized' and self.phase=='initializing':self.phase='ready'
            return None
        if type(m['id']) not in (str,int): raise RpcError(-32600,'invalid request ID')
        params=m.get('params',{})
        if not isinstance(params,dict):raise RpcError(-32602,'object params required')
        return {'jsonrpc':'2.0','id':m['id'],'result':self.request(m['method'],params)}

def send(msg):
    if msg is not None: print(json.dumps(msg,ensure_ascii=False,separators=(',',':')),flush=True)

def main():
    p=argparse.ArgumentParser(description=__doc__)
    for k in ('html','source-sha256','work-root','library','run-id','project-id'): p.add_argument('--'+k,required=True)
    p.add_argument('--registry')
    bridge=Bridge(p.parse_args())
    while True:
        line=sys.stdin.buffer.readline(MAX_LINE+1)
        if not line:break
        if len(line)>MAX_LINE:
            if not line.endswith(b'\n'):
                while (rest:=sys.stdin.buffer.readline(MAX_LINE+1)) and not rest.endswith(b'\n'): pass
            send({'jsonrpc':'2.0','id':None,'error':{'code':-32600,'message':'request too large'}});continue
        m=None
        try:
            m=json.loads(line)
            send(bridge.process(m))
        except (UnicodeError,json.JSONDecodeError):
            send({'jsonrpc':'2.0','id':None,'error':{'code':-32700,'message':'parse error'}})
        except RpcError as e:
            if isinstance(m,dict) and 'id' not in m and isinstance(m.get('method'),str):continue
            ident=m.get('id') if isinstance(m,dict) and type(m.get('id')) in (str,int) else None
            send({'jsonrpc':'2.0','id':ident,'error':{'code':e.code,'message':e.message}})

if __name__=='__main__':main()
