// Real ASCII v0.4.0. Original multi-mast coastal schooner with closed hull and independent crew joints.
const shipMesh=[],shipCloth=[],shipCrew=[],shipRudder=[],shipFlag=[];
function makeSchooner(){
 const saved=mesh; mesh=shipMesh;
 // Longitudinal stations: keel, waterline, sheer, inner gunwale. Raised bow and stern.
 const stations=[[-3.85,.035,.28],[-3.48,.70,.14],[-2.85,1.13,.04],[-1.8,1.37,0],[-.55,1.46,0],[.75,1.43,0],[1.9,1.22,.03],[2.85,.83,.12],[3.55,.37,.28],[3.96,.025,.47]];
 const profiles=[[-.48,.10],[-.31,.48],[-.04,.81],[.18,.96],[.40,1],[.63,1.02],[.82,1.00],[.95,.98]];
 function hull(s,j,side){let [x,w,raise]=s,[y,r]=profiles[j];return [x,y+raise*(.5+.5*(j/7)),side*w*r]}
 const deck=(s)=>.82+s[2]*.9;
 for(let i=0;i<stations.length-1;i++){let a=stations[i],b=stations[i+1];for(let side of [-1,1]){for(let j=0;j<profiles.length-1;j++){quad(hull(a,j,side),hull(b,j,side),hull(b,j+1,side),hull(a,j+1,side),j<2?'keel':j===4?'shipStripe':j===6?'shipOakLight':'shipOak');if(j>=2)limb(hull(a,j,side),hull(b,j,side),.019,.019,'keel')}
 let u=hull(a,7,side),v=hull(b,7,side),U=[a[0],deck(a),side*a[1]*.87],V=[b[0],deck(b),side*b[1]*.87];quad(u,v,V,U,'shipOakLight');limb(u,v,.044,.044,'shipOakLight');
 // Deck planking follows curved sheer; inner bilge not visible under deck.
 }for(let j=0;j<10;j++){let u=-.87+j*.174,v=u+.164;quad([a[0],deck(a),u*a[1]],[b[0],deck(b),u*b[1]],[b[0],deck(b),v*b[1]],[a[0],deck(a),v*a[1]],j%3===0?'deckGold':'shipOakLight');quad([a[0],deck(a)-.006,v*a[1]],[b[0],deck(b)-.006,v*b[1]],[b[0],deck(b)-.006,(v+.01)*b[1]],[a[0],deck(a)-.006,(v+.01)*a[1]],'keel')}
 quad(hull(a,0,-1),hull(b,0,-1),hull(b,0,1),hull(a,0,1),'keel');}
 // Close the terminal hull cross-sections.
 for(let station of [stations[0],stations.at(-1)])for(let j=0;j<profiles.length-1;j++)quad(hull(station,j,-1),hull(station,j,1),hull(station,j+1,1),hull(station,j+1,-1),'shipOak');
 // Stem, sternpost and keel spine.
 for(let i=0;i<stations.length-1;i++){let a=stations[i],b=stations[i+1];limb([a[0],-.49+a[2]*.5,0],[b[0],-.49+b[2]*.5,0],.07,.07,'keel')}
 limb([3.45,-.05,0],[4.12,1.46,0],.09,.055,'shipOakLight');limb([-3.8,-.4,0],[-3.85,1.31,0],.085,.06,'keel');
 // Rail stanchions and long curved handrails, with open gate amidships.
 for(let side of [-1,1])for(let i=1;i<stations.length-2;i++){let a=stations[i],b=stations[i+1],A=[a[0],deck(a)+.34,side*a[1]*.94],B=[b[0],deck(b)+.34,side*b[1]*.94];limb([A[0],deck(a),A[2]],A,.045,.036,'shipOakLight');if(i!==4)limb(A,B,.045,.045,'shipOakLight');}
 // Raised aft steering deck, bench, cargo hatch and lashed cargo.
 box(-2.68,.86,0,1.16,.15,1.52,'deckGold');box(-1.88,.85,.59,.64,.32,.44,'shipOak');box(-1.88,1.17,.59,.70,.10,.53,'deckGold');
 box(.28,.83,.34,1.06,.15,.87,'keel');for(let i=0;i<6;i++)box(-.13+i*.165,1,.34,.145,.055,.79,'deckGold');
 for(let [x,z,s] of [[1.75,.45,.43],[2.22,.54,.34]]){box(x,.85,z,s,s*.8,s,'shipOakLight');for(let dx of [-.32,.32])box(x+dx*s,.85+s*.8,z,.045,.035,s+.04,'keel');for(let dz of [-.45,.45])box(x,.85,z+dz*s,s,.045,.05,'keel')}
 // Two real masts, stays, gaffs, spreaders, bowsprit, standing rigging.
 const masts=[{x:-1.20,h:5.30,len:2.34,base:1.52,top:4.74,kind:0},{x:1.20,h:4.28,len:1.87,base:1.45,top:3.82,kind:1}];
 for(let q of masts){let {x,h,len,base,top}=q;limb([x,.8,0],[x,h,0],.077,.038,'shipOakLight');limb([x-.06,base,0],[x-len,base+.05,0],.045,.034,'shipOakLight');limb([x,top,0],[x-len*.66,top-.48,0],.037,.025,'shipOakLight');limb([x,.94,-.29],[x,.94,.29],.09,.09,'keel');for(let side of [-1,1]){limb([x,h-.34,0],[x-.67,.91,side*1.17],.014,.014,'rope');limb([x,h-.64,0],[x+.60,.91,side*1.05],.014,.014,'rope');}
 // Thick double-sided, curved sail; cloth surfaces use a seam-aware red/ivory palette.
 function cloth(u,v,side){let width=len*(1-.34*v);return [x-u*width,base+v*(top-base-.48*u),side*.012+.27*Math.sin(Math.PI*u)*Math.sin(Math.PI*v)];}
 mesh=shipCloth;for(let j=0;j<10;j++)for(let i=0;i<9;i++){let u=i/9,U=(i+1)/9,v=j/10,V=(j+1)/10;let m=(i===0||i===8||j===0||j===9)?'sailDark':((q.kind===0?j<3||j>=7:i>=3&&i<=5)?'ivorySail':'sail');for(let side of [-1,1])quad(cloth(u,v,side),cloth(U,v,side),cloth(U,V,side),cloth(u,V,side),m)}for(let j=0;j<10;j++)for(let u of [0,1])quad(cloth(u,j/10,-1),cloth(u,j/10,1),cloth(u,(j+1)/10,1),cloth(u,(j+1)/10,-1),'sailDark');mesh=shipMesh;
 limb([x-len,base+.05,0],[x-len*.85,.98,-.75],.012,.012,'rope');limb([x-len*.66,top-.48,0],[x,h-.04,0],.014,.014,'rope');}
 limb([1.2,4.05,0],[4.22,1.37,0],.018,.018,'rope');limb([-1.2,5.07,0],[1.2,4.15,0],.017,.017,'rope');limb([3.12,1.12,0],[4.54,1.66,0],.085,.033,'shipOakLight');
 // Small triangular headsail with curved cloth, divided into panels.
 mesh=shipCloth;function jib(u,v,side){return [1.26+2.96*u*(1-v),1.47+2.63*v,side*.012+.18*Math.sin(Math.PI*u)*Math.sin(Math.PI*v)];}for(let i=0;i<9;i++)for(let j=0;j<9;j++)for(let side of [-1,1])quad(jib(i/9,j/9,side),jib((i+1)/9,j/9,side),jib((i+1)/9,(j+1)/9,side),jib(i/9,(j+1)/9,side),i<2?'sail':'ivorySail');
 // Stern flag, its leading edge stays attached to mast.
 mesh=shipFlag;for(let i=0;i<8;i++)for(let j=0;j<3;j++){let u=i/8,U=(i+1)/8,v=j/3,V=(j+1)/3;const pt=(a,b)=>[-1.2-a*.83,5.25-b*.32,0.015];quad(pt(u,v),pt(U,v),pt(U,V),pt(u,V),j===1?'ivorySail':'sail')}
 // Tiller and rudder rotate as a rigid linked unit around stern axis.
 mesh=shipRudder;limb([-3.65,-.72,0],[-3.65,1.83,0],.07,.052,'keel');let rud=[[-3.65,-.7,-.055],[-4.10,-.68,-.055],[-4.23,.30,-.055],[-3.65,.41,-.055]];quad(...rud,'shipOak');quad(...rud.map(p=>[p[0],p[1],.055]),'shipOak');for(let i=0;i<4;i++){let a=rud[i],b=rud[(i+1)%4];quad(a,b,[b[0],b[1],.055],[a[0],a[1],.055],'keel')}limb([-3.65,1.83,0],[-2.51,1.83,0],.055,.045,'shipOakLight');
 mesh=saved;
}
makeSchooner();
// Crew: separate rigid body, head, arms. Feet remain planted, hands track actual rope/tiller sockets.
function makeCrewModel(coat){let saved=mesh,body=[],head=[],arm=[],fore=[];mesh=body;
 for(let side of [-1,1]){ell(.10,.07,side*.13,.19,.08,.11,'keel',7);limb([0,.12,side*.13],[-.035,.47,side*.13],.087,.105,'trousers');limb([-.035,.47,side*.13],[0,.80,side*.12],.105,.11,'trousers')}
 // Tailored jacket with waist, shoulder contours, belt and collar.
 rings([[.71,.16,.17],[.79,.19,.20],[.99,.17,.18],[1.22,.20,.245],[1.32,.12,.14]].map(([y,rx,rz])=>Array.from({length:8},(_,i)=>[rx*Math.cos(i*Math.PI/4),y,rz*Math.sin(i*Math.PI/4)])),coat);
 box(.02,.85,0,.35,.075,.40,'keel');box(.195,.855,0,.035,.055,.09,'brass');limb([.178,.94,0],[.16,1.23,0],.024,.026,'ivorySail');
 mesh=head;ell(0,1.46,0,.127,.17,.135,'skin',8);ell(-.035,1.56,0,.145,.087,.15,'hair',8);ell(-.09,1.46,0,.07,.11,.135,'hair',7);ell(.115,1.445,0,.045,.035,.04,'skin',6);limb([0,1.28,0],[0,1.35,0],.065,.072,'skin');
 // Normalized rigid segments; transform from y=0..1 into exact-length IK bones.
 mesh=arm;limb([0,0,0],[0,.88,0],.082,.057,coat);ell(0,.91,0,.059,.10,.06,coat,6);
 mesh=fore;limb([0,0,0],[0,.72,0],.056,.043,coat);limb([0,.66,0],[0,.82,0],.06,.055,'ivorySail');ell(0,.91,0,.05,.115,.044,'skin',7);mesh=saved;return {body,head,arm,fore};}
