"""Extend an authorized standalone data-payload scene bundle with original JS.
Exact source decoding and re-encoding. No inline evaluation; browser tests required.
Supports previous exact suffix, line and token dictionary formats.
"""
import argparse,collections,hashlib,json,os,re
from pathlib import Path
from token_pack import pack_tokens,restore_tokens
def sha(x): return hashlib.sha256(x).hexdigest()
def extend(raw,expected,mods):
    assert sha(raw)==expected,'wrong protected base'
    base=raw.decode();m=re.search(r'(<script type="application/json" id="payload">)(.*?)(</script>)',base,re.S)
    assert m,'missing data payload'
    d=json.loads(m[2])
    if 'tokenDictionary' in d:
        tokens=d.pop('tokenDictionary')
        d['vendor'],d['commonCode']=restore_tokens([d['vendor'],d['commonCode']],tokens)
        d['codeBlocks']=restore_tokens(d['codeBlocks'],tokens)
        for sc in d['scenes']:sc['code']=[restore_tokens([x],tokens)[0] if isinstance(x,str) else x for x in sc['code']]
    old_blocks=d.pop('codeBlocks',[])
    tail=d.pop('commonCode','')
    old=[(''.join(old_blocks[x] if isinstance(x,int) else x for x in s['code']) if isinstance(s['code'],list) else s['code'])+tail for s in d['scenes']]
    module='\n'.join(mods)
    codes=[x+'\n'+module for x in old]
    suffix=os.path.commonprefix([x[::-1] for x in codes])[::-1]
    suffix=suffix[suffix.index('\n'):] if '\n' in suffix else suffix
    assert suffix,'missing common suffix'
    parts=[x[:-len(suffix)].splitlines(keepends=True) for x in codes]
    counts=collections.Counter(x for rows in parts for x in rows if len(x.encode())>=16)
    blocks=[x for x,n in counts.items() if n>=2];index={x:i for i,x in enumerate(blocks)}
    for sc,rows in zip(d['scenes'],parts):
        a=[];literal=[]
        for x in rows:
            if x in index:
                if literal:a.append(''.join(literal));literal=[]
                a.append(index[x])
            else:literal.append(x)
        if literal:a.append(''.join(literal))
        sc['code']=a
    d['commonCode']=suffix;d['codeBlocks']=blocks
    assert [''.join(blocks[x] if isinstance(x,int) else x for x in sc['code'])+suffix for sc in d['scenes']]==codes
    vendor_sha=sha(d['vendor'].encode())
    strings=[d['vendor'],d['commonCode'],*blocks]+[x for sc in d['scenes'] for x in sc['code'] if isinstance(x,str)]
    packed,dictionary=pack_tokens(strings)
    it=iter(packed);d['vendor']=next(it);d['commonCode']=next(it);d['codeBlocks']=[next(it) for _ in blocks]
    for sc in d['scenes']:sc['code']=[next(it) if isinstance(x,str) else x for x in sc['code']]
    assert next(it,None) is None
    d['tokenDictionary']=dictionary
    assert sha(restore_tokens([d['vendor']],dictionary)[0].encode())==vendor_sha
    decoded_blocks=restore_tokens(d['codeBlocks'],dictionary)
    restored=[''.join(decoded_blocks[x] if isinstance(x,int) else restore_tokens([x],dictionary)[0] for x in sc['code'])+restore_tokens([d['commonCode']],dictionary)[0] for sc in d['scenes']]
    assert restored==codes
    body=json.dumps(d,separators=(',',':'),ensure_ascii=False).replace('<','\\u003c')
    out=base[:m.start(2)]+body+base[m.end(2):]
    anchor='for(const sc of data.scenes){sc.code=sc.code.map(x=>typeof x==="number"?data.codeBlocks[x]:x).join("");sc.code+=data.commonCode;}delete data.commonCode;delete data.codeBlocks;'
    restore=r'const dToken=x=>x.replace(/[\uE000-\uE1FF]/g,k=>data.tokenDictionary[k.charCodeAt(0)-0xE000]);data.vendor=dToken(data.vendor);data.commonCode=dToken(data.commonCode);data.codeBlocks=data.codeBlocks.map(dToken);for(const sc of data.scenes)sc.code=sc.code.map(x=>typeof x==="string"?dToken(x):x);delete data.tokenDictionary;'
    assert out.count(anchor)==1
    if restore not in out:out=out.replace(anchor,restore+anchor)
    assert out.count(restore)==1
    report={'artifactSha256':sha(out.encode()),'before':len(raw),'after':len(out.encode()),'dictionaryLines':len(blocks),'commonBytes':len(suffix.encode()),'tokenDictionarySize':len(dictionary),'vendorSha256':vendor_sha,'sceneSha256':[sha(x.encode()) for x in codes],'decodedExact':True}
    return out,report

if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('--base',type=Path,required=True);p.add_argument('--base-sha',required=True);p.add_argument('--module',type=Path,action='append',required=True);p.add_argument('--out',type=Path,required=True);a=p.parse_args()
    out,proof=extend(a.base.read_bytes(),a.base_sha,[x.read_text() for x in a.module]);a.out.write_text(out);a.out.with_suffix('.proof.json').write_text(json.dumps(proof,indent=2));print(proof)
