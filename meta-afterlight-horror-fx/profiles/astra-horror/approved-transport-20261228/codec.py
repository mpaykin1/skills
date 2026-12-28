"""Exact Base91 packing for raw HTML script JSON; no escape alphabet."""
import pathlib,json,base64,hashlib,zlib
ALPHABET=''.join(chr(i) for i in range(33,127) if chr(i) not in '"\\<')
assert len(ALPHABET)==91 and all(c not in ALPHABET for c in '"\\<')
def encode(d):
    b=n=0;out=[]
    for v in d:
        b|=v<<n;n+=8
        if n>13:
            v=b&8191
            if v>88:b>>=13;n-=13
            else:v=b&16383;b>>=14;n-=14
            out.extend((ALPHABET[v%91],ALPHABET[v//91]))
    if n:
        out.append(ALPHABET[b%91])
        if n>7 or b>90:out.append(ALPHABET[b//91])
    return ''.join(out)
def decode(s):
    vals={x:i for i,x in enumerate(ALPHABET)};b=n=0;out=bytearray();v=-1
    for c in s:
        if c not in vals:raise ValueError('invalid alphabet')
        x=vals[c]
        if v<0:v=x
        else:
            v+=x*91;b|=v<<n;n+=(13 if v&8191>88 else 14)
            while n>=8:out.append(b&255);b>>=8;n-=8
            v=-1
    if v>=0:out.append((b|v<<n)&255)
    return bytes(out)
