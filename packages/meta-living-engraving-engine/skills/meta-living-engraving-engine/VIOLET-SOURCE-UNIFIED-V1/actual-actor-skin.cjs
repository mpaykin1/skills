const fs=require('fs'),zlib=require('zlib'),crypto=require('crypto'),assert=require('node:assert/strict');
const root=require('node:path').resolve(process.argv[2]),html=fs.readFileSync(root+'/Violet5-Atlas-Slim.html','utf8'),source=fs.readFileSync(root+'/Violet5-Atlas-Slim.script2.js','utf8');
const T=require(root+'/Violet5-Atlas-Slim.script0.js'), Dr=require(root+'/Violet5-Atlas-Slim.script1.js');
const a=Array.from({length:94},(_,i)=>String.fromCharCode(33+i)).filter(c=>!['"','\\','<'].includes(c)).join('');
function gun(s){let v=-1,b=0,n=0,o=[];for(let c of s){let x=a.indexOf(c);if(x<0)throw Error('b91');if(v<0)v=x;else{v+=x*91;b|=v<<n;n+=(v&8191)>88?13:14;do{o.push(b&255);b>>=8;n-=8}while(n>7);v=-1;}}if(v>=0)o.push((b|v<<n)&255);return zlib.gunzipSync(Buffer.from(o))}
const begin=html.indexOf('const X_BAG='),end=html.indexOf('globalScript(',begin),X=new Function('gun','TextDecoder',html.slice(begin,end)+'return X_BAG;')(gun,TextDecoder);
const CFG=X.CFG,scene=new T.Scene(),W_GROUND=X.W_GROUND,W_BOUNDS=X.W_BOUNDS;
function slic(a,b){let i=source.indexOf(a),j=source.indexOf(b,i+1);assert(i>=0&&j>i,[a,b]);return source.slice(i,j)}
const makeActor=new Function('W_RAW_SKIN',slic('function W15MakeTitanSkin(','function W15RawArray(')+'return W15MakeTitanSkin;')(false);
const parentLayout=new Function('T','scene',slic('function parentLayout(','let seeds=')+'return parentLayout;')(T,scene);
const {WContactY,WBindBounds,WSetSourcePose}=new Function('T','W_GROUND','W_BOUNDS',slic('function WContactY(','function WUpdateActors(')+'return {WContactY,WBindBounds,WSetSourcePose};')(T,W_GROUND,W_BOUNDS);
const terrainCode=slic('const TC=Object.assign(','const barkMaskBytes='),heightCode=slic('function XHeight(','function decodeAnalytic(');
const {surface,grid}=new Function('gun','TextDecoder','CFG',heightCode+terrainCode+'return {surface:terrainSurface,grid:tg};')(gun,TextDecoder,CFG);
const layout=CFG.layout.records;
function asBox(a){let [l,h]=a.bounds;return new T.Box3(new T.Vector3(l[0],l[2],-h[1]),new T.Vector3(h[0],h[2],-l[1]));}
function maxAbs(a,b){let m=0;for(let i=0;i<a.length;i++)m=Math.max(m,Math.abs(a[i]-b[i]));return m;}
(async()=>{
 const mod=await Dr(),decoder=new mod.Decoder(),report={sourceSHA:crypto.createHash('sha256').update(html).digest('hex'),scope:'actual source Draco skin/3 clips and original ground curve in CPU Three r160; static layout bounds overlap broad phase, not definitive collision; sampled world terrain vertex clearance neither native parity nor all poses',records:[]};
 for(const item of CFG.titans){
  const b=new mod.DecoderBuffer(),raw=gun(item.payload);b.Init(new Int8Array(raw),raw.length);const mesh=new mod.Mesh(),status=decoder.DecodeBufferToMesh(b,mesh);if(!status.ok())throw Error(status.error_msg());let n=mesh.num_points(),nf=mesh.num_faces();const g=new T.BufferGeometry(),arr=new mod.DracoFloat32Array();
  const attr=decoder.GetAttributeByUniqueId(mesh,item.attr.POSITION);assert(decoder.GetAttributeFloatForAllPoints(mesh,attr,arr)&&arr.size()===n*3);const pos=new Float32Array(n*3);for(let i=0;i<pos.length;i++)pos[i]=arr.GetValue(i);g.setAttribute('position',new T.BufferAttribute(pos,3));[b,mesh,arr].forEach(x=>mod.destroy(x));g.computeBoundingBox();g.computeBoundingSphere();
  const record=layout.find(q=>q.name===item.name+'-high'),par=parentLayout(record,g.boundingBox);if(item.name==='rootwood-83')par.position.x-=.35;
  const actor=makeActor(T,g,new T.MeshStandardMaterial(),X.W_MOTION[item.name],par,gun),o=actor.mesh,ref={id:item.name,actor,par,baseParY:par.position.y};
  const j=g.attributes.skinIndex,w=g.attributes.skinWeight;assert(j.count===n&&w.count===n);
  const allResults=[];
  for(const clip of Object.keys(actor.clips)){
    const duration=actor.clips[clip].clip.duration,phases=[0,.22,.5,.78,.99999].map(q=>duration*q),loop=clip==='Idle_A';let origin=null,baseWorld=null,firstBone=null;
    const phaseRows=[];
    for(const t of phases){
      WSetSourcePose(ref,clip,t,loop);const row={t,finite:true,worldLo:[Infinity,Infinity,Infinity],worldHi:[-Infinity,-Infinity,-Infinity],minTerrainClearance:Infinity,negativeTerrainVertices:0,maxVertexDisplacementFromStart:0,broadphaseBoxes:[]};
      const matrices=actor.bones.map((b,k)=>new T.Matrix4().multiplyMatrices(b.matrixWorld,o.skeleton.boneInverses[k]).multiply(o.bindMatrix).elements),v=new T.Vector3(),v2=new T.Vector3(),sample=new Float32Array(n*3),world=new T.Vector3();
      for(let i=0;i<n;i++){
        const joint=j.getX(i);assert(w.getX(i)===1);const e=matrices[joint],x=pos[3*i],y=pos[3*i+1],z=pos[3*i+2],X=e[0]*x+e[4]*y+e[8]*z+e[12],Y=e[1]*x+e[5]*y+e[9]*z+e[13],Z=e[2]*x+e[6]*y+e[10]*z+e[14];if(![X,Y,Z].every(Number.isFinite))throw Error('nonfinite geometry')
        sample[i*3]=X;sample[i*3+1]=Y;sample[i*3+2]=Z;for(let k=0;k<3;k++){let val=k===0?X:k===1?Y:Z;row.worldLo[k]=Math.min(row.worldLo[k],val);row.worldHi[k]=Math.max(row.worldHi[k],val)}
        const clear=Y-surface(X,-Z);row.minTerrainClearance=Math.min(row.minTerrainClearance,clear);if(clear<-.005)row.negativeTerrainVertices++;
        if(baseWorld) row.maxVertexDisplacementFromStart=Math.max(row.maxVertexDisplacementFromStart,Math.hypot(X-baseWorld[3*i],Y-baseWorld[3*i+1],Z-baseWorld[3*i+2]));
        if(i%1801===0){v.fromArray(pos,i*3);o.applyBoneTransform(i,v);v.applyMatrix4(o.matrixWorld);assert(v.distanceTo(world.set(X,Y,Z))<1e-8,'manual vs exact Three skin mismatch')}
      }
      if(!baseWorld)baseWorld=sample;
      const box=new T.Box3(new T.Vector3(...row.worldLo),new T.Vector3(...row.worldHi));
      row.broadphaseBoxes=layout.filter(p=>p.name!==record.name&&asBox(p).intersectsBox(box)).map(x=>x.name)
      row.boneQuaternions=actor.bones.map(b=>b.quaternion.toArray()).flat();if(!firstBone)firstBone=row.boneQuaternions.slice();row.maxBoneDeltaFromInitial=maxAbs(firstBone,row.boneQuaternions);delete row.boneQuaternions;
      phaseRows.push(row)
    }
    WSetSourcePose(ref,clip,0,loop);
    const restored=actor.bones.map(b=>b.quaternion.toArray()).flat();assert(maxAbs(firstBone,restored)<1e-12);
    allResults.push({clip,duration,phaseRows,exactInitialPoseRestore:true,maximumMovement:Math.max(...phaseRows.map(p=>p.maxVertexDisplacementFromStart))});
  }
  report.records.push({id:item.name,vertices:n,triangles:nf,bones:actor.bones.length,allResults})
 }
 mod.destroy(decoder);fs.writeFileSync(process.argv[3]||require('node:path').join(root,'actor-skin-report.json'),JSON.stringify(report,null,2));
 console.log(JSON.stringify({sourceSHA:report.sourceSHA,scope:report.scope,titans:report.records.map(r=>({id:r.id,v:r.vertices,tris:r.triangles,bones:r.bones,clips:r.allResults.map(c=>({clip:c.clip,moveM:c.maximumMovement,broadphase:[...new Set(c.phaseRows.flatMap(p=>p.broadphaseBoxes))],minClearance:Math.min(...c.phaseRows.map(p=>p.minTerrainClearance)),maxPenetratingVertices:Math.max(...c.phaseRows.map(p=>p.negativeTerrainVertices)),restore:c.exactInitialPoseRestore}))}))},null,2))
})().catch(e=>{console.error(e);process.exit(1)})
