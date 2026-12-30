const fs=require('fs'),draco=require('./draco_decoder.cjs');
draco({}).then(d=>{
const b=fs.readFileSync('body.bin'),db=new d.DecoderBuffer(),dec=new d.Decoder(),mesh=new d.Mesh();
db.Init(new Int8Array(b),b.length);const status=dec.DecodeBufferToMesh(db,mesh);if(!status.ok())throw Error(status.error_msg());
console.log('verts',mesh.num_points(),'faces',mesh.num_faces(),mesh.num_attributes());
for(let [name,id,n] of [['pos',0,3],['uv',1,2]]){let a=dec.GetAttributeByUniqueId(mesh,id),r=new d.DracoFloat32Array();if(!dec.GetAttributeFloatForAllPoints(mesh,a,r))throw Error('attribute');let out=new Float32Array(mesh.num_points()*n);for(let i=0;i<out.length;i++)out[i]=r.GetValue(i);fs.writeFileSync(name+'.bin',Buffer.from(out.buffer));d.destroy(r)}
let f=new d.DracoInt32Array(),idx=new Uint32Array(mesh.num_faces()*3);for(let i=0;i<mesh.num_faces();i++){dec.GetFaceFromMesh(mesh,i,f);for(let k=0;k<3;k++)idx[i*3+k]=f.GetValue(k)}fs.writeFileSync('idx.bin',Buffer.from(idx.buffer));d.destroy(f);d.destroy(mesh);d.destroy(dec);d.destroy(db)
});
