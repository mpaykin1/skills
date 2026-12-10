/* Original META combat kernel. Host owns physics, animation, pair alignment and contact. */
export function createCombat(world, config={}) {
 const step=1/60, actors=new Map(), events=[];
 let acc=0, time=0, seq=0;
 const attacks={jab:{end:.36,hit:.15,reach:1.45,damage:8,chain:.22},cross:{end:.43,hit:.19,reach:1.55,damage:12,chain:.27},kick:{end:.65,hit:.28,reach:1.8,damage:18},shot:{end:.4,hit:.12,reach:30,damage:15},grab:{end:.65,hit:.23,reach:1.05,damage:0},throw:{end:.85,hit:.46,reach:1.3,damage:20}};
 function emit(type, data){events.push({type,time,...data})}
 function add(id, health=100){if(actors.has(id))throw Error("Duplicate actor");const a={id,hp:health,mode:"idle",t:0,action:null,target:null,queued:false,guard:false,ammo:12,pair:null};actors.set(id,a);return a}
 function reset(a){a.mode="idle";a.t=0;a.action=null;a.target=null;a.queued=false}
 function release(a){if(!a.pair)return;const b=actors.get(a.pair);a.pair=null;if(b){b.pair=null;if(b.mode==="held")reset(b)}}
 function start(a,name,target){a.mode="action";a.t=0;a.action=name;a.target=target;a.queued=false;a.token=++seq;emit("action",{actor:a.id,name,token:a.token,target})}
 function input(id,cmd,target){const a=actors.get(id);if(!a||a.hp<=0||a.mode==="held"||a.mode==="hit")return false;
 if(cmd==="guardOff"){a.guard=false;return true}
 if(cmd==="guardOn"&&a.mode==="idle"&&!a.pair){a.guard=true;return true}
 if(a.mode==="action"){const def=attacks[a.action];if(cmd==="attack"&&def.chain!==undefined&&a.t>=def.chain){a.queued=true;return true}return false}
 if(a.mode!=="idle")return false;
 if(a.pair&&cmd!=="throw")return false;
 a.guard=false;
 if(cmd==="dodge"){a.mode="dodge";a.t=0;emit("dodge",{actor:id});return true}
 if(cmd==="attack")cmd="jab";
 if(cmd==="throw"&&(!a.pair||target!==a.pair))return false;
 if(cmd==="shot"&&!a.ammo)return false;
 if(!attacks[cmd]||!actors.has(target)||target===id)return false;
 start(a,cmd,target);return true;
 }
 function damage(a,b,def){if(b.hp<=0||b.mode==="dodge")return;const blocked=b.guard&&world.facing(b.id,a.id);const amount=blocked?Math.ceil(def.damage*.2):def.damage;b.hp=Math.max(0,b.hp-amount);emit(blocked?"block":"hit",{actor:a.id,target:b.id,amount,token:a.token});if(!blocked){release(b);b.guard=false;b.queued=false;b.mode=b.hp===0?"dead":"hit";b.t=0;b.action=null;}}
 function tick(){time+=step;for(const a of actors.values()){if(a.mode==="idle"||a.mode==="dead"||a.mode==="held")continue;const prev=a.t;a.t+=step;
 if(a.mode==="dodge"||a.mode==="hit"){if(a.t>=(a.mode==="dodge"?.42:.32))reset(a);continue}
 const def=attacks[a.action];if(prev<def.hit&&a.t>=def.hit){const b=actors.get(a.target);if(a.action==="shot"){a.ammo--;emit("fire",{actor:a.id,token:a.token})}
 if(b&&b.hp>0&&world.reachable(a.id,b.id,def.reach,a.action)){
 if(a.action==="grab"){if(!a.pair&&!b.pair&&b.mode!=="dodge"&&world.beginPair(a.id,b.id)===true){a.pair=b.id;b.pair=a.id;b.mode="held";b.guard=false;b.queued=false;b.action=null;emit("grab",{actor:a.id,target:b.id})}}
 else if(a.action==="throw"){if(a.pair===b.id&&world.throwPair(a.id,b.id)===true){release(a);damage(a,b,def)}}
 else damage(a,b,def);
 }}
 if(a.t>=def.end){const next=a.queued&&({jab:"cross",cross:"kick"})[a.action],target=a.target;if(a.action==="throw")release(a);if(next&&actors.get(target)?.hp>0)start(a,next,target);else reset(a)}
 }}
 function update(dt){acc+=Math.min(.25,Math.max(0,dt));while(acc+1e-9>=step){tick();acc-=step}}
 function drain(){return events.splice(0)}
 return {add,input,update,drain,actors,attacks};
}
