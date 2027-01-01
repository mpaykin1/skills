import * as THREE from 'three';
import {creasePhoto} from './reference-paper.js';
const LA=1024;
// Original notebook texture and geometry-local crease abrasion for META Origami.
// No photographed page copied; drawings are synthetic original strokes.
export function metaMathNotebook(ctx,rng){
 const W=LA,grid=33;
 ctx.save();ctx.lineCap='round';ctx.lineJoin='round';
 for(let i=0;i<=W;i+=grid){ctx.strokeStyle='rgba(74,139,183,.39)';ctx.lineWidth=1.6;ctx.beginPath();ctx.moveTo(i,0);ctx.lineTo(i,W);ctx.moveTo(0,i);ctx.lineTo(W,i);ctx.stroke()}
 ctx.strokeStyle='rgba(192,92,105,.56)';ctx.lineWidth=2.5;ctx.beginPath();ctx.moveTo(72,0);ctx.lineTo(72,W);ctx.stroke();
 // Normalized hand-drawn glyph strokes. Different pressure, slant/height per character.
 const glyph={
 '0':[[[.55,.08],[.25,.13],[.10,.43],[.13,.79],[.36,.96],[.66,.82],[.78,.48],[.68,.16],[.55,.08]]],
 '1':[[[.18,.30],[.52,.06],[.45,.95]],[[.20,.95],[.68,.94]]],
 '2':[[[.10,.30],[.17,.13],[.48,.06],[.75,.21],[.64,.44],[.13,.92],[.81,.91]]],
 '3':[[[.10,.13],[.46,.07],[.73,.22],[.49,.45],[.31,.50],[.63,.47],[.81,.68],[.65,.91],[.26,.96],[.08,.82]]],
 '4':[[[.52,.10],[.11,.63],[.80,.62]],[[.63,.09],[.55,.96]]],
 '5':[[[.76,.10],[.22,.10],[.14,.49],[.48,.42],[.74,.63],[.62,.88],[.24,.96],[.09,.84]]],
 '6':[[[.67,.12],[.32,.19],[.13,.56],[.20,.85],[.43,.95],[.69,.79],[.71,.55],[.45,.45],[.15,.58]]],
 '7':[[[.10,.11],[.82,.10],[.42,.57],[.32,.95]],[[.30,.49],[.65,.46]]],
 '8':[[[.41,.48],[.14,.29],[.24,.09],[.61,.10],[.77,.28],[.55,.48],[.18,.68],[.17,.87],[.49,.97],[.75,.79],[.61,.59],[.41,.48]]],
 '9':[[[.68,.46],[.46,.57],[.19,.43],[.16,.19],[.40,.07],[.69,.16],[.76,.45],[.59,.84],[.33,.95]]],
 '+':[[[.12,.50],[.80,.48]],[[.46,.16],[.44,.83]]], '-':[[[.12,.50],[.80,.49]]],
 '=':[[[.08,.39],[.83,.40]],[[.09,.63],[.83,.63]]],
 '×':[[[.16,.22],[.74,.80]],[[.72,.20],[.17,.81]]], '÷':[[[.13,.50],[.82,.50]],[[.46,.21],[.47,.22]],[[.46,.77],[.47,.78]]],
 '.':[[[.48,.91],[.49,.92]]], ':':[[[.45,.33],[.46,.34]],[[.45,.76],[.46,.77]]],
 '(': [[[.64,.06],[.37,.32],[.27,.58],[.39,.87],[.62,.99]]], ')':[[[.24,.07],[.50,.32],[.58,.60],[.48,.87],[.25,.99]]],
 'A':[[[.06,.96],[.42,.08],[.79,.96]],[[.20,.64],[.64,.63]]],
 'B':[[[.12,.96],[.19,.08],[.62,.11],[.77,.30],[.47,.48],[.18,.52],[.62,.51],[.82,.71],[.65,.93],[.12,.96]]],
 'C':[[[.78,.14],[.42,.07],[.13,.31],[.12,.70],[.38,.92],[.78,.85]]],
 'D':[[[.14,.96],[.18,.09],[.50,.10],[.75,.35],[.72,.70],[.48,.93],[.14,.96]]],
 'E':[[[.78,.10],[.18,.12],[.12,.94],[.78,.94]],[[.17,.50],[.65,.49]]],
 'F':[[[.15,.96],[.18,.10],[.80,.09]],[[.17,.49],[.64,.48]]],
 'x':[[[.18,.30],[.72,.93]],[[.72,.30],[.19,.92]]], 'y':[[[.16,.30],[.42,.76],[.74,.29],[.40,1.13],[.18,1.23]]],
 'n':[[[.14,.92],[.18,.31],[.20,.63],[.38,.36],[.60,.34],[.71,.52],[.65,.94]]],
 '→':[[[.06,.50],[.81,.50]],[[.60,.27],[.84,.50],[.60,.73]]],
 '✓':[[[.10,.50],[.34,.82],[.83,.10]]], ' ':[]};
 function word(txt,x,y,sz,col){let a=x;for(const ch of txt){const paths=glyph[ch]||glyph[' '],sx=sz*(.78+rng()*.23),rot=(rng()-.5)*.13,dy=(rng()-.5)*sz*.08;ctx.save();ctx.translate(a,y+dy);ctx.rotate(rot);ctx.strokeStyle=col;ctx.lineWidth=1.8+1.15*rng();for(const path of paths){if(!path.length)continue;ctx.beginPath();ctx.moveTo(path[0][0]*sx,-sz+path[0][1]*sz);for(let j=1;j<path.length;j++){const p=path[j];ctx.lineTo((p[0]+(rng()-.5)*.024)*sx,-sz+(p[1]+(rng()-.5)*.018)*sz)}ctx.stroke()}ctx.restore();a+=ch===' '?sz*.40:sx*.84}return a}
 const ink='rgba(53,48,142,.88)', red='rgba(177,56,58,.84)';
 ctx.fillStyle=ink;ctx.font='italic 36px cursive';ctx.save();ctx.translate(100,74);ctx.rotate(-.018);ctx.fillText('Самостоятельная работа',0,0);ctx.restore();
 const lines=['1) 10101 = 16 + 4 + 1 = 21','2) 245 ÷ 2 = 122','122 ÷ 2 = 61','61 ÷ 2 = 30','30 ÷ 2 = 15','15 ÷ 2 = 7','245 = F5','3) 2 × 16 + 10 = 42','A + 2 × B = 32','4) 1101 = 8 + 4 + 1','5) 3 × 64 + 2 × 4 + 1','= 201','6) 1E = 16 + 14 = 30','7) 10010 = 16 + 2'];
 let y=145;
 for(let j=0;j<lines.length;j++){const x=90+rng()*27,sz=29+rng()*4;const end=word(lines[j],x,y,sz,ink);if(j===1||j===7||j===11){ctx.strokeStyle=ink;ctx.lineWidth=2.1;ctx.beginPath();ctx.moveTo(x+70,y-14);ctx.lineTo(Math.min(end-10,x+245),y-11);ctx.stroke()}if([0,5,8,12].includes(j)){const cx=Math.min(945,end+33),cy=y-13;ctx.strokeStyle=red;ctx.lineWidth=2.6;ctx.beginPath();ctx.ellipse(cx,cy,19,18,-.1,0,Math.PI*2);ctx.stroke();word('✓',cx-10,cy+11,27,red)}y+=61}
 // Secondary narrow long-division column and red correction, original content.
 let bx=700,by=215;for(let j=0;j<7;j++){word(String([245,122,61,30,15,7,3][j]),bx,by+j*46,24,ink);word('2',bx+103,by+j*46,24,ink);ctx.strokeStyle=ink;ctx.lineWidth=1.9;ctx.beginPath();ctx.moveTo(bx+87,by+j*46-26);ctx.lineTo(bx+87,by+j*46+9);ctx.lineTo(bx+144,by+j*46+9);ctx.stroke()}
 word('×',bx+148,by+4*46,27,red);
 for(const [i,txt] of ['A B C D E F','2 × 16 = 32','32 + 15 = 47','10011 = 16 + 3','1A = 16 + 10','26 → 1A'].entries())word(txt,645+rng()*13,638+i*47,23+rng()*3,ink);
 ctx.strokeStyle=red;ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(930,892,18,19,-.12,0,Math.PI*2);ctx.stroke();word('✓',920,903,25,red);
 ctx.restore()
}
var metaWearMaterials=new WeakMap;
export function metaWearGeometry(g){
 const p=g.getAttribute('position');if(!p||p.count%3!==0||g.index)return g;
 const links=new Map,faces=[],key=i=>p.getX(i)+','+p.getY(i)+','+p.getZ(i);
 for(let k=0;k<p.count;k+=3){
  const a=[0,1,2].map(j=>[p.getX(k+j),p.getY(k+j),p.getZ(k+j)]),u=a[1].map((v,j)=>v-a[0][j]),v=a[2].map((v,j)=>v-a[0][j]),n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],len=Math.hypot(...n),f={k,a,n:len>1e-10?n.map(x=>x/len):[0,0,0],len,w:[false,false,false]};faces.push(f);
  for(let j=0;j<3;j++){let x=key(k+(j+1)%3),y=key(k+(j+2)%3),id=x<y?x+'|'+y:y+'|'+x;let arr=links.get(id);if(!arr)links.set(id,arr=[]);arr.push([f,j])}
 }
 for(const arr of links.values()){
  if(arr.length===1){if(arr[0][0].len>1e-10)arr[0][0].w[arr[0][1]]=true;continue}
  if(arr.length!==2)continue;
  const [a,b]=arr.map(x=>x[0]);if(a.len>1e-10&&b.len>1e-10&&a.n.reduce((s,v,i)=>s+v*b.n[i],0)<Math.cos(29*Math.PI/180)){for(const [f,j] of arr)f.w[j]=true}
 }
 const d=new Float32Array(p.count*3);d.fill(2);
 for(const f of faces)for(let j=0;j<3;j++)if(f.w[j]){let a=f.a[(j+1)%3],b=f.a[(j+2)%3],l=Math.hypot(...a.map((x,i)=>x-b[i]));if(l<1e-8)continue;for(let k=0;k<3;k++)d[(f.k+k)*3+j]=k===j?f.len/l:0}
 g.setAttribute('_origamiWear',new THREE.Float32BufferAttribute(d,3));return g
}
export function metaWearMaterial(base){
 if(base.userData.clay)return base;
 if(typeof location!=='undefined' && new URLSearchParams(location.search).has('wear-off'))return base;
 if(metaWearMaterials.has(base))return metaWearMaterials.get(base);
 let m=base.clone();m.name=base.name+' / worn fold fibres';m.customProgramCacheKey=()=> 'meta-origami-actual-edge-wear-r3';
 m.onBeforeCompile=shader=>{
 const image=creasePhoto();shader.uniforms??={};shader.uniforms.owPhoto={value:image||base.map};shader.uniforms.owHasPhoto={value:image?1:0};
 shader.vertexShader='attribute vec3 _origamiWear; varying vec3 vOwDist; varying vec3 vOwP;\n'+shader.vertexShader;
 shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvOwDist=_origamiWear; vOwP=position;');
 shader.fragmentShader='uniform sampler2D owPhoto; uniform float owHasPhoto; varying vec3 vOwDist; varying vec3 vOwP;\nfloat owHash(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}\nfloat owWave(vec3 p){return .5+.5*sin(dot(p,vec3(1.9,2.3,1.3))+sin(p.y*1.7+p.z));}\n'+shader.fragmentShader;
 shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
 float owD=min(vOwDist.x,min(vOwDist.y,vOwDist.z));
 float owN=owWave(vOwP*153.0+owWave(vOwP*41.0)*2.0);
 float owBroad=owWave(vOwP*34.);
 float owTorn=owWave(vOwP*37.0+owWave(vOwP*19.0)*3.0);
 // The real crease photograph modulates the surface of actual 3D crease strips only.
 vec2 owUv=fract(vec2(vOwP.x+vOwP.z*.78,vOwP.y+vOwP.z*.35)*2.2+.37);
 vec3 owPhot=texture2D(owPhoto,owUv).rgb;
 float owPhotoL=mix(.74,dot(owPhot,vec3(.2126,.7152,.0722)),owHasPhoto);
 float owW=.0065+.013*owBroad+.005*owTorn;
 float owAA=clamp(fwidth(owD),.0005,.018);
 float owMask=1.0-smoothstep(owW,owW+owAA*1.4,owD);
 float owInner=1.0-smoothstep(.0007,.0035+owAA*.52,owD);
 float owRidge=(1.0-smoothstep(.003,.010+owAA,owD))*(.72+.28*owN);
 float owBroken=smoothstep(.48,.82,owTorn)*smoothstep(.12,.73,owBroad+.16*owN);
 float owCrack=owInner*owBroken*(.55+.45*owWave(vOwP*89.0));
 // A broken, asymmetric ridge of exposed cellulose with lifted fibers and interrupted ink.
 vec3 owPaper=mix(vec3(.87,.83,.74),vec3(.97,.94,.88),clamp(owPhotoL*.9+owN*.25,0.,1.));
 diffuseColor.rgb=mix(diffuseColor.rgb,owPaper,owMask*(.72+.16*owN));
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.99,.98,.93),owRidge*.63*(1.-owCrack));
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.23,.185,.135),owCrack*.88);
 float owF=owWave(vOwP*vec3(157.,210.,173.)+owWave(vOwP*32.)*4.);
 float owFiber=owMask*smoothstep(.78,.96,owF)*smoothstep(.40,.80,owBroad)*(1.-owInner*.4);
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.99,.95,.86),owFiber*.48);
 // Sub-millimeter relief: torn trough beside a lifted ridge. Normal reconstruction is view-space.
 float owHeight=owMask*(.0015*owRidge+.0011*(owPhotoL-.5)+.0004*owFiber)-owCrack*.0025;
 `);
 shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
 vec3 owDX=dFdx(-vViewPosition),owDY=dFdy(-vViewPosition);
 vec3 owR1=cross(owDY,normal),owR2=cross(normal,owDX);
 float owDet=dot(owDX,owR1);
 if(abs(owDet)>1e-11){
 vec3 owGradient=sign(owDet)*(dFdx(owHeight)*owR1+dFdy(owHeight)*owR2);
 normal=normalize(abs(owDet)*normal-owGradient);
 }
 `);
 };
 metaWearMaterials.set(base,m);return m
}

