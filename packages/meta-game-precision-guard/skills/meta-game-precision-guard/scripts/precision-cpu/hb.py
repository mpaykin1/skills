import ctypes as C
from ctypes.util import find_library
from pathlib import Path
from tempfile import TemporaryDirectory
from fontTools.ttLib import TTFont

class Info(C.Structure):
    _fields_=[(x,C.c_uint32) for x in ('codepoint','mask','cluster','var1','var2')]
class Pos(C.Structure):
    _fields_=[(x,C.c_int32) for x in ('x_advance','y_advance','x_offset','y_offset','var')]

def shape(font,text,direction=None,language=None):
    hb=C.CDLL(find_library('harfbuzz'))
    def bind(name,args,ret):
        f=getattr(hb,name); f.argtypes=args; f.restype=ret; return f
    P=C.c_void_p; U=C.c_uint; I=C.c_int; S=C.c_char_p
    blob=bind('hb_blob_create_from_file_or_fail',[S],P)(str(Path(font).resolve()).encode())
    if not blob: raise ValueError('Font blob failed')
    face=ft=buf=None
    try:
        face=bind('hb_face_create',[P,U],P)(blob,0)
        ft=bind('hb_font_create',[P],P)(face)
        bind('hb_ot_font_set_funcs',[P],None)(ft)
        buf=bind('hb_buffer_create',[],P)()
        data=text.encode('utf-8'); bind('hb_buffer_add_utf8',[P,S,I,U,I],None)(buf,data,len(data),0,len(data))
        if direction:
            d=bind('hb_direction_from_string',[S,I],I)(direction.encode(),-1)
            if not d: raise ValueError('Invalid direction')
            bind('hb_buffer_set_direction',[P,I],None)(buf,d)
        if language:
            lang=bind('hb_language_from_string',[S,I],P)(language.encode(),-1)
            bind('hb_buffer_set_language',[P,P],None)(buf,lang)
        bind('hb_buffer_guess_segment_properties',[P],None)(buf)
        bind('hb_shape',[P,P,P,U],None)(ft,buf,None,0)
        n=U(); infos=bind('hb_buffer_get_glyph_infos',[P,C.POINTER(U)],C.POINTER(Info))(buf,C.byref(n))
        m=U(); pos=bind('hb_buffer_get_glyph_positions',[P,C.POINTER(U)],C.POINTER(Pos))(buf,C.byref(m))
        if n.value!=m.value: raise ValueError('Shape count mismatch')
        return [(infos[i].codepoint,infos[i].cluster,pos[i].x_advance,pos[i].y_advance,pos[i].x_offset,pos[i].y_offset) for i in range(n.value)]
    finally:
        for name,ptr in [('hb_buffer_destroy',buf),('hb_font_destroy',ft),('hb_face_destroy',face),('hb_blob_destroy',blob)]:
            if ptr: bind(name,[P],None)(ptr)

def compare(source,candidate,samples):
    with TemporaryDirectory() as tmp:
        paths=[]
        for i,f in enumerate((source,candidate)):
            with TTFont(f) as font:
                if 'fvar' in font: raise ValueError('Variable axes need calibrated shaping adapter')
                font.flavor=None; p=Path(tmp)/str(i); font.save(p); paths.append(p)
        rows=[]
        for sample in samples:
            a,b=[shape(p,sample['text'],sample.get('direction'),sample.get('language')) for p in paths]
            rows.append({'id':sample['id'],'equal':a==b,'missing_glyph':any(g[0]==0 for g in a+b)})
        return {'status':'SHAPING_PROXY_RUNTIME_UNVERIFIED','rows':rows,'ok_proxy':bool(rows and all(r['equal'] and not r['missing_glyph'] for r in rows))}
