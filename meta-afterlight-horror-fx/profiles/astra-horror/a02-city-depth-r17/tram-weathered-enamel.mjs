// Original local exterior finish: aged enamel/iron, runoff beginning at source seams/rivets,
// chips exposing actual metal. No geometry, texture pixels, global lights or old source maps changed.
// Existing STD03 sourceMetres, physical waterline and material texture PBR remain authoritative.
export function installTramWeatheredEnamel(T,tram,M,{enabled=true,seed=19,length=8.6,windows=5}={}){
 const mode={value:enabled?1:0},roles=[[M.body,0],[M.upper,1],[M.frame,2]],counts={},originalMaps=[];
 tram.updateMatrixWorld(true);
 const bytesHash=(arr,h=2166136261)=>{if(!arr)return h;const b=new Uint8Array(arr.buffer,arr.byteOffset,arr.byteLength);for(const x of b)h=Math.imul(h^x,16777619);return h>>>0;};
 function geomDigest(){let h=2166136261,meshes=0,vertices=0,triangles=0,donors=0,instances=0,glass=0,interior=0,portal=0;tram.updateMatrixWorld(true);tram.traverse(o=>{if(!o.isMesh)return;const g=o.geometry;meshes++;vertices+=g.attributes.position.count;triangles+=(g.index?.count??g.attributes.position.count)/3;for(const k of Object.keys(g.attributes).sort())h=bytesHash(g.attributes[k].array,h);h=bytesHash(g.index?.array,h);h=bytesHash(new Float64Array(o.matrixWorld.elements),h);if(o.isInstancedMesh){instances+=o.count;h=bytesHash(o.instanceMatrix.array,h);h=bytesHash(o.instanceColor?.array,h);}if(o.name.startsWith('exact donor '))donors++;for(let q=o;q&&q!==tram;q=q.parent){if(q.name==='STD03 retained broken glazing')glass++;if(q.name==='STD03 bench seats, floor, passage and rails')interior++;if(q.name==='STD03 frame and actual doors')portal++;}});return{hash:h>>>0,meshes,vertices,triangles,donors,instances,glass,interior,portal};}
 const beforeGeometry=geomDigest();
 const smooth=(a,b,x)=>{let t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};
 const protectedMasks={donor:{vertices:0,max:0,affected:0},interior:{vertices:0,max:0,affected:0},unboundGlass:{vertices:0,max:0,affected:0},rootedLeafInstances:{count:0,affected:0}};
 function mask(x,y,z,role){const end=smooth(length*.5-.075,length*.5-.005,Math.abs(z)),side=smooth(1.325,1.366,Math.abs(x))*(1-smooth(length*.5-.11,length*.5+.015,Math.abs(z)));let e=Math.max(end,side)*smooth(.37,.46,y);if(role<1.5)e*=1-smooth(2.26,2.53,y);if(role>1.5)e*=1-smooth(2.11,2.23,y);return e;}
 tram.traverse(o=>{if(!o.isMesh)return;let role=roles.find(x=>x[0]===o.material)?.[1],tag=null;for(let q=o;q&&q!==tram;q=q.parent){if(q.name==='STD03 bench seats, floor, passage and rails')tag='interior';if(q.name==='STD03 retained broken glazing')tag='unboundGlass';}if(o.name.startsWith('exact donor '))tag='donor';if(o.isInstancedMesh&&/leaves/.test(o.name)){protectedMasks.rootedLeafInstances.count+=o.count;if(role!==undefined)protectedMasks.rootedLeafInstances.affected+=o.count;}if(tag===null)return;let a=o.geometry.attributes.sourceMetres??o.geometry.attributes.position,r=protectedMasks[tag];r.vertices+=a.count;if(role===undefined)return;for(let i=0;i<a.count;i++){let e=mask(a.getX(i),a.getY(i),a.getZ(i),role);r.max=Math.max(r.max,e);if(e>1e-8)r.affected++;}});
 if(protectedMasks.interior.affected||protectedMasks.donor.affected||protectedMasks.unboundGlass.affected||protectedMasks.rootedLeafInstances.affected)throw Error('new tram surface applies to protected donor/interior/glass/foliage: '+JSON.stringify(protectedMasks));
 for(const [m,role] of roles){
  const oldCompile=m.onBeforeCompile.bind(m),oldKey=m.customProgramCacheKey.bind(m),name=m.name;
  let meshes=0,verts=0,sourceMissing=0,sourceOuter=0;
  tram.traverse(o=>{if(!o.isMesh||o.material!==m)return;let a=o.geometry?.attributes?.sourceMetres;meshes++;if(!a){sourceMissing++;return;}verts+=a.count;for(let i=0;i<a.count;i++)if(a.getY(i)>.38&&(Math.abs(a.getX(i))>1.335||Math.abs(a.getZ(i))>length*.5-.07))sourceOuter++;});
  if(sourceMissing)throw Error('exterior source material without sourceMetres '+name);
  counts[name]={role,meshes,verts,sourceOuter,sourceMissing};
  originalMaps.push({m,albedo:m.map,normal:m.normalMap,rough:m.roughnessMap,metal:m.metalnessMap});
  m.onBeforeCompile=sh=>{
   oldCompile(sh);sh.uniforms.tramEnamelMode=mode;sh.uniforms.tramEnamelRole={value:role};sh.uniforms.tramEnamelSeed={value:seed*.149};sh.uniforms.tramEnamelLength={value:length};sh.uniforms.tramEnamelWindows={value:windows};
   sh.fragmentShader='uniform float tramEnamelMode,tramEnamelRole,tramEnamelSeed,tramEnamelLength,tramEnamelWindows;\n'+sh.fragmentShader;
   const code=`
float teMask=0.,teBare=0.,teOxide=0.,tePaint=0.,teRelief=0.,teFlow=0.;
if(tramEnamelMode>.5){
 vec3 ep=sourceP;
 // Local surface role: side/end only, keep wheel/contact mechanics, interior and untouched roof.
 float endFace=smoothstep(tramEnamelLength*.5-.075,tramEnamelLength*.5-.005,abs(ep.z));
 float sideFace=smoothstep(1.325,1.366,abs(ep.x))*(1.-smoothstep(tramEnamelLength*.5-.11,tramEnamelLength*.5+.015,abs(ep.z)));
 float exterior=max(endFace,sideFace)*smoothstep(.37,.46,ep.y);
 if(tramEnamelRole<1.5)exterior*=1.-smoothstep(2.26,2.53,ep.y);
 if(tramEnamelRole>1.5)exterior*=1.-smoothstep(2.11,2.23,ep.y);
 teMask=exterior;
 if(teMask>.001){
  // Source actual structural grid 5 bays with jambs, gutter, lower panel rivets and sill.
  float step=tramEnamelLength/tramEnamelWindows;
  float along=mix(ep.z,ep.x,endFace),span=mix(tramEnamelLength,2.70,endFace),cell=mix(step,.82,endFace);
  float panel=floor((along+span*.5)/cell),unit=fract((along+span*.5)/cell);
  float panelSeed=th(vec3(panel,sign(ep.x)*7.+endFace*19.,tramEnamelSeed));
  float edgeM=min(unit,1.-unit)*cell;
  // Projected gravity drift along actual car tilt (small fixed local slope) keeps streaks directional.
  float gravityU=along+(ep.y-1.05)*mix(.10,-.19,endFace);
  vec3 field=vec3(gravityU+tramEnamelSeed*.19,ep.y,sign(ep.x)*.41+endFace*5.+sign(ep.z)*endFace*.48);
  float broad=tn(field*vec3(1.6,2.9,2.2)),middle=tn(field*vec3(9.5,7.7,7.)),fine=tn(field*vec3(32.,24.,17.));
  float pix=max(length(dFdx(ep)),length(dFdy(ep))),fineFade=1.-smoothstep(.020,.075,pix);
  float grain=mix(.5,tn(field*124.),fineFade);
  // Real rivet pattern: four lower-panel attachments with distinct corrosion lengths.
  float wid=step-.125;
  float rivetZ=unit*cell-cell*.5;
  float runoff=0.;
  for(int k=0;k<4;k++){float rr=-wid*.36+float(k)*wid*.24;
   float saltSeed=th(vec3(panel,float(k)+.7,tramEnamelSeed+sign(ep.x)));
   float runWidth=.015+.038*saltSeed;
   float dx=rivetZ-rr+mix(.10,-.19,endFace)*(ep.y-.92);
   float below=1.-smoothstep(.91,.955,ep.y);
   float len=.12+.43*saltSeed;
   runoff=max(runoff,exp(-pow(dx/runWidth,2.))*below*exp(-max(0.,.92-ep.y)/len)*(.40+.60*saltSeed));
  }
  // Rust runs from sill, fascia seam and the actual upper gutter. No uniform repeated stripes.
  float seamNoise=.007+.027*middle;
  float seam=exp(-pow(edgeM/(.030+seamNoise),2.));
  float seamTravel=seam*(1.-smoothstep(.90,1.08,ep.y))*(.33+.67*tn(field*vec3(38.,2.0,9.)));
  float dripBand=tn(vec3(gravityU*31.+panelSeed*4.,ep.y*1.9,tramEnamelSeed));
  float gutter=(1.-smoothstep(1.90,2.09,ep.y))*exp(-max(0.,2.0-ep.y)/(.31+.40*panelSeed))*smoothstep(.62,.82,dripBand);
  float sill=(1.-smoothstep(.98,1.07,ep.y))*exp(-max(0.,1.04-ep.y)/(.22+.26*panelSeed))*smoothstep(.55,.86,dripBand);
  teFlow=clamp(max(max(runoff,seamTravel),max(gutter,sill))*(.68+.32*middle),0.,1.);
  // Large remaining enamel islands, mesoscopic torn borders, microscopic specks:
  // corroded seams/sill/gravity paths reduce survival, not independent random brown blobs.
  float threshold=mix(.41,.54,panelSeed)+.13*seam+.16*teFlow+.10*wet;
  if(tramEnamelRole>1.5)threshold-=.06;
  if(tramEnamelRole>.5&&tramEnamelRole<1.5)threshold-=.08;
  float fieldPaint=broad*.63+middle*.25+fine*.12;
  tePaint=smoothstep(threshold-.035,threshold+.035,fieldPaint);
  float paintRim=1.-smoothstep(.024,.085,abs(fieldPaint-threshold));
  float pitting=smoothstep(.58,.84,fine*.57+grain*.43);
  teBare=clamp((paintRim*(.30+.40*grain)+pitting*.22)*(1.-teFlow*.58)*(1.-wet*.40),0.,.75);
  teOxide=clamp((1.-tePaint)*(.58+.36*middle)+teFlow*.70+seam*.20,0.,1.);
  // Muted old iron paint and oxidized steel. Linear albedo, never emission; preserved old mapped
  // detail forms underlying substrate. Body panels differ by actual bay/repair history.
  vec3 enamelBody=mix(vec3(.21,.155,.112),vec3(.30,.29,.24),panelSeed);
  vec3 enamelUpper=mix(vec3(.25,.26,.225),vec3(.37,.32,.235),panelSeed);
  vec3 enamelFrame=mix(vec3(.14,.145,.125),vec3(.27,.245,.19),panelSeed);
  vec3 enamel=tramEnamelRole<.5?enamelBody:tramEnamelRole<1.5?enamelUpper:enamelFrame;
  enamel*=.76+.34*middle+.10*fine;
  vec3 deepRust=mix(vec3(.058,.025,.012),vec3(.145,.059,.025),middle);
  vec3 freshOxide=mix(deepRust,vec3(.22,.092,.035),smoothstep(.48,.84,broad)*(.31+.28*fine));
  vec3 rust=mix(freshOxide,vec3(.032,.029,.024),teFlow*.64);
  vec3 steel=mix(vec3(.16,.161,.148),vec3(.32,.31,.275),middle);
  vec3 layer=mix(rust,enamel,tePaint);
  layer=mix(layer,steel,teBare*.56);
  layer*=1.-wet*.28;
  // Never substitute all existing maps; blend causal new weathered film on the exterior only.
  float layerWeight=tramEnamelRole<.5?.55:tramEnamelRole<1.5?.52:.51;
  diffuseColor.rgb=mix(diffuseColor.rgb,layer,teMask*layerWeight);
  diffuseColor.rgb*=1.-teMask*teFlow*.11;
  // Submillimetre film relief and pits fade with actual derivative footprint, no tessellation.
  teRelief=teMask*((tePaint-.5)*.00065+(middle-.5)*.00055-pitting*.00065+paintRim*.00046)*fineFade;
 }
}
`;
   sh.fragmentShader=sh.fragmentShader.replace('#include <alphamap_fragment>',code+'\n#include <alphamap_fragment>');
   sh.fragmentShader=sh.fragmentShader.replace('#include <metalnessmap_fragment>','if(tramEnamelMode>.5)roughnessFactor=mix(roughnessFactor,clamp(.68+teOxide*.20+teFlow*.11-teBare*.32,.34,.96),teMask*.47);\n#include <metalnessmap_fragment>');
   sh.fragmentShader=sh.fragmentShader.replace('#include <normal_fragment_begin>','if(tramEnamelMode>.5)metalnessFactor=mix(metalnessFactor,clamp(.18+teBare*.56-teOxide*.12,.03,.70),teMask*.45);\n#include <normal_fragment_begin>');
   sh.fragmentShader=sh.fragmentShader.replace('#include <clearcoat_normal_fragment_begin>',`if(tramEnamelMode>.5&&teMask>.001){vec3 esx=dFdx(-vViewPosition),esy=dFdy(-vViewPosition),erx=cross(esy,normal),ery=cross(normal,esx);float ed=dot(esx,erx);if(abs(ed)>1e-11){vec3 eg=sign(ed)*(dFdx(teRelief)*erx+dFdy(teRelief)*ery);normal=normalize(abs(ed)*normal-eg*.70);}}\n#include <clearcoat_normal_fragment_begin>`);
  };
  m.customProgramCacheKey=()=>oldKey()+'-local-tram-enamel-r16-v1-'+role;m.needsUpdate=true;
 }
 const afterGeometry=geomDigest();if(JSON.stringify(beforeGeometry)!==JSON.stringify(afterGeometry))throw Error('new material modified source geometry');
 if(originalMaps.some(q=>q.m.map!==q.albedo||q.m.normalMap!==q.normal||q.m.roughnessMap!==q.rough||q.m.metalnessMap!==q.metal))throw Error('source map identity changed');
 function maps(){const out={};for(const k of ['body','upper','frame','roof','trim','wood','seat','glass','brass','bolt','dark']){const m=M[k];if(!m)continue;out[k]={};for(const name of ['map','normalMap','roughnessMap','metalnessMap']){let t=m[name],a=t?.image?.data;out[k][name]=a?{size:[t.image.width,t.image.height],hash:bytesHash(a)}:null;}}return out;}
 return{mode,maps,set(v){mode.value=v?1:0},probe(){return{enabled:mode.value===1,roles:counts,geometryDelta:0,beforeGeometry,afterGeometry,protectedMasks,sourceMapAllocations:0,sourceMapIdentitiesExact:true,scope:'three existing original exterior metal roles, coordinate-based layered paint survival/rust, seam/gutter/rivet runoff and derivative-filtered relief; no geometry, independent old source UV/texture data unchanged; interior masked, no new light/emission'}}};
}
