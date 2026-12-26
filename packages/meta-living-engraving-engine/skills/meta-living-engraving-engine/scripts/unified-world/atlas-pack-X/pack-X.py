"""W16 lossless packing: exact source paths, integer height and script transport; no asset omission."""
from analyze_X import *
from pathlib import Path
s=Path('mobile-rollback.html').read_text();assert sha(s.encode())=='4a6278dbb67106f23f67abb73f75d8c7be80d6858218e458b78176e363d46a78'
import sys
color_variant='--color' in sys.argv
D,_=obj(s,'DATA');C,_=obj(s,'CFG');oldD=json.loads(json.dumps(D));oldC=json.loads(json.dumps(C));receipt=[]
for e in D:
 raw=gun(e['path']);assert e['path'];cand=pack(split_path(raw));plain=pack(raw);before=len(e['path']);kind='old'
 if len(cand)+18<min(len(plain),before):
  assert join_path(gun(cand))==raw;e['path']=cand;e['xCodec']='fp';kind='fp'
 elif len(plain)<before:
  assert gun(plain)==raw;e['path']=plain;kind='gzip9'
 receipt.append({'name':e['name'],'codec':kind,'before':before,'after':len(e['path']),'decoded_sha256':sha(raw),'raw_bytes':len(raw)})
rawh=gun(C['terrainM']['height']);n=len(rawh)//4;h=terrain_transform(rawh,'zigzag16split');assert terrain_inverse(h,'zigzag16split',n)==rawh;oldh=C['terrainM']['height'];C['terrainM']['height']=pack(h)
assert len(C['terrainM']['height'])<len(oldh)
color_receipt={}
def color_transcode(m,quality,name):
 raw=gun(m['payload']);im=Image.open(io.BytesIO(raw)).convert('RGB');o=io.BytesIO();im.save(o,format='WEBP',quality=quality,method=4);v=o.getvalue();old=m['payload'];m['payload']=pack(v);field='mimeType' if 'mimeType'in m else'mime';m[field]='image/webp';oldsha=m['sha256'];m['sha256']=sha(v);m['derived_original_color_sha256']=oldsha
 a=np.asarray(im,dtype=np.float32);b=np.asarray(Image.open(io.BytesIO(v)),dtype=np.float32);assert a.shape==b.shape
 color_receipt[name]={'quality':quality,'dimensions':list(im.size),'old_encoded':len(old),'new_encoded':len(m['payload']),'old_sha256':oldsha,'new_sha256':m['sha256'],'source_texture_mae':float(np.abs(a-b).mean()),'source_texture_psnr':float(10*np.log10(255**2/np.mean((a-b)**2)))}
if color_variant:color_transcode(C['maps'][0],93,'titan_color')
a=s.index('const DATA=');b=s.rindex('</script>');prefix=s[:a];code=s[a:b];bag={};compressed={}

for k in ['DATA','CFG','W_MOTION','W_HERO','W_GROUND','W_BOUNDS','VSTATIC_DEPTH']:
 value,m=obj(code,k);value=D if k=='DATA'else C if k=='CFG'else value;
 if color_variant and k=='W_HERO':color_transcode(value['baseColor'],90,'hero_color')
 raw=json.dumps(value,ensure_ascii=False,separators=(',',':')).encode()
 if k in ['W_MOTION','W_GROUND','W_BOUNDS','VSTATIC_DEPTH']:
  z=pack(raw);assert gun(z)==raw;bag[k]='JSON.parse(new TextDecoder().decode(gun('+json.dumps(z)+')))'
 else:bag[k]=raw.decode()
 compressed[k]={'original_chars':len(m.group(1)),'packed_expression_chars':len(bag[k]),'object_sha256':sha(raw)}
 code=code[:m.start()]+'const '+k+'=X_BAG.'+k+';\n'+code[m.end():]
