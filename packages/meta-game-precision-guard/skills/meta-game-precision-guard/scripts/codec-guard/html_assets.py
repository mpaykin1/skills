"""Exact source-span audit and explicitly approved gzip replacement, no release claim."""
import base64, hashlib, json, subprocess, tempfile, zlib
from pathlib import Path
from html.parser import HTMLParser

MAX_HTML=128*1024*1024
MAX_RAW=64*1024*1024

class Scripts(HTMLParser):
    def __init__(self,text):
        super().__init__(convert_charrefs=False)
        self.text=text; self.lines=[0]; self.parts=[]; self.active=False
        self.lines.extend(i+1 for i,c in enumerate(text) if c=='\n')
    def handle_starttag(self,tag,attrs):
        if tag=='script':
            a=dict(attrs)
            self.active='src' not in a and a.get('type','').lower() in ('','module','text/javascript','application/javascript')
    def handle_endtag(self,tag):
        if tag=='script': self.active=False
    def handle_data(self,data):
        if self.active:
            line,col=self.getpos(); pos=self.lines[line-1]+col
            if self.text[pos:pos+len(data)]!=data: raise ValueError('script span mismatch')
            self.parts.append((pos,data))

def sha(data): return hashlib.sha256(data).hexdigest()

def locate(html,names,parser,node='node'):
    if not 1<=len(names)<=64 or len(set(names))!=len(names) or len(html)>MAX_HTML: raise ValueError('invalid audit scope')
    text=html.decode('utf8'); p=Scripts(text);p.feed(text);p.close();found={}
    with tempfile.TemporaryDirectory(prefix='pg-ast-') as d:
        path=Path(d)/'inline.js'
        for pos,script in p.parts:
            path.write_bytes(script.encode('utf8'))
            r=subprocess.run([node,str(Path(parser).resolve(strict=True)),str(path),json.dumps(names)],capture_output=True,timeout=30,check=True)
            if len(r.stdout)>65536: raise ValueError('AST output limit')
            offset=len(text[:pos].encode('utf8'))
            for row in json.loads(r.stdout):
                name=row['name']; a,b=offset+row['start'],offset+row['end']
                if name not in names or name in found or not 0<=a<b<=len(html): raise ValueError('ambiguous source literal')
                found[name]=(a,b)
    if set(found)!=set(names): raise ValueError('missing approved source literal')
    return found

def decode_gzip(encoded):
    blob=base64.b64decode(encoded,validate=True)
    if base64.b64encode(blob)!=encoded: raise ValueError('noncanonical Base64')
    dec=zlib.decompressobj(31);raw=dec.decompress(blob,MAX_RAW+1)
    if len(raw)>MAX_RAW or not dec.eof or dec.unused_data or dec.unconsumed_tail: raise ValueError('invalid single gzip member or size limit')
    return blob,raw

def audit(html,names,parser):
    rows=[]
    for name,(a,b) in locate(html,names,parser).items():
        encoded=html[a:b];row={'name':name,'encoded_bytes':len(encoded),'encoded_sha256':sha(encoded)}
        try:
            blob,raw=decode_gzip(encoded);row.update(status='EXACT_GZIP_DECODED',gzip_sha256=sha(blob),decoded_sha256=sha(raw),decoded_bytes=len(raw))
        except (ValueError,zlib.error) as e: row.update(status='REJECTED',reason=str(e)[:180])
        rows.append(row)
    return {'html_sha256':sha(html),'html_bytes':len(html),'resources':rows}

def optimize(html,approvals,parser):
    """Approvals map name -> exact encoded SHA256; caller independently reviews consumer."""
    from codec_select import select
    spans=locate(html,list(approvals),parser); edits=[]
    for name,(a,b) in spans.items():
        old=html[a:b]
        if sha(old)!=approvals[name]: raise ValueError('source approval mismatch')
        blob,raw=decode_gzip(old); best,_=select(blob,use_zopfli=True);new=base64.b64encode(best)
        if len(new)>len(old) or decode_gzip(new)[1]!=raw: raise ValueError('candidate parity failure')
        edits.append((a,b,new,old))
    out=html
    for a,b,new,old in sorted(edits,reverse=True): out=out[:a]+new+out[b:]
    if len(out)>len(html): raise ValueError('HTML budget exceeded')
    # Reparse and verify the only changes are approved literal contents.
    after=locate(out,list(approvals),parser)
    for name,(a,b) in spans.items():
        c,d=after[name]
        if decode_gzip(html[a:b])[1]!=decode_gzip(out[c:d])[1]: raise ValueError('post-edit decode parity failure')
    def outside(data,positions):
        chunks=[];last=0
        for a,b in sorted(positions.values()): chunks.append(data[last:a]);last=b
        chunks.append(data[last:]);return chunks
    if outside(html,spans)!=outside(out,after): raise ValueError('unapproved HTML change')
    return out