const captain=makeCrewModel('hero'),deckhand=makeCrewModel('crewRed'),lookout=makeCrewModel('crewGreen');
const runningRope=[];{let saved=mesh;mesh=runningRope;limb([0,0,0],[0,1,0],.013,.013,'rope');mesh=saved;}
function rotateY(p,a){return [p[0]*Math.cos(a)-p[2]*Math.sin(a),p[1],p[0]*Math.sin(a)+p[2]*Math.cos(a)]}
function boneTransform(a,b,p){let d=unit(sub(b,a)),u=unit(cross(d,Math.abs(d[1])>.94?[1,0,0]:[0,1,0])),v=cross(d,u);return add(a,add(mul(d,p[1]*Math.hypot(...sub(b,a))),add(mul(u,p[0]),mul(v,p[2]))))}
function solveArm(a,target,side){const L1=.31,L2=.30,delta=sub(target,a),d=clamp(Math.hypot(...delta),.08,L1+L2-.006),dir=unit(delta),b=add(a,mul(dir,d)),k=(L1*L1-L2*L2+d*d)/(2*d),off=Math.sqrt(Math.max(0,L1*L1-k*k)),pref=[0,-1,side*.45],axis=unit(sub(pref,mul(dir,dot(pref,dir))));return [add(a,add(mul(dir,k),mul(axis,off))),b]}
function drawCrew(model,root,yaw,phase,targets,shipTF){let breathe=.012*Math.sin(phase),world=p=>add(root,rotateY(p,yaw));let bodyTF=p=>shipTF(world([p[0]+breathe*Math.max(0,p[1]-.8),p[1],p[2]]));drawMesh(model.body,bodyTF);let turn=.16*Math.sin(phase*.62),pivot=[0,1.30,0];drawMesh(model.head,p=>bodyTF(add(pivot,rotateY(sub(p,pivot),turn))));for(let s of [-1,1]){let a=world([breathe*.4,1.20,s*.22]),target=targets(s),[elbow,hand]=solveArm(a,target,s);drawMesh(model.arm,p=>shipTF(boneTransform(a,elbow,p)));drawMesh(model.fore,p=>shipTF(boneTransform(elbow,hand,p)));}}
function drawSchooner(t){
 let a=t*.105+.12,bx=2.1*Math.sin(a),bz=-5.8+2.65*Math.cos(a),yaw=Math.atan2(-2.65*Math.sin(a),2.1*Math.cos(a)),bob=.045*Math.sin(t*1.65),roll=.038*Math.sin(t*1.55),pitch=.022*Math.cos(t*1.18);
 function tf(p){let x=p[0]*Math.cos(pitch)-p[1]*Math.sin(pitch),y=p[0]*Math.sin(pitch)+p[1]*Math.cos(pitch),yy=y*Math.cos(roll)-p[2]*Math.sin(roll),z=y*Math.sin(roll)+p[2]*Math.cos(roll);return [bx+x*Math.cos(yaw)-z*Math.sin(yaw),bob+yy,bz+x*Math.sin(yaw)+z*Math.cos(yaw)]}
 drawMesh(shipMesh,tf);drawMesh(shipCloth,p=>tf([p[0],p[1],p[2]+.14*Math.sin(t*2.1+p[1]*2.4+p[0])*Math.abs(p[2])*3]));drawMesh(shipFlag,p=>tf([p[0],p[1],p[2]+Math.max(0,-1.2-p[0])*.23*Math.sin(t*4+p[0]*7)]));let rudYaw=.19*Math.sin(t*.8),rudPivot=[-3.65,0,0],rudTF=p=>add(rudPivot,rotateY(sub(p,rudPivot),rudYaw));drawMesh(shipRudder,p=>tf(rudTF(p)));
 // Helmsman hand follows actual tiller, two other crew have independent local gestures.
 drawCrew(captain,[-2.79,1.01,-.23],Math.PI/2,t*1.55,s=>s<0?rudTF([-2.76,1.83,0]):[-2.52,2.00,-.33+.04*Math.sin(t*1.2)],tf);
 const ropeGrip=s=>[.60+.035*Math.sin(t*1.8),1.82+.14*Math.sin(t*1.8+s*.5),-.81+s*.14];drawCrew(deckhand,[.32,.84,-.81],0,t*1.85+1.4,ropeGrip,tf);let hand=ropeGrip(1);drawMesh(runningRope,p=>tf(boneTransform([1.2,3.63,0],hand,p)));drawMesh(runningRope,p=>tf(boneTransform(hand,[.88,.97,-1.0],p)));
 drawCrew(lookout,[2.45,.89,-.48],-.15,t*1.3+2.1,s=>[2.69,1.87+.09*Math.sin(t*1.3+s),-.48+s*.20],tf);
 // Original seated blue-clad hero is preserved as separate small-boat mode, no replacement.
 shipWake={x:bx,z:bz,yaw,speed:Math.hypot(2.1*Math.cos(a),2.65*Math.sin(a))*.105};
}
let shipWake=null;