# Exact inverse transforms, rejecting malformed packed source.
decoders='''
/* W16 exact decoded source reconstruction, fail-closed byte counts. */
function XPath(e){const z=gun(e.path);if(e.xCodec!=='fp')return z;const v=new DataView(z.buffer,z.byteOffset,z.byteLength),n=v.getUint32(0,true),c=v.getUint32(4,true),f=(z.byteLength-8-c)/4;if(!Number.isInteger(f)||f<0||8+c>z.byteLength)throw Error('X path layout');const out=new Uint8Array(4+c+4*f),ov=new DataView(out.buffer);ov.setUint32(0,n,true);let i=8,j=0,k=4;for(let r=0;r<n;r++){if(i>=8+c)throw Error('X path ctrl');let t=z[i++],m;out[k++]=t;if(t===0){if(i+2>8+c)throw Error('X path generic');let q=z[i];out[k++]=z[i++];out[k++]=z[i++];m=2+4*q}else if(t===1){if(i+2>8+c)throw Error('X path branch');out[k++]=z[i++];out[k++]=z[i++];m=11}else if(t===2)m=8;else if(t===3)m=9;else throw Error('X path tag');if(j+m>f)throw Error('X path float count');for(let t=0;t<m;t++,j++)for(let p=0;p<4;p++)out[k++]=z[8+c+p*f+j];}if(i!==8+c||j!==f||k!==out.length)throw Error('X path byte count');return out}
function XHeight(z,g){const n=(g.N*g.NX+1)*(g.N*g.NY+1);if(z.length!==2*n+Math.ceil(n/8))throw Error('X height layout');const a=new Int32Array(n);for(let i=0;i<n;i++){let v=z[i]|(z[n+i]<<8)|(((z[2*n+(i>>3)]>>(i&7))&1)<<16);a[i]=(v>>>1)^-(v&1)}return a}
'''
needle='function decodeAnalytic(e){const q=rebuildForest(unpackPaths(gun(e.path))';assert code.count(needle)==1;code=code.replace(needle,decoders+'\nfunction decodeAnalytic(e){const q=rebuildForest(unpackPaths(XPath(e))',1)
# Exact GPU/CPU typed-array narrowing; no changed topology or flex value.
oldgeo="function geometry(p,ind,kind){let g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));g.setIndex(new T.BufferAttribute(ind,1));g.computeVertexNormals();let flex=new Float32Array(p.length/3);"
newgeo="const XBufferStats={indexOld:0,indexNew:0,flexOld:0,flexNew:0,indices:0,geometryCount:0,convertedIndices:0,zeroFlexVertices:0,cases:[]};function geometry(p,ind,kind){let g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));let old=ind.byteLength,src=ind,max=0;for(let i=0;i<ind.length;i++){let k=ind[i];if(!Number.isInteger(k)||k<0||k>=p.length/3)throw Error('X index range');if(k>max)max=k}if(ind instanceof Uint32Array&&max<=65535){ind=new Uint16Array(ind);for(let i=0;i<src.length;i++)if(src[i]!==ind[i])throw Error('X index truncation');XBufferStats.convertedIndices+=ind.length}g.setIndex(new T.BufferAttribute(ind,1));g.computeVertexNormals();let flex=kind==='vine'?new Float32Array(p.length/3):new Uint8Array(p.length/3);XBufferStats.geometryCount++;XBufferStats.indexOld+=old;XBufferStats.indexNew+=ind.byteLength;XBufferStats.indices+=ind.length;XBufferStats.flexOld+=4*flex.length;XBufferStats.flexNew+=flex.byteLength;if(kind!=='vine')XBufferStats.zeroFlexVertices+=flex.length;XBufferStats.cases.push({kind,vertices:p.length/3,indexCount:ind.length,maxIndex:max,oldBytes:old,newBytes:ind.byteLength,flexBytes:flex.byteLength});"
assert code.count(oldgeo)==1;code=code.replace(oldgeo,newgeo,1)
# Reuse the exact same BufferAttribute identity across vine LODs for positions and flex only.
# Normals remain LOD-specific, all original triangles and morphs unchanged.
needle=";if(e.kind==='wood')barkAttribute(high,d.bark);"
assert code.count(needle)==1
shared=";if(e.kind==='vine'){XBufferStats.sharedLOD=XBufferStats.sharedLOD||{groups:0,positionBytesAvoidedIfAllDrawn:0,flexBytesAvoidedIfAllDrawn:0,flexCPUBytesAvoided:0,checks:0};let a=XBufferStats.sharedLOD;a.groups++;for(const g of [low,far])for(const k of ['position','flex']){const x=high.getAttribute(k),y=g.getAttribute(k);if(x.count!==y.count||x.itemSize!==y.itemSize||x.array.constructor!==y.array.constructor)throw Error('X LOD attribute layout');if(x.array!==y.array)for(let j=0;j<x.array.length;j++)if(x.array[j]!==y.array[j])throw Error('X LOD attribute mismatch');a.checks+=x.array.length;if(k==='position')a.positionBytesAvoidedIfAllDrawn+=y.array.byteLength;else{a.flexBytesAvoidedIfAllDrawn+=y.array.byteLength;if(x.array!==y.array)a.flexCPUBytesAvoided+=y.array.byteLength}g.setAttribute(k,x);if(g.getAttribute(k)!==x)throw Error('X LOD attribute alias');}}if(e.kind==='wood')barkAttribute(high,d.bark);"
code=code.replace(needle,shared,1)

