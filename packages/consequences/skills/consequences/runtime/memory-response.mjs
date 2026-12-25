// The original lonely contour survives both answers. Exact semitone roots bypass the kit's pentatonic step mapping.
export const memoryBranch=s=>(s.events||[]).some(e=>e.action==='warm_memory'||e.action==='warm_bloom')?'warm':s.abilities?.shore_duet?'shore':null;
export const isWarm=k=>k==='warm_memory'||k==='warm_bloom';
export const isRewrite=k=>isWarm(k)||k==='shore_memory';
export const isAnswer=k=>k==='flower_reply'||k==='pond_reply';
export const memoryLocation=k=>isWarm(k)||k==='flower_reply'?'flower':k==='shore_memory'||k==='pond_reply'?'pond':null;
export function phrase(audio,k,answer=false){
 const warm=k==='warm'||isWarm(k);const shore=k==='shore'||k==='shore_memory';
 if(!warm&&!shore)return;
 // A single voice asks 220→261.63→220 Hz, with a long rest before its answer. Warmth raises the third;
 // on the shore the minor third is retained and a second voice answers at a distance.
 const notes=warm?[[0,0],[3,.24],[0,.53],[0,.96],[4,1.20],[7,1.52],[4,1.87]]:[[0,0],[3,.24],[0,.53],[7,1.04],[10,1.39],[7,1.70]];
 for(let i=0;i<notes.length;i++){const [semitone,at]=notes[i];audio.note(0,{root:semitone,at,vol:i<3?.068:.095,dur:i===2?.40:.65,type:i<3?'sine':warm?'triangle':'sine',cutoff:i<3?850:warm?2200:1500})}
 if(answer){audio.note(0,{root:warm?-5:12,at:2.04,vol:.075,dur:.62,type:'triangle'});audio.note(0,{root:warm?0:7,at:2.29,vol:.055,dur:.65,type:'sine'})}
 return notes.map(v=>v[0]);
}
