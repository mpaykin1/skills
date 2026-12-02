/* Original META roof patch: clip existing interleaved triangle vertices, preserve materials.
   One host clock; gravity against the known level floor, no rigid-body solver. */
(function(root){'use strict';
function cutPatch(data,{x0,x1,z0,z1,strips=3}){
 if(!data||data.length%30||![x0,x1,z0,z1].every(Number.isFinite)||x0>=x1||z0>=z1||!Number.isInteger(strips)||strips<1||strips>32)throw Error('invalid patch');
 const rest=[],pieces=Array.from({length:strips},()=>[]);
 function clip(poly,axis,k,sign){const out=[];for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],da=sign*(a[axis]-k),db=sign*(b[axis]-k);if(da>=0)out.push(a);if((da>0&&db<0)||(da<0&&db>0)){const t=da/(da-db),v=a.map((x,j)=>j===9?a[9]:x+(b[j]-x)*t);v[axis]=k;out.push(v)}}return out;}
 function add(dst,p){for(let j=1;j<p.length-1;j++){const a=p[0],b=p[j],c=p[j+1],u=b.slice(0,3).map((v,i)=>v-a[i]),v=c.slice(0,3).map((v,i)=>v-a[i]);if(Math.hypot(u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0])>1e-9)dst.push(...a,...b,...c)}}
 for(let i=0;i<data.length;i+=30){let p=[0,10,20].map(j=>Array.from(data.slice(i+j,i+j+10)));for(const [axis,k,sign] of [[0,x0,1],[0,x1,-1],[2,z0,1],[2,z1,-1]]){add(rest,clip(p,axis,k,-sign));p=clip(p,axis,k,sign);if(p.length<3)break;}if(p.length<3)continue;for(let j=0;j<strips;j++){const a=z0+(z1-z0)*j/strips,b=z0+(z1-z0)*(j+1)/strips;add(pieces[j],clip(clip(p,2,a,1),2,b,-1));}}
 return {rest,pieces};
}
function createCycle({id,depths,host,gravity=9.81,hold=2,repairSeconds=1.25,autoRepair=true}){
 if(!id||!Array.isArray(depths)||!depths.length||depths.some(d=>!Number.isFinite(d)||d<=0)||!Number.isFinite(gravity)||gravity<=0||!Number.isFinite(hold)||hold<0||!Number.isFinite(repairSeconds)||repairSeconds<=0||typeof host?.commit!=='function')throw Error('invalid roof cycle');
 let phase='intact',clock=0,cycle=0,requested=false,offsets=depths.map(()=>0);const duration=Math.max(...depths.map((d,i)=>i*.17+Math.sqrt(2*d/gravity)));
 function commit(next,t,o,events=[]){if(host.commit({phase:next,elapsed:t,offsets:o.slice(),reserved:next!=='intact',events})!==true)return false;phase=next;clock=t;offsets=o;return true}
 const event=(type)=>({type:'architecture.roof.'+type,eventId:id+':'+cycle+':'+type,buildId:id});
 return Object.freeze({snapshot:()=>({phase,elapsed:clock,cycle,offsets:offsets.slice()}),begin(){if(phase!=='intact')return false;cycle++;requested=false;if(!commit('falling',0,depths.map(()=>0),[event('damage')])){cycle--;return false}return true},requestRepair(){if(phase!=='damaged'||requested)return false;requested=true;return true},step(dt){if(!Number.isFinite(dt)||dt<0)throw Error('invalid timestep');if(phase==='intact')return;let t=clock+dt;if(phase==='falling'){let o=depths.map((d,i)=>-Math.min(d,.5*gravity*Math.max(0,t-i*.17)**2));if(t>=duration)commit('damaged',0,depths.map(d=>-d),[event('contact')]);else commit('falling',t,o)}else if(phase==='damaged'){if(t>=hold&&(autoRepair||requested))commit('repairing',0,offsets,[event('repair')]);else commit('damaged',Math.min(t,hold),offsets)}else if(phase==='repairing'){const end=repairSeconds+(depths.length-1)*.32;const o=depths.map((d,i)=>{let u=Math.max(0,Math.min(1,(t-i*.32)/repairSeconds));return -d*(1-u*u*(3-2*u))});if(t>=end)commit('intact',0,depths.map(()=>0),[event('restored')]);else commit('repairing',t,o)}}});
}
root.MetaRoofRepair=Object.freeze({cutPatch,createCycle});})(globalThis);