needle='const hd=new Int32Array(gun(TC.height).buffer),H=';assert code.count(needle)==1;code=code.replace(needle,'const hd=XHeight(gun(TC.height),TC.grid),H=',1)
# Diagnostic exact-source hash hooks, not UI. Browser QA computes hashes of these reconstructed bytes.
needle='resize();D.ready=true;requestAnimationFrame(tick)';assert code.count(needle)==1;code=code.replace(needle,"D.xBufferStats=XBufferStats;D.xSourceWitness=()=>({forest:DATA.map(e=>({name:e.name,bytes:Array.from(XPath(e))})),height:Array.from(new Uint8Array(XHeight(gun(TC.height),TC.grid).buffer))});resize();D.ready=true;requestAnimationFrame(tick)",1)
z=pack(code.encode());assert gun(z).decode()==code
body='const X_BAG={'+','.join(json.dumps(k)+':'+v for k,v in bag.items())+'};\nglobalScript('+json.dumps(z)+');\n'
out=prefix+body+s[b:];assert len(out.encode())<len(s.encode())
Path('Violet-Titan-Atlas-'+('Color-X'if color_variant else'Lossless-X')+'-Mobile.html').write_text(out)
r={'original_sha':sha(s.encode()),'candidate_sha':sha(out.encode()),'original_bytes':len(s.encode()),'candidate_bytes':len(out.encode()),'saved_bytes':len(s.encode())-len(out.encode()),'forest':receipt,'height':{'old':len(oldh),'new':len(C['terrainM']['height']),'decoded_sha':sha(rawh),'raw_bytes':len(rawh),'count':n},'jsons':compressed,'script':{'literal_replaced_chars':len(code.encode()),'gzip91':len(z),'decoded_sha256':sha(code.encode())},'source_contract':{'other_CFG_exact':all(oldC[k]==C[k]for k in oldC if k!='terrainM'),'terrain_desc_exact':oldC['terrainM']['desc']==C['terrainM']['desc'],'all_forest_metadata_exact':all(all(a[k]==b[k]for k in a if k!='path')for a,b in zip(oldD,D)),'all_raw_forest_paths_exact':True,'hero_exact':not color_variant,'motion_exact':True,'static_depth_exact':True,'geometry_omitted':False}}
r['source_contract']['non_color_titan_maps_exact']=oldC['maps'][1:]==C['maps'][1:];r['source_contract']['shared_build_maps_exact']=oldC['buildMaps']==C['buildMaps'];r['source_contract']['all_titan_draco_exact']=oldC['titans']==C['titans'];r['optional_color_only']=color_receipt
Path('pack-X-'+('color-'if color_variant else'')+'receipt.json').write_text(json.dumps(r,indent=2));print('PACK X',len(s.encode()),'->',len(out.encode()),'saved',r['saved_bytes'],'SHA',r['candidate_sha'],'code',r['script'])
