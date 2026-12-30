"""Fail-closed grid validation. Explicit geometry and independent frame hashes.
Adapted conceptually from chongdashu/phaserjs-oakwoods MIT, not its art.
"""
from hashlib import sha256
from PIL import Image

def verify(image, *, cols, rows, frame_width, frame_height, margin=0, spacing=0,
           clips, expected=None, empty_slots=(), transparent_gutters=True):
    ints=(cols,rows,frame_width,frame_height,margin,spacing)
    if any(type(x) is not int for x in ints) or min(ints[:4])<1 or min(ints[4:])<0:
        raise ValueError("invalid grid")
    w,h=image.size
    if (w,h)!=(2*margin+cols*frame_width+(cols-1)*spacing,
               2*margin+rows*frame_height+(rows-1)*spacing):
        raise ValueError("image dimensions do not match grid")
    img=image.convert("RGBA")
    n=rows*cols
    empty=set(empty_slots)
    if any(type(i) is not int or not 0<=i<n for i in empty):
        raise ValueError("invalid empty slots")
    if not isinstance(clips,dict) or not clips: raise ValueError("missing clips")
    used=set()
    for name, ids in clips.items():
        if not isinstance(name,str) or not name or not isinstance(ids,(tuple,list)) or not ids:
            raise ValueError("invalid clip")
        if any(type(i) is not int or not 0<=i<n or i in empty for i in ids):
            raise ValueError("clip references invalid or empty frame")
        used.update(ids)
    if expected is not None and (set(expected)!=used or any(not isinstance(i,str) or len(i)!=64 for i in expected.values())):
        raise ValueError("incomplete expected frame hashes")
    def rect(i):
        x=margin+(i%cols)*(frame_width+spacing)
        y=margin+(i//cols)*(frame_height+spacing)
        return x,y,x+frame_width,y+frame_height
    if transparent_gutters:
        alpha=img.getchannel("A")
        for x0,y0,x1,y1 in ([(0,0,w,margin),(0,h-margin,w,h),(0,margin,margin,h-margin),(w-margin,margin,w,h-margin)]
                            +[(margin+(i+1)*frame_width+i*spacing,margin,margin+(i+1)*(frame_width+spacing),h-margin) for i in range(cols-1)]
                            +[(margin,margin+(i+1)*frame_height+i*spacing,w-margin,margin+(i+1)*(frame_height+spacing)) for i in range(rows-1)]):
            if x1>x0 and y1>y0 and alpha.crop((x0,y0,x1,y1)).getbbox(): raise ValueError("opaque gutter")
    results={}
    for i in sorted(used|empty):
        tile=img.crop(rect(i)); opaque=tile.getchannel("A").getbbox() is not None
        if opaque==(i in empty): raise ValueError("unexpected frame occupancy")
        if i in used:
            digest=sha256(tile.tobytes()).hexdigest()
            if expected is not None and expected[i]!=digest: raise ValueError("frame hash differs")
            results[i]=digest
    return results
