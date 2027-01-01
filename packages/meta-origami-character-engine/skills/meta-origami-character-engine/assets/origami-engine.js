import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import {bakePortablePaper} from './export-bake.js';
import { stocks,retainStock,releaseStock } from './paper-stock.js';
import {preparePaperReferences,referenceReady} from './reference-paper.js';
import {applyClay} from './clay-volume.js';
import { metaWearGeometry,metaWearMaterial } from './paper-wear.js';
import { prepareNotebookPhoto,notebookPhotoReady } from './notebook-photo.js';
import { newMotion,advanceMotion } from './weighted-motion.js';
import { analyzeSketch } from './sketch-fit.js';
import { makeSketchVolume } from './sketch-volume.js';
import { initRigidPhysics,PaperPhysics,strikePoint } from './rapier-motion.js';
const $=id=>document.getElementById(id), TAU=Math.PI*2;
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
function random(seed){let a=seed>>>0;return()=>{a+=0x6D2B79F5;let t=Math.imul(a^a>>>15,a|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296}}
let seed=381, rng=random(seed);
const scene=new THREE.Scene();scene.background=new THREE.Color('#344044');scene.fog=new THREE.FogExp2('#344044',.059);
const camera=new THREE.PerspectiveCamera(42,1,.1,90);
const renderer=new THREE.WebGLRenderer({antialias:true,alpha:false,preserveDrawingBuffer:true});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.35)); renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.24;
$('viewport').appendChild(renderer.domElement);
const hemi=new THREE.HemisphereLight('#eaeef0','#847969',2.12);scene.add(hemi);
const key=new THREE.DirectionalLight('#fff1dc',3.4);key.position.set(-5,9,5);key.castShadow=true;key.shadow.mapSize.set(1024,1024);key.shadow.camera.left=-8;key.shadow.camera.right=8;key.shadow.camera.top=8;key.shadow.camera.bottom=-8;key.shadow.camera.near=.5;key.shadow.camera.far=24;key.shadow.normalBias=.025;key.shadow.bias=-.00008;scene.add(key);
const rim=new THREE.DirectionalLight('#c3d9e4',1.95);rim.position.set(5,5,-6);scene.add(rim);
const fill=new THREE.DirectionalLight('#ffab76',.55);fill.position.set(-5,2,-3);scene.add(fill);
function grain(){let c=document.createElement('canvas');c.width=c.height=256;let ctx=c.getContext('2d'),r=random(488);let im=ctx.createImageData(256,256);for(let i=0;i<im.data.length;i+=4){const v=238+17*r()-14*Math.pow(r(),6);im.data[i]=v;im.data[i+1]=v;im.data[i+2]=v;im.data[i+3]=255}ctx.putImageData(im,0,0);for(let i=0;i<1800;i++){let x=r()*256,y=r()*256;ctx.strokeStyle=r()<.5?'rgba(110,95,70,.07)':'rgba(255,255,255,.22)';ctx.lineWidth=.35+r()*.5;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+2+r()*12,y+(r()-.5)*4);ctx.stroke()}let tx=new THREE.CanvasTexture(c);tx.wrapS=tx.wrapT=THREE.RepeatWrapping;tx.colorSpace=THREE.SRGBColorSpace;tx.anisotropy=4;return tx}
const grainMap=grain();
const paper=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.93,metalness:0,map:grainMap,bumpMap:grainMap,bumpScale:.012,side:THREE.DoubleSide});
const edgeMaterial=new THREE.LineBasicMaterial({color:0xa48c6e,transparent:true,opacity:.29});
const lightEdge=new THREE.LineBasicMaterial({color:0xffedcc,transparent:true,opacity:.25});
const palettes=stocks.map(st=>({name:st.name,a:'#fffdf6',b:'#fffdf4',c:'#e8e2d5',d:'#fffdf9'}));
let rigidReady=false, family=3,paletteIndex=0,mode='idle',fold=1,playing=true,actor=null,phase=0,motion=null,fitProfile=null,buildingMaterial=null;
const inkMark=new THREE.MeshStandardMaterial({color:'#53606b',roughness:1,metalness:0,side:THREE.DoubleSide});
function group(parent,name,x=0,y=0,z=0){let g=new THREE.Group();g.name=name;g.position.set(x,y,z);parent.add(g);return g}
function triangleGeometry(points,triangles,colors,noise=.035,uvFn=null){let p=[],cs=[],uv=[];let min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];for(let v of points)for(let k=0;k<3;k++){min[k]=Math.min(min[k],v[k]);max[k]=Math.max(max[k],v[k])}let axes=[0,1,2].sort((a,b)=>(max[b]-min[b])-(max[a]-min[a]));let offU=uvFn?.fixed?.[0]??rng(),offV=uvFn?.fixed?.[1]??rng();for(let i=0;i<triangles.length;i++){let ids=triangles[i],c=new THREE.Color(Array.isArray(colors)?colors[i%colors.length]:colors);c.multiplyScalar(1+(rng()-.5)*noise);for(let id of ids){let q=points[id];p.push(...q);cs.push(c.r,c.g,c.b);let u=uvFn?uvFn(id,ids):[q[axes[0]]*.79,q[axes[1]]*.79];uv.push(u[0]+offU,u[1]+offV)}}let g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('color',new THREE.Float32BufferAttribute(cs,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.computeVertexNormals();return g}
function mesh(parent,name,p,t,col,edge=true,uvFn=null){let g=triangleGeometry(p,t,col,.033,uvFn);let ink=/^paper eye$|^visor slit$/.test(name);if(buildingMaterial&&!ink)metaWearGeometry(g);let m=new THREE.Mesh(g,buildingMaterial?(ink?inkMark:metaWearMaterial(buildingMaterial)):paper);m.name=name;m.castShadow=m.receiveShadow=true;parent.add(m);if(edge){let e=new THREE.LineSegments(new THREE.EdgesGeometry(g,34),edgeMaterial);e.name='crease edges';m.add(e)}return m}
function sheet(parent,name,points,center,col,crease=true){
 let p=[];let ragged=Boolean(buildingMaterial)&&!/eye|visor slit/.test(name);for(let i=0;i<points.length;i++){let a=points[i],b=points[(i+1)%points.length];p.push(a);if(ragged){let av=V(...a),bv=V(...b),v=bv.clone().sub(av),len=v.length();if(len>.13){let norm=V(...center).sub(av).cross(v).normalize(),out=norm.cross(v).normalize();let cnt=Math.min(6,Math.max(1,Math.floor(len/.12)));for(let j=1;j<=cnt;j++){let u=j/(cnt+1)+(rng()-.5)*.065;let k=av.clone().lerp(bv,u).addScaledVector(out,(rng()-.5)*Math.min(.015,len*.05));p.push(k.toArray())}}}}
 const ci=p.length;p.push(center);let tr=[];for(let i=0;i<ci;i++)tr.push([i,(i+1)%ci,ci]);return mesh(parent,name,p,tr,col,crease)
}
function loft(parent,name,rings,col,n=6){ // rings z, center-y, radius-x, radius-y, optional center-x
 let pts=[],tris=[];for(let [z,y,rx,ry,cx=0] of rings){for(let i=0;i<n;i++){let a=(i+.5)*TAU/n;pts.push([cx+Math.sin(a)*rx,y+Math.cos(a)*ry,z])}}
 for(let j=0;j<rings.length-1;j++)for(let i=0;i<n;i++){let a=j*n+i,b=j*n+(i+1)%n,c=(j+1)*n+i,d=(j+1)*n+(i+1)%n;if((j+i)%2){tris.push([a,b,c],[b,d,c])}else{tris.push([a,b,d],[a,d,c])}}
 for(let i=1;i<n-1;i++){tris.push([0,i+1,i]);let k=(rings.length-1)*n;tris.push([k,k+i,k+i+1])}
 let tones=Array.isArray(col)?col.map(c=>new THREE.Color(c).lerp(new THREE.Color(col[0]),.44).getHex()):col;let circ=rings.reduce((v,r)=>v+(r[2]+r[3])*Math.PI,0)/rings.length;let uv=(id,ids)=>{let j=id%n,wrap=ids.some(k=>k%n===0)&&ids.some(k=>k%n===n-1);if(wrap&&j===0)j=n;return [j/n*circ*.73,pts[id][2]*.83]};return mesh(parent,name,pts,tris,tones,true,uv)
}
function bar(parent,name,len,width,depth,col,tip=.65){
 let m=loft(parent,name,[[0,0,width*.77,depth*.74],[len*.2,0,width,depth],[len*.79,0,width*tip,depth*tip],[len,0,width*tip*.73,depth*tip*.62]],col,4);m.rotation.x=Math.PI/2;return m
}
function eye(parent,x,y,z,side,pal,sz=.065){let g=group(parent,'eye',x,y,z);g.rotation.y=side*.5;let q=sheet(g,'paper eye',[[-sz*1.35,0,0],[0,sz*.64,.012],[sz*1.25,0,0],[0,-sz*.62,.012]],[0,0,.022],['#332b27','#171a1c']);let iris=sheet(g,'eye glint',[[-sz*.18,0,.026],[0,sz*.24,.03],[sz*.22,0,.026],[0,-sz*.19,.03]],[0,0,.033],[pal.d,'#fff5d6']);return g}
function leg(parent,name,x,y,z,L1,L2,w,pal,kneeSign=1){let hip=group(parent,name,x,y,z),lo=group(hip,name+'_crease',0,-L1,0),foot=group(lo,name+'_foot',0,-L2,0);bar(hip,name+' upper folded sleeve',L1,w,w*.8,[pal.a,pal.b,pal.a,pal.c]);bar(lo,name+' lower fold',L2,w*.77,w*.62,[pal.a,pal.c,pal.b]);let paw=loft(foot,name+' paper paw',[[-w*.8,-.018,w*.62,w*.38],[.03,-.02,w*.86,w*.43],[w*1.7,-.03,w*.65,w*.2]], [pal.c,pal.b,pal.a],4);
 paw.geometry.computeBoundingBox();let sole=-paw.geometry.boundingBox.min.y;let footSupport=[];const pp=paw.geometry.attributes.position;for(let i=0;i<pp.count;i++)footSupport.push([pp.getY(i),pp.getZ(i)]);let data={hip,lo,foot,L1,L2,kneeSign,x,z,y,sole,footSupport,restHip:hip.position.clone()};return data
}
function solveLeg(l,dy,dz){let dist=Math.min(Math.hypot(dy,dz),l.L1+l.L2-.001);let k=l.kneeSign*Math.acos(THREE.MathUtils.clamp((dist*dist-l.L1*l.L1-l.L2*l.L2)/(2*l.L1*l.L2),-1,1));let a=Math.atan2(-dz,-dy)-Math.atan2(l.L2*Math.sin(k),l.L1+l.L2*Math.cos(k));l.hip.rotation.x=a;l.lo.rotation.x=k;l.foot.rotation.x=-a-k}
const wingPoints=[[0,0],[0,-.69],[.72,-.02],[.72,-.72],[1.26,-.09],[1.26,-.70],[2.08,-.29],[1.77,-.45],[1.63,-.66],[1.50,-.51]];
const wingFaces=[[0,2,3,1],[2,4,5,3],[4,6,7,8,9,5]];
function wing(parent,name,x,y,z,side,pal,crane=false){
 let w=group(parent,name,x,y,z);w.scale.x=side;
 const uvOrigin=[rng(),rng()];const panel=(g,ids,ox,col)=>{let pp=ids.map(i=>[wingPoints[i][0]-ox,0,wingPoints[i][1]]),uv=(id)=>[wingPoints[ids[id]][0]*.72,wingPoints[ids[id]][1]*.72];uv.fixed=uvOrigin; // use fan only for convex quadrilaterals; outer silhouette has explicit triangulation
 if(ids.length===6){mesh(g,'wing tip sheet',pp,[[0,1,2],[0,2,3],[0,3,4],[0,4,5]],col,true,uv)}else{mesh(g,'paper hinge panel',pp,[[0,1,2],[0,2,3]],col,true,uv)} };
 panel(w,wingFaces[0],0,[pal.a,pal.b]);
 let mid=group(w,name+' crease 1',.72,0,0);panel(mid,wingFaces[1],.72,[pal.b,pal.a]);
 let tip=group(mid,name+' crease 2',.54,0,0);panel(tip,wingFaces[2],1.26,[pal.a,pal.b,pal.a,pal.c]);
 // doubled paper seam ribbons: small flat strips, following each panel exactly.
 for(let [part,xx,z0,z1] of [[mid,0,-.02,-.72],[tip,0,-.09,-.70]]){let stripe=mesh(part,'layered crease seam',[[xx,0.003,z0],[xx+.018,.003,z0-.015],[xx+.018,.003,z1+.025],[xx,.003,z1]],[[0,1,2],[0,2,3]],[pal.c,pal.c],false);}
 return {w,mid,tip,side}
}
function foldFile(){
 let e=[],assign=[],angle=[],seen=new Set();
 const add=(a,b,as,an)=>{let key=[Math.min(a,b),Math.max(a,b)].join(':');if(!seen.has(key)){e.push([a,b]);assign.push(as);angle.push(an);seen.add(key)}};
 for(let face of wingFaces)for(let j=0;j<face.length;j++){let a=face[j],b=face[(j+1)%face.length],k=[a,b].sort((x,y)=>x-y).join(':');let crease=k==='2:3'?'M':k==='4:5'?'V':'B';add(a,b,crease,crease==='M'?-34*fold:crease==='V'?28*fold:0)}
 return JSON.stringify({file_spec:1.2,file_creator:'META Origami Character Engine',file_title:'Procedural three-panel wing',frame_classes:['creasePattern'],frame_attributes:['2D'],vertices_coords:wingPoints,edges_vertices:e,edges_assignment:assign,edges_foldAngle:angle,faces_vertices:wingFaces},null,2)
}
function tail(parent,pal,start,len,width,segments=5){let chain=[],last=parent;for(let i=0;i<segments;i++){let g=group(last,'tail hinge '+i,...(i? [0,0,-len/segments]:start));let w=width*(1-i/(segments+.8));loft(g,'folded tail '+i,[[-len/segments,0,w*.45,w*.44],[-len/segments*.48,.02,w,w*.82],[0,0,w*.83,w*.75]],[pal.a,pal.b,pal.c,pal.a],5);chain.push(g);last=g}return chain}
function makeFox(root,p,rr){let v=.91+rr()*.19;let a={root,legs:[],wings:[],tail:[],head:null,type:0,baseY:0};let h=.86*v;let body=group(root,'fox torso',0,h,0);a.body=body;
 loft(body,'creased torso',[[-.72,.035,.34,.31],[-.28,0,.44,.34],[.34,.04,.40,.39],[.68,.12,.28,.32]],[p.a,p.b,p.a,p.c],6);
 let chest=group(body,'folded chest',0,.07,.52);sheet(chest,'pale paper bib',[[-.29,.24,.07],[.29,.24,.07],[.21,-.17,.17],[0,-.31,.11],[-.21,-.17,.17]],[0,.045,.26],[p.b,p.d,p.b]);
 let head=group(body,'fox neck hinge',0,.36,.58);a.head=head;
 loft(head,'angular head',[[-.21,0,.28,.26],[.12,.05,.36,.31],[.38,-.04,.26,.19],[.65,-.09,.071,.072]],[p.a,p.b,p.a,p.c],6);
 loft(head,'muzzle',[ [.29,-.11,.21,.13],[.58,-.12,.10,.066],[.68,-.105,.062,.05]],[p.d,p.b,p.c],4);
 for(let s of [-1,1]){let e=group(head,'folded ear '+s,s*.23,.22,.02);sheet(e,'triangular folded ear',[[-.18,0,0],[.15,0,0],[s*.07,.49+rr()*.11,-.07]],[0,.15,.09],[p.c,p.a,p.b]);sheet(e,'inner ear',[[-.08,.035,.035],[.085,.035,.035],[s*.055,.36,-.035]],[0,.13,.073],[p.b,p.c,p.a],false);
 eye(head,s*.23,.075,.32,s,p,.073);let ck=group(head,'folded cheek',s*.23,-.07,.18);sheet(ck,'cheek fold',[[s*.16,.08,.03],[-s*.04,.04,.20],[-s*.09,-.14,.15],[s*.11,-.13,-.05]],[s*.14,-.02,.13],[p.d,p.b,p.a]);}
 for(let s of [-1,1])for(let z of [-.51,.47])a.legs.push(leg(root,'leg '+s+' '+z,s*.26,h-.06,z,.40*v,.42*v,.12,p,z>.0?-1:1));
 a.tail=tail(body,p,[0,.02,-.67],1.30+rr()*.34,.31+rr()*.06,5);
 a.tail[0].rotation.x=.28; return a
}
function makeDragon(root,p,rr){let a={root,legs:[],wings:[],tail:[],head:null,type:1,baseY:0};let h=.84;let body=group(root,'dragon torso',0,h,0);a.body=body;
 loft(body,'dragon body',[[-.88,.03,.24,.29],[-.51,0,.43,.42],[.12,.04,.48,.46],[.65,.12,.32,.35]],[p.a,p.b,p.c,p.a],7);
 for(let i=0;i<4;i++){let q=group(body,'dorsal fold '+i,0,.38,-.65+i*.27);sheet(q,'dorsal paper blade',[[-.12,0,-.13],[.12,0,-.13],[0,.29-i*.025,-.09],[0,0,.13]],[0,.09,-.045],[p.c,p.b,p.a]);}
 let neck=group(body,'neck crease',0,.22,.49);loft(neck,'folded neck',[[0,0,.23,.26],[.17,.29,.25,.35],[.30,.64,.24,.20]],[p.a,p.b,p.c],5);
 let head=group(neck,'dragon jaw hinge',0,.65,.34);a.head=head;loft(head,'angular dragon skull',[[-.22,0,.24,.24],[.12,.04,.33,.26],[.42,-.05,.22,.15],[.61,-.075,.12,.09]],[p.a,p.b,p.a,p.c],6);
 loft(head,'paper jaw',[[.00,-.15,.24,.075],[.36,-.15,.21,.073],[.61,-.11,.11,.039]],[p.c,p.b,p.d],4);
 for(let s of [-1,1]){let horn=group(head,'horn '+s,s*.21,.18,-.06);sheet(horn,'horn',[[-.1,0,.04],[.1,0,.04],[s*.14,.38,-.27]],[0,.13,.09],[p.d,p.b,p.c]);eye(head,s*.23,.065,.29,s,p,.075);let cheek=group(head,'gill fold',s*.17,0,-.08);sheet(cheek,'angular gill',[[s*.2,.15,-.1],[s*.26,.06,-.31],[s*.16,-.17,-.13],[s*.06,-.04,.12]],[s*.22,-.01,-.06],[p.c,p.b,p.a])}
 for(let s of [-1,1]){for(let z of [-.53,.46])a.legs.push(leg(root,'dragon leg '+s+' '+z,s*.32,h-.04,z,.42,.4,.16,p,z>0?-1:1));a.wings.push(wing(body,'dragon wing '+s,s*.32,.34,.22,s,p,false))}
 a.tail=tail(body,p,[0,0,-.78],1.65+rr()*.35,.23,7);return a
}
function makeCrane(root,p,rr){let a={root,legs:[],wings:[],tail:[],head:null,type:2,baseY:0};let h=1.25;let body=group(root,'crane body',0,h,0);a.body=body;
 loft(body,'crane paper body',[[-.66,.03,.09,.08],[-.32,0,.33,.23],[.17,0,.38,.29],[.45,.07,.19,.20]],[p.a,p.b,p.c,p.a],5);
 let neck=group(body,'neck bottom fold',0,.11,.32);let n1=loft(neck,'long folded neck',[[0,0,.17,.16],[.18,.26,.14,.19],[.1,.62,.09,.14]],[p.a,p.b,p.c],4);
 let n2=group(neck,'upper neck hinge',0,.59,.10);loft(n2,'upper neck',[[0,0,.095,.115],[.09,.41,.10,.12],[.14,.63,.11,.11]],[p.b,p.a,p.c],4);
 let head=group(n2,'crane head hinge',0,.59,.12);a.head=head;loft(head,'head',[[-.14,0,.115,.12],[.13,.02,.12,.10],[.23,-.01,.055,.052]],[p.b,p.a,p.c],5);
 loft(head,'paper beak',[[.12,-.015,.068,.052],[.5,-.04,.006,.008]],[p.d,p.c,p.b],4);
 for(let s of [-1,1]){eye(head,s*.084,.015,.095,s,p,.034);a.legs.push(leg(root,'crane leg '+s,s*.11,h-.12,-.03,.55,.57,.048,p,-1));a.wings.push(wing(body,'crane wing '+s,s*.23,.14,.14,s,p,true));}
 a.tail=tail(body,p,[0,.06,-.58],.6,.18,2);
 return a
}
function makeKnight(root,p,rr){let a={root,legs:[],wings:[],tail:[],head:null,arms:[],type:3,baseY:0};let h=.98;
 let torso=group(root,'knight torso',0,h,0);a.body=torso;let body=loft(torso,'folded chest plate',[[-.23,.5,.40,.30],[.04,.5,.47,.36],[.25,.49,.35,.30]],[p.a,p.b,p.c],6); // add vertical paper collar and breastplate
 loft(torso,'paper tunic',[[-.18,.14,.29,.26],[.15,.14,.29,.30]],[p.c,p.a,p.b],5);
 let crest=group(torso,'breastplate fold',0,.50,.27);sheet(crest,'raised breastplate',[[-.36,.24,-.05],[.36,.24,-.05],[.27,-.19,.01],[0,-.31,.04],[-.27,-.19,.01]],[0,.07,.16],[p.a,p.b,p.c,p.b,p.a]);
 let head=group(torso,'helmet hinge',0,1.0,0); a.head=head;loft(head,'folded helmet',[[-.24,.1,.22,.33],[.02,.12,.30,.35],[.23,.08,.23,.24]],[p.b,p.a,p.c,p.b],6);
 let face=group(head,'paper visor',0,.12,.23);sheet(face,'visor',[[-.22,.075,0],[.22,.075,0],[.15,-.15,.045],[0,-.22,.06],[-.15,-.15,.045]],[0,-.045,.105],[p.c,p.a,p.b]);sheet(face,'visor slit',[[-.18,.015,.045],[-.03,.002,.105],[.18,.015,.045],[.13,-.03,.055],[0,-.025,.109],[-.13,-.03,.055]],[0,-.012,.115],['#17262b','#313b3e']);
 for(let s of [-1,1]){a.legs.push(leg(root,'knight leg '+s,s*.16,h-.02,0,.47,.48,.135,p,1));let upper=group(torso,'arm '+s,s*.46,.72,0),lower=group(upper,'elbow crease '+s,0,-.41,0),wrist=group(lower,'wrist '+s,0,-.37,0);upper.rotation.z=s*.18;bar(upper,'folded arm',.41,.14,.13,[p.a,p.b,p.c]);bar(lower,'folded arm brace',.37,.11,.1,[p.a,p.c,p.b]);let shoulder=group(upper,'folded shoulder',0,.05,0);loft(shoulder,'shoulder folded shell',[[-.18,-.02,.18,.13],[.03,.02,.2,.19],[.16,-.02,.16,.12]],[p.b,p.a,p.c],5);
 if(s===1){let sword=group(wrist,'paper sword',0,-.07,.02);sword.rotation.x=-Math.PI*.4;bar(sword,'rolled paper hilt',.22,.045,.04,[p.c,p.d]);let blade=group(sword,'folded sword blade',0,-.19,0);
 sheet(blade,'stiff folded blade',[[-.10,0,0],[.10,0,0],[.075,-.69,0],[0,-.86,0],[-.075,-.69,0]],[0,-.36,.065],[p.d,p.b,p.a,p.b,p.d]);sheet(sword,'paper crossguard',[[-.21,-.19,0],[.21,-.19,0],[.16,-.24,.02],[-.16,-.24,.02]],[0,-.21,.06],[p.c,p.d,p.b]);}
 else{let shield=group(wrist,'folded shield',-.02,0,.18);sheet(shield,'folded paper shield',[[-.24,.24,0],[.24,.24,0],[.25,-.06,0],[0,-.39,0],[-.25,-.06,0]],[0,-.03,.14],[p.a,p.b,p.c,p.b,p.a]);}
 let plate=group(upper,'folded shoulder flap '+s,s*.075,-.085,.025);sheet(plate,'overlapping pauldron',[[-.18,.16,0],[.18,.16,0],[.22,-.11,.02],[0,-.24,.07],[-.18,-.11,.02]],[0,.015,.11],[p.a,p.b,p.c,p.a]);a.arms.push({upper,lower,s});}
 let cape=group(torso,'cape fold',0,.74,-.22);sheet(cape,'folded cape',[[-.30,0,0],[.30,0,0],[.42,-.9,-.16],[0,-.83,-.23],[-.43,-.9,-.16]],[0,-.34,-.16],[p.c,p.a,p.c,p.b,p.a]);a.cape=cape;return a
}
const creators=[makeFox,makeDragon,makeCrane,makeKnight],names=['Лис','Дракон','Журавль','Рыцарь'];
function disposeObject(o){o.traverse(n=>{if(n.geometry)n.geometry.dispose()})}
function regenerate(newSeed=seed){seed=newSeed>>>0;rng=random(seed);if(actor){motion?.physics?.dispose();scene.remove(actor.root);disposeObject(actor.root);releaseStock(actor.stock)}let g=new THREE.Group();g.name=names[family]+' / seed '+seed;scene.add(g);
 let pal=palettes[paletteIndex];const selectedStock=retainStock(paletteIndex,seed);buildingMaterial=selectedStock.material;actor=fitProfile?makeSketchVolume(g,fitProfile,buildingMaterial):creators[family](g,pal,rng);buildingMaterial=null;if(stocks[paletteIndex].clay)applyClay(actor,selectedStock.material);actor.stock=selectedStock;actor.isClay=!!stocks[paletteIndex].clay;phase=0;let size=1+(.5-rng())*.08;actor.root.scale.setScalar(size);if(actor.head&&!fitProfile)actor.head.scale.setScalar(.93+rng()*.14);
 actor.bodyRest=actor.body?.position.clone();motion=newMotion(actor);if(rigidReady){
 const transforms=[];actor.root.traverse(n=>transforms.push([n,n.position.clone(),n.quaternion.clone()]));
 let trial=newMotion(actor,true);for(let i=0;i<83;i++)advanceMotion(actor,trial,1/120,'attack',fold);
 let strike=strikePoint(actor);for(let [n,p,q] of transforms){n.position.copy(p);n.quaternion.copy(q)}actor.root.updateMatrixWorld(true);
 motion=newMotion(actor);motion.physics=new PaperPhysics(actor,motion,scene,selectedStock.material);motion.physics.setStrike(strike);actor.strikeLocal=strike;
 }advanceMotion(actor,motion,1/120,mode,fold);
 $('seed').textContent=String(seed);$('speciesName').textContent=fitProfile?'Герой эскиза':names[family];$('colorName').textContent=pal.name;$('stockSelect').value=String(paletteIndex);let mini=document.createElement('canvas');mini.width=mini.height=96;mini.getContext('2d').drawImage(selectedStock.canvas,0,0,96,96);$('paperPreview').style.backgroundImage='url('+mini.toDataURL()+')';$('paperPreview').style.backgroundSize='cover';document.querySelectorAll('[data-family]').forEach(b=>b.classList.toggle('active',!fitProfile&&Number(b.dataset.family)===family));$('fly').disabled=!(actor.wings.length);$('sample').classList.toggle('active',!!fitProfile);$('sideLabel').hidden=!fitProfile;$('sheet').disabled=!!stocks[paletteIndex].clay;
}
// Paper diorama
rng=random(8933);
const ground=new THREE.Group();scene.add(ground);let n=40,pts=[],tri=[],cols=[];for(let j=0;j<3;j++){let r=[.0,2.5,4.65][j],y=[-.048,-.048,-.21][j];for(let i=0;i<n;i++){let a=i*TAU/n;let rad=r*(.96+rng()*.08);pts.push([Math.cos(a)*rad,y+(j===2?(.5-rng())*.045:0),Math.sin(a)*rad]);}}for(let i=0;i<n;i++){let k=(i+1)%n;tri.push([i,n+i,n+k],[i,n+k,k],[n+i,2*n+i,2*n+k],[n+i,2*n+k,n+k]);}mesh(ground,'paper island',pts,tri,['#9e9d91','#a6a396','#a3a095','#aaa79a','#a19f93'],false);
for(let j=0;j<3;j++){let y=-.22-j*.11;let q=[],tt=[];for(let i=0;i<n;i++){let a=i*TAU/n;let r=4.61*(.95+rng()*.06);q.push([Math.cos(a)*r,y,Math.sin(a)*r],[Math.cos(a)*(r-.052),y-.12,Math.sin(a)*(r-.052)])}for(let i=0;i<n;i++){let k=(i+1)%n;tt.push([i*2,k*2,k*2+1],[i*2,k*2+1,i*2+1])}mesh(ground,'laminated island edge',q,tt,['#a29d91','#b9ae99','#c7bda9','#a9a298'],false)}
const cv=document.createElement('canvas');cv.width=cv.height=128;let ctx=cv.getContext('2d'),gr=ctx.createRadialGradient(64,64,0,64,64,63);gr.addColorStop(0,'rgba(15,24,24,.40)');gr.addColorStop(.45,'rgba(15,24,24,.22)');gr.addColorStop(1,'rgba(15,24,24,0)');ctx.fillStyle=gr;ctx.fillRect(0,0,128,128);let shadow=new THREE.Mesh(new THREE.PlaneGeometry(3.9,2.85),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(cv),transparent:true,depthWrite:false}));shadow.rotation.x=-Math.PI/2;shadow.position.set(0,-.031,0);scene.add(shadow);
let floor=new THREE.Mesh(new THREE.PlaneGeometry(120,120),new THREE.MeshStandardMaterial({color:'#223337',roughness:1}));floor.rotation.x=-Math.PI/2;floor.position.y=-.62;floor.receiveShadow=true;scene.add(floor);
function shard(parent,x,y,z,w,h,dep,p){let g=group(parent,'paper mountain',x,y,z);g.rotation.y=rng()*TAU;sheet(g,'broken fold',[[-w,0,0],[0,h,-dep*.4],[w,0,0],[w*.65,0,-dep],[-w*.6,0,-dep]],[w*.10,h*.44,-dep*.27],p,false);return g}
for(let i=0;i<21;i++){let a=i*TAU/31+.19*(rng()-.5),r=13+rng()*12;let x=Math.cos(a)*r,z=Math.sin(a)*r;shard(scene,x,-.58,z,1.8+rng()*3,1.5+rng()*5,3+rng()*2,['#728187','#829093','#7a888a','#68787c']);}
function grass(x,z,h,c){let g=group(ground,'paper reed',x,-.10,z);g.rotation.y=rng()*TAU;for(let j=0;j<4;j++){let dx=(rng()-.5)*.25,dz=(rng()-.5)*.22;let pp=group(g,'reed fold',dx,0,dz);pp.rotation.y=rng()*TAU;let ht=h*(.5+rng());sheet(pp,'blade',[[-.026,0,0],[.04,0,0],[(rng()-.5)*.16,ht,.075]],[0,ht*.44,.025],[c,'#a6b4a1','#6a8577'],false)}return g}
const grassList=[];for(let i=0;i<42;i++){let a=rng()*TAU,r=2.48+rng()*1.8;grassList.push(grass(Math.cos(a)*r,Math.sin(a)*r,.12+rng()*.24,['#bfc5b6','#d5cab0','#aebfbd'][i%3]))}
function tree(x,z,h){let g=group(ground,'paper tree',x,-.1,z);let trunk=loft(g,'trunk',[[0,0,.15,.12],[h*.45,0,.1,.09],[h,0,.026,.026]],['#d6cbb5','#e1d6be','#ccc2b1'],4);trunk.rotation.x=-Math.PI/2;for(let i=0;i<4;i++){let leaf=group(g,'pleated canopy',0,h*.46+i*h*.15,0);leaf.rotation.y=i*.73;let radius=h*(.41-i*.07);let p=[],t=[];for(let j=0;j<8;j++){let a=j*TAU/8;let r=radius*(j%2===0?1:.78);p.push([Math.cos(a)*r,0,Math.sin(a)*r]);}p.push([0,h*.38,0]);for(let j=0;j<8;j++)t.push([j,(j+1)%8,8]);mesh(leaf,'pleated cone',p,t,['#d0d9d3','#e2e8dc','#becdc9','#d5d9cb']);}return g}
const trees=[tree(-3.65,-2.5,2.27),tree(3.48,-2.18,1.72),tree(-2.95,-3.34,1.38)];for(let g of grassList)g.traverse(n=>{if(n.isMesh)n.castShadow=false});ground.traverse(n=>{if(n.isMesh&&!n.name.includes('canopy')&&!n.name.includes('cone'))n.castShadow=false});
for(let i=0;i<13;i++){let a=rng()*TAU,r=3+rng()*1.3;shard(ground,Math.cos(a)*r,-.08,Math.sin(a)*r,.13+rng()*.25,.1+rng()*.36,.25,['#c9d0c5','#bbbcb0','#dad5ca']);}
// Floating paper fibers
const N=48, dp=new Float32Array(N*3),ph=[];for(let i=0;i<N;i++){dp[i*3]=(rng()-.5)*12;dp[i*3+1]=rng()*6;dp[i*3+2]=(rng()-.5)*10;ph.push(rng()*TAU)}let dgeo=new THREE.BufferGeometry();dgeo.setAttribute('position',new THREE.BufferAttribute(dp,3));let dust=new THREE.Points(dgeo,new THREE.PointsMaterial({color:'#ead5ac',size:.022,transparent:true,opacity:.52,depthWrite:false}));scene.add(dust);
let yaw=.58,pitch=.29,dist=6.3,panX=0,panZ=0,zoomTarget=6.3;const canvas=renderer.domElement;
function cam(){let targetY=fitProfile?.72:family===2?.94:family===3?.84:.73;let target=V(panX,targetY,panZ);let effective=dist*Math.max(1,.77/camera.aspect);camera.position.set(panX+effective*Math.sin(yaw)*Math.cos(pitch),targetY+effective*Math.sin(pitch),panZ+effective*Math.cos(yaw)*Math.cos(pitch));camera.lookAt(target)}
const pointers=new Map();canvas.addEventListener('pointerdown',e=>{pointers.set(e.pointerId,[e.clientX,e.clientY]);canvas.setPointerCapture(e.pointerId)});canvas.addEventListener('pointerup',e=>pointers.delete(e.pointerId));canvas.addEventListener('pointercancel',e=>pointers.delete(e.pointerId));canvas.addEventListener('pointermove',e=>{if(!pointers.has(e.pointerId))return;let prev=pointers.get(e.pointerId);if(pointers.size===2){let other=[...pointers.entries()].find(([k])=>k!==e.pointerId)[1];let old=Math.hypot(prev[0]-other[0],prev[1]-other[1]),now=Math.hypot(e.clientX-other[0],e.clientY-other[1]);zoomTarget=THREE.MathUtils.clamp(zoomTarget-(now-old)*.025,1.9,13)}else{yaw-=(e.clientX-prev[0])*.008;pitch=THREE.MathUtils.clamp(pitch+(e.clientY-prev[1])*.006,-.03,1.05)}pointers.set(e.pointerId,[e.clientX,e.clientY])});canvas.addEventListener('wheel',e=>{e.preventDefault();zoomTarget=THREE.MathUtils.clamp(zoomTarget+e.deltaY*.008,1.9,13)},{passive:false});
function resize(){let rect=$('viewport').getBoundingClientRect();renderer.setSize(rect.width,rect.height,false);camera.aspect=rect.width/rect.height;if(rect.height>500){const shift=Math.round(Math.min(rect.height*.065,$('panel').offsetHeight*.18));camera.setViewOffset(rect.width,rect.height,0,shift,rect.width,rect.height)}else camera.clearViewOffset();camera.updateProjectionMatrix();cam()}window.addEventListener('resize',resize);
let sheetView=false,wingStudy=null;
function updateMode(m){if(m==='fly'&&actor&&!actor.wings.length)m='idle';mode=m;document.querySelectorAll('[data-mode]').forEach(n=>n.classList.toggle('active',n.dataset.mode===m));}
document.querySelectorAll('[data-family]').forEach(b=>b.onclick=()=>{family=Number(b.dataset.family);if(mode==='fly'&&family!==1&&family!==2)updateMode('idle');fitProfile=null;$('sketchName').textContent='Эскиз';$('sketchThumb').hidden=true;regenerate(seed);zoomTarget=family===2?7.0:family===1?6.9:6.3;});
$('stockSelect').onchange=e=>{const wasSheet=sheetView;if(wasSheet)$('sheet').click();paletteIndex=Number(e.target.value);regenerate(seed);if(wasSheet&&!stocks[paletteIndex].clay)$('sheet').click()};
for(let i=0;i<stocks.length;i++){let op=document.createElement('option');op.value=String(i);op.textContent=stocks[i].name;$('stockSelect').append(op)}
document.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>updateMode(b.dataset.mode));
$('variation').onclick=()=>regenerate((seed+Math.floor(Math.random()*1000000)+1)>>>0);
async function loadSketch(file){let label=$('sketchName'),old=fitProfile;label.textContent='Читаю…';try{let next=await analyzeSketch(file,3);fitProfile=next;family=3;zoomTarget=6.7;if(mode==='fly')updateMode('idle');regenerate(seed);$('sketchThumb').src=next.image;$('sketchThumb').hidden=false;label.textContent='По эскизу';$('sketchHint').textContent='Контур → объём, складки, суставы';setTimeout(()=>$('sketchHint').textContent='',2600)}catch(err){fitProfile=old;label.textContent=old?'По эскизу':'Эскиз';$('sketchHint').textContent=String(err.message);regenerate(seed);setTimeout(()=>$('sketchHint').textContent='',3800)}}
$('sideFile').onchange=async e=>{let file=e.target.files?.[0];if(file&&fitProfile){try{const side=await analyzeSketch(file,3);fitProfile.sideVolume=side.volume;regenerate(seed);$('sketchHint').textContent='Глубина восстановлена по виду сбоку';setTimeout(()=>$('sketchHint').textContent='',2800)}catch(err){$('sketchHint').textContent=String(err.message)}}e.target.value=''};
$('sketchFile').onchange=async e=>{let file=e.target.files?.[0];if(file)await loadSketch(file);e.target.value=''};
$('sample').onclick=async()=>{let c=document.createElement('canvas');c.width=300;c.height=340;let g=c.getContext('2d');g.fillStyle='#faf9f5';g.fillRect(0,0,300,340);g.fillStyle='#283136';g.beginPath();
const p=[[150,29],[123,40],[91,12],[93,55],[104,80],[87,91],[63,86],[37,102],[25,138],[42,146],[59,128],[47,177],[56,218],[78,223],[89,202],[89,169],[108,162],[102,204],[86,242],[107,248],[105,286],[89,320],[129,320],[142,282],[148,254],[158,254],[170,285],[178,320],[215,319],[201,288],[195,247],[217,237],[195,199],[193,158],[211,177],[229,220],[251,212],[248,184],[234,139],[257,143],[274,115],[252,92],[222,89],[194,91],[185,79],[190,54],[204,14],[172,39]];p.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.fill();c.toBlob(b=>loadSketch(b),'image/png')};
$('fold').oninput=e=>{fold=Number(e.target.value)/100;$('foldValue').textContent=e.target.value+'%'};
$('pause').onclick=()=>{playing=!playing;$('pause').textContent=playing?'Ⅱ':'▶';$('pause').setAttribute('aria-label',playing?'Пауза':'Продолжить')};
$('reset').onclick=()=>{yaw=.58;pitch=.29;zoomTarget=family===2?7:family===1?6.9:6.3;};
function download(bytes,name,type){const u=URL.createObjectURL(new Blob([bytes],{type}));let a=document.createElement('a');a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),4000)}
function clipFor(a,m){let list=[];a.root.traverse(n=>{if(n.isGroup||n.isBone)list.push(n)});let duration=m==='idle'?3:m==='walk'?3.24:m==='run'?2.96:m==='jump'?2.4:m==='attack'?2.05:3.25,frames=Math.ceil(duration*24)+1,times=Array.from({length:frames},(_,i)=>i*duration/(frames-1));let qs=list.map(()=>[]),ps=list.map(()=>[]),s=newMotion(a,true);if(rigidReady){s.physics=new PaperPhysics(a,s,m==='attack'?new THREE.Scene():null,a.stock.material);if(m==='attack'&&a.strikeLocal)s.physics.setStrike(a.strikeLocal);}let t0=0;advanceMotion(a,s,1/120,m,fold);
 for(let t of times){while(t0<t-1e-6){let step=Math.min(1/120,t-t0);advanceMotion(a,s,step,m,fold);t0+=step}for(let i=0;i<list.length;i++){let n=list[i],q=n.quaternion,arr=qs[i];let sign=arr.length&&q.x*arr[arr.length-4]+q.y*arr[arr.length-3]+q.z*arr[arr.length-2]+q.w*arr[arr.length-1]<0?-1:1;arr.push(q.x*sign,q.y*sign,q.z*sign,q.w*sign);ps[i].push(n.position.x,n.position.y,n.position.z)}}let tracks=[];let varies=(arr,n)=>arr.some((v,k)=>Math.abs(v-arr[k%n])>1e-5);
 for(let i=0;i<list.length;i++){if(varies(qs[i],4))tracks.push(new THREE.QuaternionKeyframeTrack(list[i].uuid+'.quaternion',times,qs[i]));if(varies(ps[i],3))tracks.push(new THREE.VectorKeyframeTrack(list[i].uuid+'.position',times,ps[i]));}
 s.physics?.dispose();return new THREE.AnimationClip(m,duration,tracks).optimize();
}
async function exportCharacter(a){
 const states=['idle','walk','run','jump','attack'];if(a.wings.length)states.push('fly');
 const transforms=[];a.root.traverse(n=>transforms.push([n,n.position.clone(),n.quaternion.clone(),n.scale.clone()]));
 const reset=()=>{for(const [n,p,q,sc] of transforms){n.position.copy(p);n.quaternion.copy(q);n.scale.copy(sc)}a.root.updateMatrixWorld(true)};
 let restore=()=>{};
 try{const clips=states.map(m=>{reset();return clipFor(a,m)});reset();restore=await bakePortablePaper(a.root,a.stock);
 return await new GLTFExporter().parseAsync(a.root,{binary:true,animations:clips,onlyVisible:false,maxTextureSize:2048});}
 finally{restore();reset();}
}
$('export').onclick=async()=>{let b=$('export'),controls=[...document.querySelectorAll('button,input,select')].map(n=>[n,n.disabled]);for(const [n] of controls)n.disabled=true;b.textContent='…';const wasPlaying=playing;playing=false;
 try{const result=await exportCharacter(actor);download(result,'Origami-'+(fitProfile?'Sketch':names[family])+'-'+seed+'.glb','model/gltf-binary');b.textContent='GLB ✓'}catch(e){console.error(e);b.textContent='GLB !'}finally{playing=wasPlaying;for(const [n,d] of controls)n.disabled=d;setTimeout(()=>b.textContent='GLB ↓',1800)}};