export function disposeWearMaterial(base){const m=metaWearMaterials.get(base);if(m){m.dispose();metaWearMaterials.delete(base)}}

// Old marks in the paper itself (baked into color and tangent-space height).
// These are prior use folds on the sheet, distinct from actual 3D fold edges.
export function metaPaperScars(ctx,height,rng){
 const W=1024;
 const paths=[[[12,500],[248,512],[535,526],[762,534],[1013,552]],[[164,12],[175,230],[169,455],[187,724],[209,1012]],[[736,18],[683,243],[647,466],[613,696],[569,1011]]];
 const line=(target,x,y,X,Y,col,w)=>{target.strokeStyle=col;target.lineWidth=w;target.lineCap='round';target.beginPath();target.moveTo(x,y);target.lineTo(X,Y);target.stroke()};
 for(const path of paths){
  for(let j=1;j<path.length;j++){
   const a=path[j-1],b=path[j],dx=b[0]-a[0],dy=b[1]-a[1],L=Math.hypot(dx,dy),nx=-dy/L,ny=dx/L;
   const steps=Math.ceil(L/9);
   for(let k=0;k<steps;k++){
    let u=k/steps,v=(k+1)/steps,x=a[0]+dx*u+nx*(rng()-.5)*2.3,y=a[1]+dy*u+ny*(rng()-.5)*2.3,X=a[0]+dx*v,Y=a[1]+dy*v,w=3+rng()*5.2;
    line(ctx,x+nx*2,y+ny*2,X+nx*2,Y+ny*2,'rgba(255,253,239,'+(.30+.38*rng())+')',w);
    line(ctx,x-nx*1.2,y-ny*1.2,X-nx*1.2,Y-ny*1.2,'rgba(103,93,83,'+(.13+.18*rng())+')',1.1+rng()*1.2);
    line(height,x-nx*1.5,y-ny*1.5,X-nx*1.5,Y-ny*1.5,'rgba(65,65,65,.62)',2.2);
    line(height,x+nx*1.7,y+ny*1.7,X+nx*1.7,Y+ny*1.7,'rgba(245,245,245,.82)',3.2);
    if(rng()<.20)line(ctx,x,y,x+nx*(2+rng()*9)+dx/L*3,y+ny*(2+rng()*9)+dy/L*3,'rgba(255,255,247,.78)',.65+rng()*.8);
    if(rng()<.07)line(ctx,x,y,X,Y,'rgba(72,68,63,.53)',2+rng()*3);
   }
  }
 }
}
export function amplifyPaperMarks(clean,painted,gain=1.5){
 if(clean.length!==painted.length||clean.length%4||!Number.isFinite(gain)||gain<1||gain>1.5)throw Error('paper mark contrast contract');
 for(let i=0;i<painted.length;i+=4)for(let c=0;c<3;c++)painted[i+c]=Math.max(0,Math.min(255,Math.round(clean[i+c]+(painted[i+c]-clean[i+c])*gain)));
 return painted
}
