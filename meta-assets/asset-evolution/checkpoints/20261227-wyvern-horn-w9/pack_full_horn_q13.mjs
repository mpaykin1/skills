import fs from'node:fs';import zlib from'node:zlib';import crypto from'node:crypto';import{generateHorn,hornColor16,generateHornNormals,decodeFullMapping}from'./generate_horn.mjs';
fs.mkdirSync('recipes-q13',{recursive:true});const receipts=[];
const sha=b=>crypto.createHash('sha256').update(b).digest('hex'),arr=(b,C)=>new C(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)),view=(name,k,C)=>arr(fs.readFileSync('target/'+name+'-'+k+'.bin'),C);
for(const name of ['Ironback','Needlewing','Crownback','Reedclaw']){
 const spec=JSON.parse(fs.readFileSync('capture-paths/'+name.toLowerCase()+'.json'));spec.normalResidualScale=8192;for(const r of spec.records){delete r.rings;delete r.bones;}
 const rawSpec=Buffer.from(JSON.stringify(spec)),gz=zlib.deflateSync(rawSpec,{level:9});fs.writeFileSync('recipes-q13/'+name+'.recipe.deflate',gz);
 const mp=arr(fs.readFileSync('capture/'+name+'.map.u16'),Uint16Array),n=mp.length,priorUV=view(name,'TEXCOORD_0',Float32Array),priorColor=view(name,'COLOR_0',Uint16Array),priorNormal=view(name,'NORMAL',Float32Array),priorPos=view(name,'POSITION',Float32Array),priorJoints=view(name,'JOINTS_0',Uint8Array),priorWeights=view(name,'WEIGHTS_0',Float32Array);
 const gen=generateHorn(spec),sourceNormal=generateHornNormals(spec,gen.pos,'angle'),seams=new Uint8Array(Math.ceil(n/8)),delta=new Uint16Array(n),colorResidual=new Int16Array(n*3),normResidual=new Int16Array(n*3),shape=new Uint16Array(spec.sourceVertices),skin=Buffer.alloc(spec.records.length*20),seen=new Uint8Array(spec.records.length);
 for(let i=0;i<spec.records.length;i++){const r=spec.records[i];shape.fill(i,r.start,r.start+(r.m+1)*r.n);}
 let prev=0,changes=0,maxRawNormal=0;
 for(let i=0;i<n;i++){const k=mp[i];delta[i]=(k-prev)&65535;prev=k;if(gen.uv[k*2]<1e-6&&priorUV[i*2]>.5)seams[i>>3]|=1<<(i&7);
  for(let j=0;j<3;j++){const d=priorColor[i*4+j]-hornColor16(gen.colors[k*3+j]);colorResidual[i*3+j]=d;if(d)changes++;const e=priorNormal[i*3+j]-sourceNormal[k*3+j];maxRawNormal=Math.max(maxRawNormal,Math.abs(e));normResidual[i*3+j]=Math.round(e*8192);}
  if(priorColor[i*4+3]!==65535)throw Error('alpha invariant');
  const a=shape[k],off=a*20;
  if(!seen[a]){for(let j=0;j<4;j++){skin[off+j]=priorJoints[i*4+j];skin.writeFloatLE(priorWeights[i*4+j],off+4+j*4)}seen[a]=1}
  else for(let j=0;j<4;j++)if(skin[off+j]!==priorJoints[i*4+j]||skin.readFloatLE(off+4+j*4)!==priorWeights[i*4+j])throw Error('nonconstant source sweep skin');
 }
 const info=Buffer.alloc(12);info.writeUInt32LE(n,0);info.writeUInt32LE(seams.length,4);info.writeUInt32LE(spec.records.length,8);
 const rawMap=Buffer.concat([info,Buffer.from(delta.buffer),Buffer.from(seams.buffer),Buffer.from(colorResidual.buffer),Buffer.from(normResidual.buffer),skin]),mapping=zlib.deflateSync(rawMap,{level:9});fs.writeFileSync('recipes-q13/'+name+'.map.deflate',mapping);
 const data=decodeFullMapping(new Uint8Array(zlib.inflateSync(mapping)),spec),max=(a,b)=>a.reduce((m,x,i)=>Math.max(m,Math.abs(x-b[i])),0);
 const pe=max(data.positions,priorPos),ue=max(data.texcoords,priorUV),ne=max(data.normals,priorNormal),ce=max(data.colors,priorColor),je=max(data.joints,priorJoints),we=max(data.weights,priorWeights);
 if(pe>.0003||ue>.0001||ne>.000062||ce!==0||je!==0||we!==0)throw Error('parity tolerance');
 const items=['POSITION','TEXCOORD_0','COLOR_0','NORMAL','JOINTS_0','WEIGHTS_0'],srcBytes=items.map(k=>JSON.parse(fs.readFileSync('target/'+name+'-'+k+'.json')).v.extensions.EXT_meshopt_compression.byteLength).reduce((a,b)=>a+b);
 const rec={name,sourceVertexCount:spec.sourceVertices,exportedVertexCount:n,shapes:spec.records.length,sourceViewBytes:srcBytes,recipeBytes:gz.length,mapBytes:mapping.length,totalCompressedRecipe:gz.length+mapping.length,sourcePositionMaxComponentError:pe,sourceUvMaxComponentError:ue,normalMaxComponentErrorBeforeResidual:maxRawNormal,normalMaxComponentError:ne,exactColor:ce===0,exactJoints:je===0,exactWeights:we===0,skinTableBytes:skin.length,colorResidualNonzero:changes,sourceRecipeSHA:sha(gz),sourceMapSHA:sha(mapping)};receipts.push(rec);console.log(rec);
}
fs.writeFileSync('recipes-q13/receipt.json',JSON.stringify(receipts,null,2));