$('sheet').onclick=()=>{sheetView=!sheetView;actor.root.visible=!sheetView;$('sheet').classList.toggle('active',sheetView);if(sheetView){wingStudy=group(scene,'Crease study',-.95,.95,0);wingStudy.rotation.y=-.36;wingStudy.rotation.x=.13;wingStudy.userData.stock=retainStock(paletteIndex,seed);buildingMaterial=wingStudy.userData.stock.material;wingStudy.userData.wing=wing(wingStudy,'planar crease module',0,0,0,1,palettes[paletteIndex],true);buildingMaterial=null;wingStudy.scale.setScalar(1.4);zoomTarget=5.3;}else{if(wingStudy){scene.remove(wingStudy);disposeObject(wingStudy);releaseStock(wingStudy.userData.stock);wingStudy=null;}zoomTarget=family===2?7:family===1?6.9:6.3;}};
$('foldExport').onclick=()=>download(foldFile(),'Origami-Wing.fold','application/json');
// Contact shadows and visible paper flecks are driven from the world-space feet.
const footShadows=Array.from({length:4},()=>{let m=new THREE.Mesh(new THREE.PlaneGeometry(.48,.60),new THREE.MeshBasicMaterial({map:shadow.material.map,transparent:true,depthWrite:false,opacity:.9}));m.rotation.x=-Math.PI/2;m.position.y=-.037;scene.add(m);return m;});
let P=96,partData=Array.from({length:P},()=>({x:0,y:-3,z:0,vx:0,vy:0,vz:0,life:0})),pArray=new Float32Array(P*3),colorArr=new Float32Array(P*3);let pg=new THREE.BufferGeometry();pg.setAttribute('position',new THREE.BufferAttribute(pArray,3));pg.setAttribute('color',new THREE.BufferAttribute(colorArr,3));let flecks=new THREE.Points(pg,new THREE.PointsMaterial({size:.030,vertexColors:true,transparent:true,opacity:.92,depthWrite:false}));scene.add(flecks);let partCursor=0,lastContact=[];
function emitFoot(pt,n,impact){for(let j=0;j<n;j++){let p=partData[partCursor++%P],a=Math.random()*TAU,r=Math.random()*.2;p.x=pt.x+Math.cos(a)*r;p.z=pt.z+Math.sin(a)*r;p.y=Math.max(-.021,pt.y||0);p.vx=Math.cos(a)*(.15+Math.random()*.45)*impact;p.vz=Math.sin(a)*(.15+Math.random()*.45)*impact;p.vy=.22+Math.random()*.65*impact;p.life=.22+Math.random()*.42}}
let lastMotion=motion,prev=performance.now(),acc=0,lastHits=0;
function frame(now){requestAnimationFrame(frame);let dt=Math.min(.065,(now-prev)/1000);prev=now;if(!actor||!motion)return;dist+=(zoomTarget-dist)*Math.min(1,dt*7);
 if(playing&&!sheetView){if(lastMotion!==motion){lastContact=motion.contacts.map(c=>c.planted);lastMotion=motion;lastHits=0;acc=0}acc+=dt;while(acc>=1/120){advanceMotion(actor,motion,1/120,mode,fold);acc-=1/120;}for(let i=0;i<motion.contacts.length;i++){let c=motion.contacts[i];if(c.planted&&!lastContact[i]){let weight=clamp01((c.load||0)/(motion.mass*9.81));emitFoot(c.target,3+Math.round(weight*13),.48+weight*1.25);}lastContact[i]=c.planted;}let hit=motion.physics?.hits||0;if(hit>lastHits&&motion.hitPosition){emitFoot(motion.hitPosition,Math.min(25,5+Math.round(motion.hitImpulse)),Math.min(2.8,.5+motion.hitImpulse*.09));}lastHits=hit;}
 actor.root.visible=!sheetView;
 if(wingStudy){let w=wingStudy.userData.wing;w.mid.rotation.z=-.59*fold;w.tip.rotation.z=.49*fold;}
 const wantedX=sheetView?0:motion.x,wantedZ=sheetView?0:motion.z;panX+=(wantedX-panX)*Math.min(1,dt*4);panZ+=(wantedZ-panZ)*Math.min(1,dt*4);
 shadow.position.x=motion.x;shadow.position.z=motion.z;shadow.material.opacity=sheetView?0:clamp01(.86-Math.max(0,motion.y)*.45);
 for(let i=0;i<footShadows.length;i++){let sh=footShadows[i],c=motion.contacts[i];sh.visible=Boolean(c)&&!sheetView;if(c){sh.position.x=c.target.x;sh.position.z=c.target.z;sh.material.opacity=c.planted?.88:.18;}}
 for(let i=0;i<P;i++){let p=partData[i];if(p.life>0&&playing){p.life-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;p.vy-=3.2*dt;if(p.y<-.045){p.y=-.045;p.life=0}}pArray[i*3]=p.x;pArray[i*3+1]=p.life>0?p.y:-3;pArray[i*3+2]=p.z;let c=clamp01(p.life*4);colorArr[i*3]=c*.87;colorArr[i*3+1]=c*.79;colorArr[i*3+2]=c*.64}pg.attributes.position.needsUpdate=true;pg.attributes.color.needsUpdate=true;
 trees.forEach((t,i)=>t.rotation.z=.009*Math.sin(now*.0006+i));grassList.forEach((t,i)=>t.rotation.x=.04*Math.sin(now*.0015+i*.7));for(let i=0;i<N;i++){dp[i*3]+=.035*dt;dp[i*3+1]+=.02*Math.sin(now*.001+ph[i])*dt;if(dp[i*3]>6)dp[i*3]=-6;}dgeo.attributes.position.needsUpdate=true;cam();renderer.render(scene,camera)}
