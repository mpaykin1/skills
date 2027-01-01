// Source-discovered reversible composition. Host adapter sources must be exact independently licensed/pinned.
export function composeVegetation(runtime,{titanModule,groundModule,fixOld,fixNew}){
 const changes=[];let s=runtime;
 function ch(a,b){if(s.split(a).length!==2)throw Error('non-unique source hook');s=s.replace(a,()=>b);changes.push([a,b])}
 if(!titanModule||!groundModule||!fixOld||!fixNew)throw Error('missing exact source modules');
 ch(fixOld,fixNew);
 const actor='for(const a of CFG.titans)nativeDecode(a);';ch(actor,actor+'\n'+titanModule);
 const mount='let fullLOD=false;function setLOD()';ch(mount,groundModule+'\n'+mount);
 const terrain='W20cull();setLOD();peelLOD();terrainLOD();';ch(terrain,terrain+'AstroGround.update(t);');
 const frame='VSTEP.activate(cam,inspect?.id);renderer.render(scene,cam);';ch(frame,'VTitanPlants.update(t);'+frame);
 let inverse=s;for(const [a,b]of changes.slice().reverse()){if(inverse.split(b).length!==2)throw Error('non-unique inverse');inverse=inverse.replace(b,()=>a)}
 if(inverse!==runtime)throw Error('source inverse mismatch');return s;
}
