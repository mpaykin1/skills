const fs=require('fs'),path=require('path'),draco=require('draco3d');
const dir=process.argv[2]||__dirname;
(async()=>{
const [E,D]=await Promise.all([draco.createEncoderModule({}),draco.createDecoderModule({})]);
const src=JSON.parse(fs.readFileSync(path.join(dir,'rose-window.csg.json'),'utf8'));
const pb=Buffer.from(src.positions,'base64'),nb=Buffer.from(src.normals,'base64');
const p=new Float32Array(pb.buffer,pb.byteOffset,pb.length/4),n=new Float32Array(nb.buffer,nb.byteOffset,nb.length/4);
const count=p.length/3,idx=Uint32Array.from({length:count},(_,i)=>i);
const b=new E.MeshBuilder(),mesh=new E.Mesh(),e=new E.Encoder(),out=new E.DracoInt8Array();
b.AddFacesToMesh(mesh,count/3,idx);b.AddFloatAttributeToMesh(mesh,E.POSITION,count,3,p);b.AddFloatAttributeToMesh(mesh,E.NORMAL,count,3,n);
e.SetSpeedOptions(5,5);e.SetEncodingMethod(E.MESH_SEQUENTIAL_ENCODING);
const len=e.EncodeMeshToDracoBuffer(mesh,out);if(len<=0)throw Error('Draco encode failed');
let data=Buffer.alloc(len);for(let i=0;i<len;i++)data[i]=out.GetValue(i)&255;
if(process.argv[3])data=Buffer.from(fs.readFileSync(process.argv[3],'utf8').trim(),'base64');
for(const o of [out,e,mesh,b])E.destroy(o);
const dec=new D.Decoder(),buffer=new D.DecoderBuffer(),m=new D.Mesh();
buffer.Init(new Int8Array(data.buffer,data.byteOffset,data.length),data.length);
const status=dec.DecodeBufferToMesh(buffer,m);if(!status.ok())throw Error(status.error_msg());
function attr(kind){const a=dec.GetAttribute(m,dec.GetAttributeId(m,kind)),v=new D.DracoFloat32Array();if(!dec.GetAttributeFloatForAllPoints(m,a,v))throw Error('attribute missing');const arr=Float32Array.from({length:v.size()},(_,i)=>v.GetValue(i));D.destroy(v);return arr;}
const dp=attr(D.POSITION),dn=attr(D.NORMAL),face=new D.DracoInt32Array();
const pp=new Float32Array(m.num_faces()*9),nn=new Float32Array(pp.length);
for(let i=0;i<m.num_faces();i++){dec.GetFaceFromMesh(m,i,face);for(let j=0;j<3;j++){const a=face.GetValue(j)*3,k=i*9+j*3;pp.set(dp.subarray(a,a+3),k);nn.set(dn.subarray(a,a+3),k);}}
for(const o of [face,m,buffer,dec])D.destroy(o);
const rb=Buffer.from(pp.buffer),rn=Buffer.from(nn.buffer);
function signature(a,b){const list=[];for(let i=0;i<a.length;i+=36){const k=j=>a.subarray(i+j*12,i+j*12+12).toString('hex')+b.subarray(i+j*12,i+j*12+12).toString('hex');let x=k(0),y=k(1),z=k(2);list.push([x+y+z,y+z+x,z+x+y].sort()[0]);}return list.sort();}
const old=signature(pb,nb),now=signature(rb,rn);if(old.length!==now.length||old.some((v,i)=>v!==now[i]))throw Error('Draco changed oriented triangles or normals');
const tmp=path.join(dir,'draco-import');fs.mkdirSync(tmp,{recursive:true});
fs.writeFileSync(path.join(tmp,'rose-window.csg.json'),JSON.stringify({...src,positions:rb.toString('base64'),normals:rn.toString('base64')}));
fs.writeFileSync(path.join(dir,'rose-window.drc.b64'),data.toString('base64')+'\n');
console.log(JSON.stringify({raw:pb.length+nb.length,draco:len,triangles:old.length,exact:true,importDir:tmp}));
})().catch(e=>{console.error(e);process.exitCode=1});