function clamp01(x){return Math.min(1,Math.max(0,x))}
family=3;paletteIndex=0;
if(new URLSearchParams(location.search).has('paperQA'))window.__origamiPaperQA=()=>{const meshes=[];if(actor)actor.root.traverse(n=>{if(n.isMesh){const p=n.geometry.attributes.position,w=n.geometry.attributes._origamiWear,uv=n.geometry.attributes.uv;meshes.push({name:n.name,verts:p?.count||0,wearVerts:w?.count||0,uvVerts:uv?.count||0,wearMaterial:n.material.customProgramCacheKey()==='meta-origami-actual-edge-wear-r3',skin:!!n.isSkinnedMesh,normalMap:!!n.material.normalMap})}});return{ready:!!actor,stock:stocks[paletteIndex]?.name,stockCount:stocks.length,seed,family,mode,playing,rigidReady,photoReady:notebookPhotoReady(),referenceReady:referenceReady(),clay:!!actor?.isClay,wearOff:new URLSearchParams(location.search).has('wear-off'),meshes,fold,drawCalls:renderer.info.render.calls,triangles:renderer.info.render.triangles,motion:motion?{x:motion.x,y:motion.y,z:motion.z,v:motion.v,age:motion.age,action:motion.action,force:motion.actualReaction,hitImpulse:motion.hitImpulse||0,hits:motion.physics?.hits||0,contacts:motion.contacts.map((c,i)=>({planted:c.planted,load:c.load||0,error:actor.legs[i].ankleError||0,target:c.target.toArray()}))}:null};};
if(new URLSearchParams(location.search).has('paperQA'))window.__origamiStep=(m,n=1)=>{playing=false;updateMode(m);let result=[];for(let i=0;i<n;i++){advanceMotion(actor,motion,1/120,mode,fold);if(i%6===0)result.push({x:motion.x,y:motion.y,z:motion.z,v:motion.v,age:motion.age,action:motion.action,hits:motion.physics?.hits||0,hitImpulse:motion.hitImpulse||0,force:motion.actualReaction,contacts:motion.contacts.map((c,j)=>({planted:c.planted,error:actor.legs[j].ankleError||0,load:c.load||0}))})}cam();renderer.render(scene,camera);return result};
Promise.all([initRigidPhysics(),prepareNotebookPhoto(),preparePaperReferences()]).then(([,photoReady,refs])=>{rigidReady=true;if(!refs)$('sketchHint').textContent='Эталонная бумага недоступна; процедурная замена';regenerate();resize();requestAnimationFrame(frame)}).catch(err=>{$('sketchHint').textContent='Rapier недоступен: '+err.message;regenerate();resize();requestAnimationFrame(frame)});
