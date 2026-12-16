"""Offline BCGA bay layouts. GPL upstream stays in the build tool; game consumes numerical results.
python build-bcga.py <carved-worlds-oss-v150.html> <output.html>
"""
import ast,json,random,sys
from pathlib import Path
root=Path(__file__).resolve().parent
def load_split():
    # Pinned upstream operator. Select only its standalone, Blender-independent declarations.
    p=root/'vendor/bcga/op_split.py'
    tree=ast.parse(p.read_text(encoding='utf8'))
    names={'SplitDef','RawValue','calculateSplit','assignCut'}
    tree.body=[n for n in tree.body if isinstance(n,(ast.FunctionDef,ast.ClassDef)) and n.name in names]
    if {n.name for n in tree.body}!=names:raise ValueError('unexpected BCGA source')
    ns={};exec(compile(tree,str(p),'exec'),ns)
    return ns['calculateSplit']
calculateSplit=load_split()
class Floating:
    flt=True
    def __init__(self,value):self.value=value
def tables():
    result={}
    for n in (2,3,4):
        rows=[]
        for seed in range(64):
            rng=random.Random(1000*n+seed)
            parts=[rng.uniform(.25,.40)]
            for j in range(n):
                parts.extend([Floating(rng.uniform(.82,1.20)),rng.uniform(.29,.48) if j<n-1 else rng.uniform(.25,.40)])
            cuts=calculateSplit(parts,6.2)
            assert len(cuts)==2*n+1 and abs(cuts[-1][0]-1)<1e-9
            prev=0; openings=[]
            for end,_,part in cuts:
                if isinstance(part,Floating):
                    openings.append([round((prev+end)*3.1-3.1,5),round((end-prev)*3.1,5)])
                prev=end
            assert len(openings)==n and all(w>.35 for _,w in openings)
            rows.append(openings)
        assert len(set(map(str,rows)))==64
        result[n]=rows
    return result
def build(src,out):
    s=Path(src).read_text(encoding='utf8');marker='new Worker(URL.createObjectURL(new Blob([';a=s.index(marker)+len(marker);w,e=json.JSONDecoder().raw_decode(s[a:])
    def patch(old,new):
        nonlocal w
        assert w.count(old)==1,old
        w=w.replace(old,new,1)
    data=tables()
    patch('function architecturePlan(family,seed)', 'const BCGA_BAYS='+json.dumps(data,separators=(',',':'))+';\nfunction applyBCGABays(plan){if(plan.family!=="viaduct")return plan;const n=plan.n,row=BCGA_BAYS[n][(plan.seed>>>0)%64];let j=0;for(const o of plan.nodes)if(o.role==="span"){o.x=row[j][0];o.w=row[j][1];j++}if(j!==n)throw Error("BCGA bay count");plan.bcga={template:(plan.seed>>>0)%64,bays:row};return plan}\nfunction architecturePlan(family,seed)')
    patch('let plan=architecturePlan(family,seed),base=infiniteField(plan)','let plan=applyBCGABays(architecturePlan(family,seed)),base=infiniteField(plan)')
    s=s[:a]+json.dumps(w,ensure_ascii=True)+s[a+e:]
    s=s.replace('<title>Carved Worlds · Arch Profiles</title>','<title>Carved Worlds · BCGA Bays</title>')
    Path(out).write_text(s,encoding='utf8')
    print('BCGA layouts',sum(map(len,data.values())), 'HTML bytes',Path(out).stat().st_size)
if __name__=='__main__':build(*sys.argv[1:])
