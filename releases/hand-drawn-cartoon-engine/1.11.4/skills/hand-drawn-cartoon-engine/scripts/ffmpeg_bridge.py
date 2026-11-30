#!/usr/bin/env python3
"""Offline, fail-closed lossless PNG optimization for the shared full-cel contract."""
import argparse, hashlib, json, re, shutil, struct, subprocess, tempfile
from pathlib import Path
from PIL import Image


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def png_signature(path):
    # Preserve render-sensitive PNG metadata, not just decoded RGB values.
    # Reject animations, unknown chunks, and unsupported formats conservatively.
    allowed = {b'IHDR', b'IDAT', b'IEND', b'iCCP', b'sRGB', b'gAMA', b'cHRM', b'sBIT',
               b'pHYs', b'bKGD', b'eXIf', b'tEXt', b'zTXt', b'iTXt', b'tIME', b'cICP', b'mDCV', b'cLLI'}
    rendering = allowed - {b'IDAT', b'IEND', b'tEXt', b'zTXt', b'iTXt', b'tIME'}
    data = path.read_bytes()
    if data[:8] != b'\x89PNG\r\n\x1a\n': raise ValueError('Not PNG')
    i=8; sig=[]; done=False
    while i+12 <= len(data):
        n=struct.unpack_from('>I',data,i)[0]; typ=data[i+4:i+8]; end=i+12+n
        if end > len(data): raise ValueError('Truncated PNG')
        if typ not in allowed: return None
        if typ in rendering: sig.append((typ,data[i+8:i+8+n]))
        i=end
        if typ==b'IEND': done=True; break
    if not done or i!=len(data): raise ValueError('Invalid PNG end')
    # Order of chunks not relevant for these supported metadata fields.
    return sorted(sig)


def chunks(path):
    data=path.read_bytes(); i=8; result=[]
    while i<len(data):
        n=struct.unpack_from('>I',data,i)[0]; end=i+12+n
        if end>len(data): raise ValueError('Truncated chunk')
        result.append((data[i+4:i+8],data[i:end])); i=end
    return result


def preserve_metadata(src, encoded):
    # Retain original chunks verbatim except the compressed pixel stream.
    a,b=chunks(src),chunks(encoded)
    if a[0]!=b[0] or a[0][0]!=b'IHDR': return False
    idat=b''.join(raw for kind,raw in b if kind==b'IDAT')
    if not idat: return False
    out=[b'\x89PNG\r\n\x1a\n']; inserted=False
    for kind,raw in a:
        if kind==b'IDAT':
            if not inserted: out.append(idat); inserted=True
        else: out.append(raw)
    if not inserted: return False
    encoded.write_bytes(b''.join(out)); return True


def rgba(path, size):
    with Image.open(path) as im:
        if im.format!='PNG' or im.mode!='RGBA' or im.size!=size or getattr(im,'n_frames',1)!=1:
            raise ValueError('Expected single original RGBA PNG at common canvas size')
        im.verify()
    with Image.open(path) as im:
        im.load()
        if im.getchannel('A').getextrema()[1]==0: raise ValueError('Empty pose')
        return im.tobytes()


def run_ffmpeg(exe, args):
    return subprocess.run([exe,'-nostdin','-hide_banner','-loglevel','error',*args],
                          check=True,stdout=subprocess.PIPE,stderr=subprocess.PIPE,timeout=120).stdout


