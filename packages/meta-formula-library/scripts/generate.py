"""Original parameterized recipes; OpenSCAD and CadQuery run offline."""
import argparse, json, math, random, subprocess, tempfile
from pathlib import Path
import cadquery as cq
import trimesh

FAMILIES = ('light-cycle','spacecraft','arch','turbine','vase','gear')

def scad_source(family, seed):
    r=random.Random(seed); w=r.uniform(0.85,1.25); h=r.uniform(0.8,1.2); n=r.randint(5,9)
    pre=f'$fn=48; w={w}; h={h}; n={n};\n'
    recipes={
      'light-cycle': '''module wheel(x){translate([x,0,0.85])rotate([90,0,0])difference(){cylinder(h=.58*w,r=.85,center=true);cylinder(h=1,r=.47,center=true);}} union(){wheel(-1.5);wheel(1.5);hull(){translate([-1.5,0,1.05])scale([.8,.43*w,.48])sphere(1);translate([1.45,0,1.05])scale([.7,.40*w,.42])sphere(1);}translate([-.35,0,1.45])scale([.85,.4*w,.40*h])sphere(1);for(s=[-1,1])translate([.7,s*.44*w,1.1])scale([.9,.08,.09])sphere(1);}''',
      'spacecraft': '''union(){scale([2.7,.65*w,.48*h])sphere(1);for(s=[-1,1]){hull(){translate([-.65,s*.4,0])scale([1.3,.15,.16])sphere(1);translate([-1.1,s*2*w,0])scale([.8,.12,.12])sphere(1);}translate([-1.2,s*1.65*w,0])rotate([0,90,0])difference(){cylinder(h=1.5,r=.32,center=true);translate([0,0,-.6])cylinder(h=.6,r=.23,center=true);}}translate([.65,0,.3])scale([.85,.42,.28])sphere(1);}''',
      'arch': '''union(){for(s=[-1,1]){translate([s*1.35*w,0,1.25*h])cube([.62,.82,2.5*h],center=true);for(z=[.18,.42,2.15*h,2.4*h])translate([s*1.35*w,0,z])cube([.85,1.0,.18],center=true);}translate([0,0,2.5*h])rotate([90,0,0])intersection(){difference(){scale([w,h,1])cylinder(r=1.66,h=.8,center=true);scale([w,h,1])cylinder(r=1.04,h=1,center=true);}translate([0,2,0])cube([5,4,2],center=true);}for(s=[-1,1])translate([s*1.35*w,0,.09])cube([1.0,1.1,.18],center=true);}''',
      'turbine': '''union(){difference(){cylinder(r=1.85*w,h=.35,center=true);cylinder(r=1.60*w,h=.8,center=true);}cylinder(r=.38,h=.55,center=true);for(i=[0:n-1])rotate([0,0,360*i/n])hull(){translate([.26,0,0])cube([.24,.20,.18],center=true);translate([1.12*w,.24,0])rotate([0,0,20])cube([.95*w,.32,.15],center=true);}}'''}
    return pre+recipes[family]

def generate(family,seed,output):
    output=Path(output); output.parent.mkdir(parents=True,exist_ok=True)
    r=random.Random(seed)
    with tempfile.TemporaryDirectory() as tmp:
        tmp=Path(tmp); stl=tmp/'model.stl'
        if family in FAMILIES[:4]:
            src=tmp/'model.scad';src.write_text(scad_source(family,seed));subprocess.run(['openscad','-o',str(stl),str(src)],check=True,timeout=90,capture_output=True)
            backend='OpenSCAD'
        elif family=='vase':
            a=r.uniform(.65,1.0); b=r.uniform(1.0,1.45)
            model=cq.Workplane('XZ').moveTo(0,0).lineTo(a,0).spline([(b,.7),(a*.72,1.65),(a*.95,2.5)],includeCurrent=True).lineTo(a*.95-.12,2.5).spline([(a*.72-.12,1.65),(b-.12,.7),(a-.12,.15)],includeCurrent=True).lineTo(0,.15).close().revolve(360,(0,0),(0,1))
            cq.exporters.export(model,str(stl));backend='CadQuery'
        elif family=='gear':
            n=r.randint(12,26); root=1.2; tip=1.48; points=[]
            for i in range(n):
                for offset,rad in [(0,root),(.18,tip),(.64,tip),(.82,root)]:
                    a=2*math.pi*(i+offset)/n;points.append((rad*math.cos(a),rad*math.sin(a)))
            model=cq.Workplane('XY').polyline(points).close().extrude(.35).faces('>Z').workplane().hole(.65)
            cq.exporters.export(model,str(stl));backend='CadQuery'
        else: raise ValueError(family)
        mesh=trimesh.load(str(stl),force='mesh');mesh.remove_unreferenced_vertices()
        if not mesh.is_watertight or mesh.volume<=0: raise ValueError('Invalid closed solid')
        mesh.apply_transform(trimesh.transformations.rotation_matrix(-math.pi/2,[1,0,0]))
        mesh.export(str(output),file_type='glb')
        return {'family':family,'seed':seed,'backend':backend,'triangles':len(mesh.faces),'watertight':bool(mesh.is_watertight)}

if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('family',choices=(*FAMILIES,'all'));p.add_argument('--seed',type=int,default=42);p.add_argument('--out',type=Path,default=Path('output'));a=p.parse_args()
    if not 0<=a.seed<2**32: p.error('seed must be uint32')
    for family in FAMILIES if a.family=='all' else [a.family]:
        print(json.dumps(generate(family,a.seed,a.out/f'{family}-{a.seed}.glb')))
