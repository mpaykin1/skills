// P7: map ground is not a district prop. Persistent actual indexed terrain, two
// watertight one-dimensional shared seam curves, original interior and real route contacts.
const TG7={tiles:0,seams:0,vertices:0,apronRemoved:0,roadVertices:0,trackInstances:0,bankInstances:0,groundTriangles:0,duplicateTriangles:0,materialSeams:0,matchedRanges:0},tg7Tiles=[],tg7Seams=[];let tg7OldHeight=null;
function tg7Mix(t){if(!Number.isFinite(t))throw Error('invalid blend');let u=Math.max(0,Math.min(1,t));return u*u*(3-2*u);}
function tg7AtKnots(knots,x,lo=-42){if(!Array.isArray(knots)||knots.length<2||!knots.every(Number.isFinite)||!Number.isFinite(x))throw Error('invalid knots');let a=Math.max(0,Math.min(knots.length-1,x-lo)),i=Math.min(knots.length-2,Math.floor(a));return knots[i]+(knots[i+1]-knots[i])*(a-i);}
function tg7Height(base,seam,d,band=2){if(![base,seam,d,band].every(Number.isFinite)||d<0||band<=0)throw Error('invalid seam');return base+(seam-base)*(1-tg7Mix(d/band));}
function tg7MeshInfo(o){let g=o.geometry,p=g.attributes.position,N=Math.round(Math.sqrt(p.count))-1;if((N+1)**2!==p.count||N<100||!g.index)throw Error('terrain grid not verified');let min=p.getX(0),max=p.getX(N),z0=p.getZ(0),z1=p.getZ(p.count-1),step=(max-min)/N;let oy=o.getWorldPosition(V()).y,oz=o.getWorldPosition(V()).z;return {o,g,p,N,stride:N+1,min,max,z0:z0+oz,z1:z1+oz,step,oy,oz};}
function tg7Grid(q,x,z){let a=Math.min(q.N,Math.max(0,(x-q.min)/q.step)),b=Math.min(q.N,Math.max(0,(z-q.z0)/q.step)),i=Math.min(q.N-1,Math.floor(a)),j=Math.min(q.N-1,Math.floor(b)),u=a-i,v=b-j,k=j*q.stride+i,A=q.p.getY(k)+q.oy,B=q.p.getY(k+q.stride)+q.oy,C=q.p.getY(k+q.stride+1)+q.oy,D=q.p.getY(k+1)+q.oy;return u+v<=1?A+(D-A)*u+(B-A)*v:C+(B-C)*(1-u)+(D-C)*(1-v);}
function tg7Alpha(q,x,z){let h=q.max,localZ=z-q.oz,ir=.65*Math.sin(x*.43+localZ*.31)+.40*Math.sin(x*1.12-localZ*.79);return tg7Mix((h-Math.abs(x)+ir)/3.6);}
function tg7Stitch(a,b,z){if(Math.abs(a.z1-z)>.001||Math.abs(b.z0-z)>.001)throw Error('unmatched seam bounds');let knots=Array.from({length:85},(_,i)=>(tg7Grid(a,i-42,z)+tg7Grid(b,i-42,z))/2);let oldMax=0,modified=0;for(let i=0;i<85;i++)oldMax=Math.max(oldMax,Math.abs(tg7Grid(a,i-42,z)-tg7Grid(b,i-42,z)));
 for(let q of [a,b]){let alpha=q.g.attributes.worldTileAlpha,prevNormals=q.g.attributes.normal.array.slice();for(let j=0;j<=q.N;j++){let rowZ=q.p.getZ(j*q.stride)+q.oz,dist=Math.abs(rowZ-z);if(dist>2.00001)continue;for(let i=0;i<=q.N;i++){let k=j*q.stride+i,x=q.p.getX(k),side=tg7Mix((q.max-Math.abs(x))/3); // party's three extra metres taper naturally into its side edge.
 let weight=Math.abs(x)<=42?1:side,base=q.p.getY(k)+q.oy,goal=tg7AtKnots(knots,x);q.p.setY(k,base+(tg7Height(base,goal,dist)-base)*weight-q.oy);if(alpha){let blend=1-tg7Mix(dist/2);alpha.setX(k,alpha.getX(k)+(tg7Alpha(q,x,rowZ)-alpha.getX(k))*blend);}modified++;}}
 q.p.needsUpdate=true;if(alpha)alpha.needsUpdate=true;q.g.computeVertexNormals();let normals=q.g.attributes.normal;for(let j=0;j<=q.N;j++){if(Math.abs(q.p.getZ(j*q.stride)+q.oz-z)<=2+q.step+.001)continue;let k=j*q.stride*3;normals.array.set(prevNormals.subarray(k,k+q.stride*3),k);}normals.needsUpdate=true;q.g.computeBoundingBox();q.g.computeBoundingSphere();}
 let rec={a,b,z,knots,oldMax,modified};tg7Seams.push(rec);TG7.vertices+=modified;TG7.seams++;return rec;}
