// META Parkour | CPU route model shared verbatim by game and tests. No dependencies.
function createDistrictRoutes(allowed,rand,store=null,roofProof=null){
 const key=(i,j)=>i+':'+j,dirs=[[1,0],[-1,0],[0,1],[0,-1]],schema=1,storageKey='saltlamp:district-routes:1';
 const blank=()=>({schema,clock:0,visits:[],motifs:{},tails:[],success:0,fail:0});
 let memory=blank();
 function restore(){try{const m=JSON.parse(store?.getItem(storageKey)||'null');if(m&&m.schema===schema&&Number.isFinite(m.clock)&&m.clock>=0){memory=blank();memory.clock=m.clock;
 memory.visits=Array.isArray(m.visits)?m.visits.filter(k=>typeof k==='string'&&/^-?\d+:-?\d+$/.test(k)).slice(-96):[];
 for(const [k,v] of Object.entries(m.motifs||{}))if(/^[ENWSPR]{1,3}$/.test(k)&&v&&[v.ok,v.no,v.mean].every(n=>Number.isFinite(n)&&n>=0))memory.motifs[k]={ok:Math.min(65535,v.ok),no:Math.min(65535,v.no),mean:Math.min(120,v.mean)};
 memory.tails=(Array.isArray(m.tails)?m.tails:[]).filter(v=>typeof v==='string'&&/^[ENWSPR]$/.test(v)).slice(-2);
 for(const k of ['success','fail'])memory[k]=Number.isSafeInteger(m[k])&&m[k]>=0?m[k]:0;}}
 catch(_){}}
 restore();
 function save(){try{store?.setItem(storageKey,JSON.stringify(memory));return !!store}catch(_){return false}}
 function visit(i,j){const id=key(i,j);if(memory.visits.at(-1)===id)return;memory.visits=memory.visits.filter(v=>v!==id);memory.visits.push(id);if(memory.visits.length>96)memory.visits.shift()}
 function note(action,ok,sec){if(!/^[ENWSPR]$/.test(action)||!Number.isFinite(sec)||sec<=0)return;
 const hist=memory.tails.join('')+action;for(let n=1;n<=hist.length;n++){const k=hist.slice(-n),v=memory.motifs[k]||(memory.motifs[k]={ok:0,no:0,mean:0});if(ok){v.ok=Math.min(65535,1+v.ok);v.mean+=(Math.min(120,sec)-v.mean)/Math.min(16,v.ok)}else v.no=Math.min(65535,1+v.no)}
 memory[ok?'success':'fail']++;memory.tails=ok?[...memory.tails,action].slice(-2):[];save()}
 function line(i,j,axis){let east=axis==='E',di=east?1:0,dj=east?0:1;if(!allowed(i,j)||!allowed(i+di,j+dj))return null;
 const h=east?.56:3.5,dwell=4.5,travel=12+4*rand(i,j,east?1077:1081),cycle=2*(dwell+travel),shift=rand(i,j,east?1021:1023)*cycle,
 a=east?[64*i+8,h,34+64*j+2]:[64*i+2.8,h,34+64*j+9],b=east?[64*(i+1)-8,h,a[2]]:[a[0],h,34+64*(j+1)-9];
 return {id:key(i,j)+':'+axis,i,j,axis,di,dj,h,dwell,travel,cycle,shift,a,b};}
 function phase(l,t){let u=((t+l.shift)%l.cycle+l.cycle)%l.cycle,leg=0;if(u>=l.dwell+l.travel){leg=1;u-=l.dwell+l.travel}
 const rest=u<l.dwell,s=Math.max(0,Math.min(1,(u-l.dwell)/l.travel)),w=s*s*(3-2*s);return {u:leg?1-w:w,side:leg,rest,remaining:Math.max(0,l.dwell-u)}}
 function pose(l,t){const {u}=phase(l,t);return l.a.map((v,k)=>v+(l.b[k]-v)*u)}
 function wait(l,side,t,need=1){const p=((t+l.shift-side*(l.dwell+l.travel))%l.cycle+l.cycle)%l.cycle;return p<=l.dwell-need?0:l.cycle-p}
 // Simulate the existing discrete pkJump + airMove integrator, not a distance guess.
 function flight(dx,dy,dt=1/60){const dist=Math.abs(dx);if(![dx,dy,dt].every(Number.isFinite)||dt<=0||dt>.075)return null;
 let x=0,y=0,vx=0,vy=6.7;for(let f=1;f<=Math.ceil(2/dt);f++){const last=y;
  vy-=15.5*dt;y+=vy*dt;if(vy<=0&&last>=dy&&y<=dy){x+=vx*dt;return x+.03>=dist?{seconds:f*dt,reach:x,margin:x-dist}:null}
  vx+=(6.6-vx)*(1-Math.exp(-3*dt));x+=vx*dt;}return null}
 function option(i,j,dir,t){const [di,dj]=dirs[dir],axis=di?'E':'N',side=di+dj<0?1:0,l=line(i+Math.min(0,di),j+Math.min(0,dj),axis);
 if(!l)return null;const act=['E','W','N','S'][dir],cross=axis==='E'?2.2:2.38,shot=flight(cross,0);if(!shot)return null;
 const delay=wait(l,side,t,shot.seconds+.24);const accepted=delay===0;
 return {to:[i+di,j+dj],act,line:l,side,walkCost:64/5.4,wait:delay,boardNow:accepted,flight:shot,
 // arrival if boarding within a dwell; normalize to departure time, not the middle of a leg.
 cost:delay+phase(l,t+delay+1e-6).remaining+l.travel+shot.seconds}}
 function rate(k){const v=memory.motifs[k]||{ok:0,no:0,mean:0};return (v.ok+1)/(v.ok+v.no+2)}
 function plans(i,j,t,depth=3){
 let beam=[{x:i,z:j,t,seen:new Set([key(i,j)]),steps:[],quality:0}];
 for(let n=0;n<depth;n++){let out=[];for(const p of beam)for(let d=0;d<4;d++){const e=option(p.x,p.z,d,p.t);if(!e)continue;const id=key(...e.to);if(p.seen.has(id))continue;
 for(const mode of (roofProof&&roofProof(p.x,p.z)?['walk','ride','roofs+walk']:['walk','ride'])){const act=mode==='ride'?e.act:mode==='roofs+walk'?'R':'P',hist=memory.tails.join('')+p.steps.map(s=>s.act).join('')+act;
 const k=hist.slice(-3);const dt=mode==='ride'?e.cost:e.walkCost+(mode==='roofs+walk'?26:0);
 const fresh=!memory.visits.includes(id),rep=p.steps.at(-1)?.act===act;
 const q=2.4*rate(act)+1.3*rate(k)+(fresh?.9:0)+(mode==='ride'?1.1:mode==='roofs+walk'?1.23:0)-(rep?.65:0)-dt*.045+rand(...e.to,d+317)*.18;
 out.push({x:e.to[0],z:e.to[1],t:p.t+dt,seen:new Set([...p.seen,id]),steps:p.steps.concat([{id:e.line.id,from:[p.x,p.z],to:e.to,side:e.side,act,mode,wait:mode==='ride'?e.wait:0}]),quality:p.quality+q})}}
 out.sort((a,b)=>b.quality-a.quality);beam=out.slice(0,9);if(!beam.length)break}return beam.map(({t,steps,quality})=>({t,steps,quality}))}
 return {memory,save,visit,note,line,pose,phase,wait,flight,option,plans};
}
