"""Combine exact already validated source modules and test independent source mode/guards."""
from pathlib import Path
p=Path.cwd();s=Path('/tmp/audit-c09-seat-tail.part').read_text()
s=s.replace("'/tmp/C09-seat-geometry.json'","'/tmp/C09-C15-C30-seat-geometry.json'").replace("'/tmp/C09-seat-shapes.json'","'/tmp/C09-C15-C30-seat-shapes.json'")
a="const hash=x=>crypto.createHash('sha256')"
i=s.index(a)
extra="""
const shapeC09=[{owner:arch.name,ordinal:2,verts:now.verts,faces:now.faces}];
const shapeC15=cap.chosen.map(q=>{const p=topo(q.dst);return{owner:q.r.owner,ordinal:q.r.ordinal,verts:p.verts,faces:p.faces};});
const shapeC30=quay.parts.map((q,i)=>{const g=q.geometry,a=g.attributes.position,ix=g.index.array;return{owner:quay.group.name,ordinal:i,verts:Array.from({length:a.count},(_,j)=>point(g,j).toArray()),faces:Array.from({length:ix.length/3},(_,j)=>Array.from(ix.slice(j*3,j*3+3)))}});
const actualShapes=[['C09',shapeC09,'/tmp/C09-seat-shapes.json'],['C15',shapeC15,'/tmp/c15-profile-exact-instances.json'],['C30',shapeC30,'/tmp/c30-quay-shapes.json']].map(([k,v,f])=>({module:k,triangles:v.reduce((n,q)=>n+q.faces.length,0),exact:eq(v,JSON.parse(fs.readFileSync(f)))}));if(!actualShapes.every(x=>x.exact))throw Error('triple candidate actual source shape changed '+JSON.stringify(actualShapes));
const cross=[];const A=new T.Box3().setFromObject(o,true);for(const p of [...cap.chosen.map(q=>q.o),...quay.parts]){let B=new T.Box3().setFromObject(p,true),gaps=['x','y','z'].map(k=>Math.max(B.min[k]-A.max[k],A.min[k]-B.max[k],0));if(!gaps.some(x=>x>0))throw Error('new C09/C15 or C30 actual geometry overlaps');cross.push({other:p.name,owner:p.parent?.name,axisGaps:gaps,minGapM:Math.hypot(...gaps)});}
function byteDigest(objects){let h=crypto.createHash('sha256');for(const p of objects){for(const[k,a]of Object.entries(p.geometry.attributes)){h.update(k);h.update(Buffer.from(a.array.buffer,a.array.byteOffset,a.array.byteLength));}const ix=p.geometry.index;if(ix)h.update(Buffer.from(ix.array.buffer,ix.array.byteOffset,ix.array.byteLength));}return h.digest('hex')}
const capObjects=cap.chosen.map(q=>q.o),excluded=new Set([o,...capObjects,...quay.parts]),others=[];root.traverse(p=>{if(p.isMesh&&!excluded.has(p))others.push(p)});
const beforeProtected=byteDigest(others),modes=[];
function setMode(a,b,c){ctrl.mode(a);cap.mode(b);quay.mode(c);root.updateMatrixWorld(true);const v={C09:a,C15:b,C30:c,c09:byteDigest([o]),c15:byteDigest(capObjects),c30:byteDigest(quay.parts),quayVisible:quay.group.visible,quayColliders:colliders.filter(p=>quay.parts.includes(p)).length,protected:byteDigest(others)};modes.push(v);if(v.quayVisible!==c||v.quayColliders!==(c?2:0)||v.protected!==beforeProtected)throw Error('triple independent protected source mismatch');return v;}
const allOff=setMode(false,false,false),allOn=setMode(true,true,true);
for(let i=0;i<8;i++){const a=!!(i&1),b=!!(i&2),c=!!(i&4),q=setMode(a,b,c);if(q.c09!==(a?allOn:allOff).c09||q.c15!==(b?allOn:allOff).c15||q.c30!==allOff.c30)throw Error('triple independent actual shape toggle mismatch');}
const returnOff=setMode(false,false,false),returnOn=setMode(true,true,true);if(!eq(allOff,returnOff)||!eq(allOn,returnOn)||allOn.c09===allOff.c09||allOn.c15===allOff.c15)throw Error('triple exact retoggle failure');
const compatibility={status:'SCOPED_TRIPLE_SOURCE_COMPATIBILITY',actualShapes,c09CrossPairs:cross,minC09SeparationM:Math.min(...cross.map(x=>x.minGapM)),protectedMeshCount:others.length,independentModes:modes,scope:'actual three independently validated source mesh shape arrays preserved, all 8 independent states; source exact, no final native masks'};
fs.writeFileSync('/tmp/C09-C15-C30-compatibility.json',JSON.stringify(compatibility,null,2));
console.log('TRIPLE',JSON.stringify({actualShapes,cross,protected:others.length,modes:modes.length}));
"""
s=s[:i]+extra+s[i:]
a="ctrl.mode(false);const b=gather('OFF');ctrl.mode(true);const a=gather('ON');";assert s.count(a)==1;s=s.replace(a,"setMode(false,false,false);const b=gather('ALL_OFF');setMode(true,true,true);const a=gather('ALL_ON');")
s=s.replace("'/tmp/C09-seat-protected.json'","'/tmp/C09-C15-C30-protected.json'").replace("const r={status:'CPU_SCOPED_ONLY',","const r={status:'CPU_SCOPED_ONLY',compatibility,")
base=(p/'test-current-combined.mjs').read_text().split("const input=JSON.parse(fs.readFileSync('base-source-receipt.json'))")[0]
(p/'test-c09-c15-c30-combined.mjs').write_text(base+s)
Path('/tmp/C09-C15-C30-audit-tail.part').write_text(s)