function tg7InBand(x,z){return Math.abs(x)<=42&&tg7Seams.some(s=>Math.abs(z-s.z)<=2.000001);}
function tg7Physical(x,z){let s=tg7Seams.find(s=>Math.abs(z-s.z)<=3.000001&&Math.abs(x)<=42);if(!s)return null;let v=tg7Grid(z<s.z?s.a:s.b,x,z),d=Math.abs(z-s.z);if(d<=2||!tg7OldHeight)return v;let base=tg7OldHeight(x,z);return base+(v-base)*(1-tg7Mix(d-2));}
function tg7PatchRoad(old){let p=W.connector.geometry.attributes.position,n=0;for(let i=0;i<p.count;i++){let x=p.getX(i),z=p.getZ(i),h=tg7Physical(x,z);if(h!==null){p.setY(i,h+.025);n++;}}p.needsUpdate=true;W.connector.geometry.computeVertexNormals();W.connector.geometry.computeBoundingBox();W.connector.geometry.computeBoundingSphere();TG7.roadVertices=n;
 let m=new T.Matrix4(),v=V();for(let i=0;i<W.trackMax;i++){W.tracks.getMatrixAt(i,m);v.setFromMatrixPosition(m);let h=tg7Physical(v.x,v.z);if(h===null)continue;m.setPosition(v.x,h+.038,v.z);W.tracks.setMatrixAt(i,m);TG7.trackInstances++;}W.tracks.instanceMatrix.needsUpdate=true;W.tracks.computeBoundingSphere();
 let banks=worldRoot.children.find(o=>o.isInstancedMesh&&o.userData.pickName==='Неровный снежный вал');if(banks){for(let i=0;i<banks.count;i++){banks.getMatrixAt(i,m);v.setFromMatrixPosition(m);let h=tg7Physical(v.x,v.z);if(h===null)continue;m.setPosition(v.x,h+.025,v.z);banks.setMatrixAt(i,m);TG7.bankInstances++;}banks.instanceMatrix.needsUpdate=true;banks.computeBoundingSphere();}
}

// Source party terrain was already copied as a nonindexed batched range by the donor.
// Match its entire ordered XYZ stream to the actual source index stream before removing
// anything. Preserve other ranges and attributes exactly.
function tg7RemoveDuplicateTerrain(party){let ref=party.geometry,idx=ref.index.array,rp=ref.attributes.position,matched=[];
 for(let o of W.party.children){let rs=o.userData.pickRanges,g=o.geometry,ap=g?.attributes.position;if(!rs||!ap||g.index)continue;let start=0;for(let [end,meta] of rs){if(end-start===idx.length){let equal=true;for(let i=0;i<idx.length;i++){let k=idx[i];if(Math.abs(ap.getX(start+i)-rp.getX(k))>1e-6||Math.abs(ap.getY(start+i)-rp.getY(k))>1e-6||Math.abs(ap.getZ(start+i)-rp.getZ(k))>1e-6){equal=false;break;}}if(equal)matched.push({o,g,start,end,rs});}start=end;}}
 if(matched.length!==1)throw Error('expected exactly one byte-coordinate matched donor terrain range, got '+matched.length);let {o,g,start,end,rs}=matched[0],n=end-start;TG7.duplicateTriangles=n/3;TG7.matchedRanges=1;
 if(n===g.attributes.position.count){o.visible=false;o.removeFromParent();return;}
 let h=new T.BufferGeometry();for(let [name,a] of Object.entries(g.attributes)){if(a.isInterleavedBufferAttribute)throw Error('interleaved donor batch not supported');let m=a.itemSize,newArr=new a.array.constructor(a.array.length-n*m);newArr.set(a.array.subarray(0,start*m));newArr.set(a.array.subarray(end*m),start*m);h.setAttribute(name,new T.BufferAttribute(newArr,m,a.normalized));}
 h.computeBoundingBox();h.computeBoundingSphere();o.geometry=h;o.userData.pickRanges=rs.filter(r=>r[0]!==end).map(r=>[r[0]>end?r[0]-n:r[0],r[1]]);
}
function tg7MaterialBlend(q){let original=q.o.material,m=original.clone(),prev=original.onBeforeCompile,key=original.customProgramCacheKey?.bind(original),snow=new T.Color(0x70839c),emit=new T.Color(0x26374b).multiplyScalar(.24);
 m.onBeforeCompile=function(sh,r){prev?.call(this,sh,r);let road=sh.fragmentShader.includes('varying vec3 vGroundW,vRoute');sh.uniforms.tg7Snow={value:snow};sh.uniforms.tg7Emit={value:emit};
 sh.vertexShader='varying vec3 vTG7World;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvTG7World=(modelMatrix*vec4(position,1.)).xyz;');
 sh.fragmentShader='varying vec3 vTG7World;uniform vec3 tg7Snow,tg7Emit;\n'+sh.fragmentShader.replace('#include <alphatest_fragment>',`float tg7D=min(abs(vTG7World.z-42.),abs(vTG7World.z-126.));float tg7W=(1.-smoothstep(0.,4.,tg7D))*(1.-smoothstep(37.,41.5,abs(vTG7World.x)))${road?'*(1.-smoothstep(.08,.75,vRoute.z))':''};float tg7Grain=1.+.025*sin(vTG7World.x*5.8+vTG7World.z*3.4)*cos(vTG7World.z*4.9-vTG7World.x*1.6);diffuseColor.rgb=mix(diffuseColor.rgb,tg7Snow*tg7Grain,tg7W);\n#include <alphatest_fragment>`)
 .replace('#include <metalnessmap_fragment>','roughnessFactor=mix(roughnessFactor,.93,tg7W);\n#include <metalnessmap_fragment>')
 .replace('#include <lights_physical_fragment>','totalEmissiveRadiance=mix(totalEmissiveRadiance,tg7Emit,tg7W);\n#include <lights_physical_fragment>');
 };m.customProgramCacheKey=()=>String(key?.()||'')+'|terrain-shared-snow-P7';m.needsUpdate=true;q.o.material=m;TG7.materialSeams++;
}

