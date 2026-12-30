import json, pathlib
p=pathlib.Path('.'); d=json.load(open('samples.json')); knots=d['knots']
def fmt(x):return f'{float(x):.10f}'
s='''// Source-derived scalar profile primitive: anomalyco/bloodshot sweep3d.blood (MIT), pinned 7c64a94110ee9d2d0caf14271bce71fd6f809d46.
// Algebraically matches oval_at; radius clamping is the original 1e-6 guard.
pub fn meta_sweep.oval(a:f32,b:f32,c:f32,d:f32,t:f32) -> f32 {
    let u=1.0-t
    let f=t*t*(3.0-2.0*t)
    let x=0.5*t*u*u
    let y= -0.5*t*t*u
    b+(c-b)*f+x*(c-a)+y*(d-b)
}
pub fn meta_sweep.radius(a:f32,b:f32,c:f32,d:f32,t:f32) -> f32 {
    let z=meta_sweep.oval(a,b,c,d,t)
    if z<0.000001 {0.000001} else {z}
}
pub fn meta_sweep.main() -> u8 {0}
test "source-derived oval profile parity, 205 stations x 5 scalars" {
'''
for r in d['samples']:
 j=r['j']; arr=[knots[max(0,j-1)],knots[j],knots[j+1],knots[min(len(knots)-1,j+2)]]
 fields=[('oval',[k['center'][i] for k in arr],r['center'][i]) for i in range(3)]+[('radius',[k[kind] for k in arr],r[kind]) for kind in ('width','depth')]
 for fn,val,expected in fields:
  args=','.join(map(fmt,val+[r['t']]))
  s+=f'    assert meta_sweep.{fn}({args}) - ({fmt(expected)}) < 0.000001 && meta_sweep.{fn}({args}) - ({fmt(expected)}) > -0.000001\n'
s+='    assert meta_sweep.radius(-1.0,-1.0,-1.0,-1.0,0.5)==0.000001\n}\n'
p.joinpath('meta_sweep.blood').write_text(s)
p.joinpath('package.blood').write_text('Package {\n name: "meta_sweep"\n entry: "meta_sweep.main"\n}\n')
