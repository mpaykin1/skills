/* META Living Architecture × Real ASCII: original geometry, host material/depth rasterizer. */
(function(root){'use strict';
function create({parts,timelineFactory,material,transform,triangle,draw}){
 if(!Array.isArray(parts)||!parts.length||typeof timelineFactory!=='function'||typeof material!=='function'||typeof transform!=='function'||typeof triangle!=='function'||typeof draw!=='function')throw Error('invalid ASCII architecture host');
 const durations={foundation:1.2,walls:2.5,facade:4,roof:3,finish:1.5};
 const groups=new Map(Object.keys(durations).map(k=>[k,[]]));let total=0;
 for(const p of parts){const g=groups.get(p.stage);if(!g||typeof p.xyz!=='string'||!Array.isArray(p.materials))throw Error('invalid part');const bytes=Uint8Array.from(atob(p.xyz),x=>x.charCodeAt(0)),dv=new DataView(bytes.buffer);if(bytes.length%36||p.materials.length!==bytes.length/36)throw Error('bad triangle data');const mesh=[];
 for(let i=0;i<bytes.length;i+=36){const v=[];for(let j=0;j<3;j++){const a=[0,1,2].map(k=>dv.getFloat32(i+12*j+4*k,true));if(!a.every(Number.isFinite))throw Error('nonfinite original');const w=transform(a);if(!Array.isArray(w)||w.length!==3||!w.every(Number.isFinite))throw Error('bad transform');v.push(w)}mesh.push(triangle(v,material(p.materials[i/36])))}g.push(mesh);total+=mesh.length;}
 const stages=[...groups].map(([id,g])=>({id,seconds:durations[id],parts:g.length}));const timeline=timelineFactory(stages,{buildId:'ascii-harbor-house'});let visible=0,triangles=0,complete=false;
 return Object.freeze({duration:timeline.duration,total,render(seconds){visible=0;triangles=0;const states=timeline.sample(seconds);for(const s of states){const g=groups.get(s.id);for(let i=0;i<s.visibleParts;i++){draw(g[i]);triangles+=g[i].length;visible++}}complete=states.every(s=>s.complete);},state(){return{visible,triangles,total,complete}}});
}
root.MetaASCIIArchitecture=Object.freeze({create});})(globalThis);