def optimize(source, destination, ffmpeg='ffmpeg'):
    exe=shutil.which(ffmpeg)
    if not exe: raise RuntimeError('BLOCKED_RUNTIME: FFmpeg executable missing')
    source=Path(source).resolve(); dest=Path(destination).resolve()
    if not source.is_dir() or dest.exists() or source==dest or source in dest.parents:
        raise ValueError('Source clip directory and separate new output directory required')
    manifest_path=source/'clip.json'
    if manifest_path.is_symlink(): raise ValueError('Manifest symlink forbidden')
    original=manifest_path.read_bytes(); meta=json.loads(original)
    if meta.get('schema')!=1 or meta.get('approved') is not True or not meta.get('actorId') or not meta.get('clipId'):
        raise ValueError('Approved shared cel manifest required')
    size=(meta['width'],meta['height']); frames=meta['frames']
    if not all(type(n) is int and 0<n<=8192 for n in size) or not isinstance(frames,list) or not frames:
        raise ValueError('Invalid clip dimensions or frames')
    names=set(); before=len(original); saved=0; changed=0
    dest.parent.mkdir(parents=True,exist_ok=True)
    with tempfile.TemporaryDirectory(dir=dest.parent) as td:
        root=Path(td); out=root/'clip';out.mkdir(); candidate=root/'candidate.png'
        for f in frames:
            name=f['file']
            if not isinstance(name,str) or not re.fullmatch(r'cel\.\d+\.png',name) or name in names:
                raise ValueError('Unsafe or duplicate frame filename')
            names.add(name); src=source/name; dst=out/name
            if src.is_symlink() or not src.is_file() or digest(src)!=f['sha256']:
                raise ValueError('Source PNG missing or hash mismatch: '+name)
            pixels=rgba(src,size); sig=png_signature(src); before+=src.stat().st_size
            shutil.copyfile(src,dst)
            if sig is None: continue
            candidate.unlink(missing_ok=True)
            # Native encoder; no resizing, interpolation, palette reduction or frame dropping.
            run_ffmpeg(exe,['-i',str(src),'-frames:v','1','-c:v','png','-pix_fmt','rgba',
                           '-compression_level','9','-pred','mixed','-threads','1','-update','1',str(candidate)])
            if not preserve_metadata(src,candidate): continue
            if candidate.stat().st_size>=src.stat().st_size: continue
            if png_signature(candidate)!=sig or rgba(candidate,size)!=pixels: continue
            # Independent native decoder must agree with source and Pillow on all RGBA bytes.
            args=lambda p:['-i',str(p),'-frames:v','1','-f','rawvideo','-pix_fmt','rgba','-threads','1','pipe:1']
            if run_ffmpeg(exe,args(src))!=pixels or run_ffmpeg(exe,args(candidate))!=pixels: continue
            saved+=src.stat().st_size-candidate.stat().st_size;changed+=1
            shutil.copyfile(candidate,dst);f['sha256']=digest(dst)
        updated=json.dumps(meta,ensure_ascii=False,separators=(',',':')).encode('utf-8') if changed else original
        # Never ship a larger runtime clip, even accounting for the manifest.
        if len(updated)+before-len(original)-saved>before:
            for name in names: shutil.copyfile(source/name,out/name)
            updated=original;changed=0;saved=0
        (out/'clip.json').write_bytes(updated)
        for f in json.loads(updated)['frames']:
            if digest(out/f['file'])!=f['sha256']: raise RuntimeError('Output hash mismatch')
        # Source remains immutable; source manifest preserves original PNG hashes.
        if manifest_path.read_bytes()!=original or any(digest(source/f['file'])!=f['sha256'] for f in json.loads(original)['frames']):
            raise RuntimeError('Source changed during processing')
        if dest.exists(): raise FileExistsError(dest)
        after=sum(p.stat().st_size for p in out.iterdir())
        if after>before: raise RuntimeError('Size regression')
        out.rename(dest)
    return {'frames':len(frames),'optimized':changed,'bytes_before':before,'bytes_after':after,
            'png_bytes_saved':saved,'source_manifest_sha256':hashlib.sha256(original).hexdigest()}


if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('source');p.add_argument('output');p.add_argument('--ffmpeg',default='ffmpeg')
    a=p.parse_args();print(json.dumps(optimize(a.source,a.output,a.ffmpeg),ensure_ascii=False))
