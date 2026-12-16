"""Build v1.5 native preview with pinned Arch Generator profiles and TopoTopo half-edge gate.
Usage: python build-oss-profiles.py <carved-worlds-recursive-v140.html> <output.html>
Only generated numeric data from the separate GPL profile tool goes into the game.
"""
from pathlib import Path
import importlib.util
import json
import sys

root=Path(__file__).resolve().parent
def load_profiles():
    source=root/'vendor/arch-generator/styles.py'
    spec=importlib.util.spec_from_file_location('upstream_arch_styles',source)
    module=importlib.util.module_from_spec(spec);spec.loader.exec_module(module)
    a=(2,1,0,256)
    curves=[('roman',module.build_roman_arch(*a)),('gothic',module.build_gothic_arch(*a)),('bengali',module.build_bengali_arch(*a)),('rajasthani',module.build_rajasthani_arch(*a)),('bishnupuri',module.build_bishnupuri_arch(*a)),('mughal',module.build_mughal_arch(*a,5,.19,1.2,.08)),('ogee',module.build_ogee_arch(*a,.45)),('tudor',module.build_tudor_arch(*a,.25)),('trefoil',module.build_trefoil_arch(*a,.45)),('lancet',module.build_lancet_arch(*a,1.8)),('flat',module.build_flat_arch(*a,.28)),('segmental',module.build_segmental_arch(2,.48,0,256))]
    def sample(points):
        if not all(points[i][0]<points[i+1][0] for i in range(len(points)-1)):raise ValueError('non-monotone profile')
        result=[];j=0
        for i in range(129):
            x=-1+2*i/128
            while j<len(points)-2 and points[j+1][0]<x:j+=1
            a,b=points[j],points[j+1];t=max(0,min(1,(x-a[0])/(b[0]-a[0])))
            result.append(round(max(0,a[1]+t*(b[1]-a[1])),5))
        return result
    data={name:sample(points) for name,points in curves}
    if len(set(map(tuple,data.values())))!=12:raise ValueError('duplicate profiles')
    return data

def build(source,output):
    s=Path(source).read_text(encoding='utf8')
    marker='new Worker(URL.createObjectURL(new Blob(['
    a=s.index(marker)+len(marker);w,e=json.JSONDecoder().raw_decode(s[a:])
    def replace(text,old,new):
        if text.count(old)!=1:raise ValueError('missing or ambiguous patch: '+old)
        return text.replace(old,new,1)
    data=load_profiles()
    profile_code='const AG_PROFILES='+json.dumps(list(data.values()),separators=(',',':'))+';\nconst AG_NAMES='+json.dumps(list(data))+';\n'+"""function profileArch(x,y,z,r,h,d,profile,bottom=-.35){const u=Math.max(0,Math.min(128,(x/r+1)*64)),i=Math.min(127,Math.floor(u)),t=u-i,tab=AG_PROFILES[profile%AG_PROFILES.length],height=r*(tab[i]+(tab[i+1]-tab[i])*t);return Math.max(Math.abs(x)-r,y-h-height,Math.abs(z)-d,-y+bottom)}
"""
    w=replace(w,'const B=(x,y,z,',profile_code+'\nconst B=(x,y,z,')
    w=replace(w,'nodes,rough,phase}=p;return (x,y,z)=>','nodes,rough,phase}=p;const A=(x,y,z,r,h,d,style)=>profileArch(x,y,z,r,h,d,(p.seed%12+style)%12);return (x,y,z)=>')
    start=w.index('function archR(');end=w.index('function nodeR(',start)
    w=w[:start]+'function archR(x,y,z,r,h,d,style){return profileArch(x,y,z,r,h,d,style,-.04)}\n'+w[end:]
    w=replace(w,'style:(style+Math.floor(R()*3))%3','style:(seed%12+style+Math.floor(R()*3))%12')
    w=replace(w,'let mesh=generateArchitecture(plan,res,recursiveField);return {...mesh,','let mesh=generateArchitecture(plan,res,recursiveField);mesh.topology=topoGate(mesh);mesh.plan.archProfile=AG_NAMES[mesh.plan.seed%12];return {...mesh,')
    gate=(root/'topotopo-gate.js').read_text(encoding='utf8')
    w=replace(w,'self.onmessage=e=>',gate+'\nself.onmessage=e=>')
    notice='TopoTopo half-edge constructor adapted from commit dbbd5764af885ec580c57feaa395aa50cf46ba82. Copyright (c) 2026 MB Faxcorp. Apache License 2.0; TypeScript types and unused methods removed.\n'+(root/'vendor/topotopo/LICENSE').read_text(encoding='utf8')
    w='/*\n'+notice.replace('*/','* /')+'\n*/\n'+w
    s=s[:a]+json.dumps(w,ensure_ascii=True)+s[a+e:]
    s=replace(s,'<title>Carved Worlds · Recursive Stone</title>','<title>Carved Worlds · Arch Profiles</title>')
    Path(output).write_text(s,encoding='utf8')
    print(Path(output).stat().st_size)
if __name__=='__main__':
    if len(sys.argv)!=3:raise SystemExit(__doc__)
    build(*sys.argv[1:])