function tg7Build(){if(typeof W==='undefined'||!W.mode||W.tg7Built)return;let garage=lbGround.find(o=>o.userData.pickName==='Снег и дорога'&&o.parent===sceneA),street=lbGround.find(o=>o.userData.pickName==='Снег и дорога'&&o.parent===W.street),party=W.partyGround,relief=lbGround.find(o=>o.userData.pickName==='Снег'&&o.parent===W.party&&o!==party);if(!garage||!street||!party||!relief)throw Error('actual terrain source missing');let A=tg7MeshInfo(garage),B=tg7MeshInfo(street),C=tg7MeshInfo(party);tg7Tiles.push(A,B,C);let old=worldHeight;tg7OldHeight=old;
 tg7RemoveDuplicateTerrain(party);tg7Stitch(A,B,42);tg7Stitch(B,C,126);for(let q of [A,B,C])tg7MaterialBlend(q);W.tg7Built=true;
 const owner=colGroup(worldRoot,'Непрерывная земля трёх районов');owner.userData.worldTerrainOwner=true;owner.updateWorldMatrix(true,false);for(let o of [garage,street,party,relief]){o.updateWorldMatrix(true,false);owner.attach(o);o.userData.tg7Terrain=true;TG7.groundTriangles+=sk5Tri(o);}TG7.tiles=4;
 // Remove old south apron triangles occupying same space as the joined street. Its
 // other three irregular outer borders remain unchanged. No overlay or z-fighting.
 let apron=W.apron;if(apron?.geometry?.index){let g=apron.geometry,oldIdx=g.index.array,cut=100*8*6; if(oldIdx.length!==cut*4)throw Error('unexpected apron topology');g.setIndex(Array.from(oldIdx.slice(0,cut*3)));TG7.apronRemoved=cut/3;g.computeBoundingBox();g.computeBoundingSphere();}
 worldHeight=function(x,z){return tg7Physical(x,z)??old(x,z);};tg7PatchRoad(old);
 // Refresh actual ray targets after reparenting. Frustum culling remains native and
 // visible geometry is not duplicated. Old map districts continue to cull their props.
 lbRefreshGround();W.tg7Owner=owner;}
if(!window.__mapDonorOnly&&typeof W!=='undefined'&&window.__world){let prev=window.__world.finish;window.__world.finish=()=>{prev();tg7Build();worldDraw(W.t);};}
window.__industrialTerrain={state:()=>({...TG7,tilesVisible:tg7Tiles.map(q=>deVisible(q.o)),seamMaxBefore:tg7Seams.map(s=>s.oldMax),tileIds:tg7Tiles.map(q=>q.o.uuid)}),height:tg7Physical,curve:tg7AtKnots,blend:tg7Height};
