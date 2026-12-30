import fs from 'node:fs';import {sweep} from './sweep.mjs';const {knots}=JSON.parse(fs.readFileSync('samples.json','utf8')),g=sweep(knots,[1,.06,0],16,12);
const f=x=>Math.fround(x).toFixed(10)+'f32',u=x=>x+'u32',arr=(x,fn)=>'['+x.flat().map(fn).join(',')+']';
let s=`namespace bloodshot
test "all 978 original-sweep vertex attributes + 5856 indices match JS port" {
    let path = [${knots.map(k=>`section3d(v3(${k.center.map(f).join(',')}),${f(k.width)},${f(k.depth)})`).join(',')}]
    let m=Mesh3D {}
    m.sweep(path,v3(1.0,0.06,0.0),16,12)
    let pos=${arr(g.positions,f)}
    let nrm=${arr(g.normals,f)}
    let uv=${arr(g.uvs,f)}
    let ix=${arr(g.indices,u)}
    assert m.positions.len()==978
    assert m.indices.len()==5856
    for i in 0..978 {
        let p=m.positions[i]
        let n=m.normals[i]
        let t=m.uvs[i]
        assert std.f32.abs(p.x-pos[i*3])<0.00003
        assert std.f32.abs(p.y-pos[i*3+1])<0.00003
        assert std.f32.abs(p.z-pos[i*3+2])<0.00003
        assert std.f32.abs(n.x-nrm[i*3])<0.00012
        assert std.f32.abs(n.y-nrm[i*3+1])<0.00012
        assert std.f32.abs(n.z-nrm[i*3+2])<0.00012
        assert std.f32.abs(t.u-uv[i*2])<0.000001
        assert std.f32.abs(t.v-uv[i*2+1])<0.000001
    }
    for i in 0..5856 { assert m.indices[i]==ix[i] }
}
`;
fs.mkdirSync('compile-full',{recursive:true});fs.writeFileSync('compile-full/parity.blood',s);console.log('generated full-packet native parity',s.length);
