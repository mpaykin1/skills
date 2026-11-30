/* Legacy Ash adapter: source-authored objects, bounded chunk ownership and matching collision. */
(function(root){'use strict';
 const hash=HeroInfiniteWorld.hash,clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
 const dimensions={arch:[12,7,2.2],tower:[6,10,6],wall:[6,3.8,.8],pillar:[1.5,3.3,1.5],rocks:[2,1.2,1.6],stump:[1.8,1.5,1.8],log:[3.6,.8,1.1],crack:[4.8,.02,4.8],fire:[4,.02,4]};
 function object(id,type,x,z,yaw=0){return {id,type,x,z,y:0,spawnX:x,spawnZ:z,yaw,state:'ground',prop:true,radius:type==='rocks'?.65:type==='log'?1.4:.6,grabbable:type==='rocks',...{size:dimensions[type]}};}
 const curated=[['entry_arch','arch',0,-17,0],['watchtower','tower',14,-19,0],['broken_wall','wall',-15,-23,.15],['pier','pillar',10,-8,.1],['throwable_stone','rocks',3.2,3.2,0],['fallen_trunk','log',-9,1.5,.3],['charred_stump','stump',7,3,0],['molten_fissure','crack',-9,-21,.2],['burning_ground','fire',8,-3,0]].map(a=>object(...a));
 function create({architecture={}}={}){const chunks=new Map(),entities=new Map();let world=null,lastTime=0;
  function safe(x,z,r=1){return Math.hypot(x,z-8)>5.1+r&&Math.hypot(x+6,z+9)>3.5+r;}
  function describe(cx,cz){const out=[];for(let i=0;i<5;i++){const x=(cx+.16+hash(cx,cz,i*5+10)*.68)*24,z=(cz+.13+hash(cx,cz,i*5+11)*.74)*24;
   let type=i===0?['arch','tower','wall'][Math.floor(hash(cx,cz,44)*3)]:i===1?'rocks':i===2?(hash(cx,cz,45)>.5?'stump':'log'):i===3?'pillar':hash(cx,cz,46)>.55?'fire':'crack';
   if(i===0&&hash(cx,cz,47)>.34)continue;if(!safe(x,z,type==='arch'?6:type==='tower'?3:1))continue;
   if(Math.abs(x)<2.3+(type==='tower'?3:1)||Math.abs(z-8)<2.3+(type==='arch'?6:1))continue; // navigable ash-road cross
   if(Math.hypot(x,z+9)<30)continue; // authored opening area stays readable
   out.push(object(cx+','+cz+':'+i,type,x,z,Math.floor(hash(cx,cz,i+50)*4)*Math.PI/2));
  }return out;}
  function sync(w){world=w;for(const [key,c] of w.chunks){if(chunks.has(key))continue;
   c.props=c.props.filter(p=>safe(p.x,p.z,.5)&&Math.abs(p.x)>2&&Math.abs(p.z-8)>2);const list=describe(c.cx,c.cz);
   for(const p of curated)if(Math.floor(p.x/24)===c.cx&&Math.floor(p.z/24)===c.cz)list.push(object(p.id,p.type,p.spawnX,p.spawnZ,p.yaw));
   for(let i=0;i<list.length;i++){const old=entities.get(list[i].id);if(old&&(old.state==='held'||old.state==='thrown'))list[i]=old;}chunks.set(key,list);for(const o of list)entities.set(o.id,o);
  }for(const [key,list]of chunks)if(!w.chunks.has(key)){for(const o of list)if(o.state!=='held'&&o.state!=='thrown')entities.delete(o.id);chunks.delete(key);}}
  function reset(){for(const o of entities.values()){o.x=o.spawnX;o.z=o.spawnZ;o.y=0;o.state='ground';delete o.vx;delete o.vz;delete o.rewardUsed;}lastTime=0;}
  function local(o,x,z){const dx=x-o.x,dz=z-o.z,c=Math.cos(o.yaw),s=Math.sin(o.yaw);return [dx*c-dz*s,dx*s+dz*c];}
  function solid(o,x,z,y=0){if(o.state==='held'||o.state==='thrown'||o.type==='crack'||o.type==='fire')return false;const [a,b]=local(o,x,z),r=.43;
   if(o.type==='arch'){if(Math.abs(a)>6+r||Math.abs(b)>1.1+r)return false;const profile=architecture.arch?.frontProfile;if(profile){const u=clamp((a+6)/12,0,1)*(profile.length-1),i=Math.min(profile.length-2,Math.floor(u)),f=u-i,low=(profile[i][2]*(1-f)+profile[i+1][2]*f)*7;return low<1||y+3.5>low;}if(Math.abs(a)>3.6-r)return y<7;const inner=3+2.7*Math.sqrt(Math.max(0,1-(a/3.6)**2));return y+3.5>inner;}
   if(o.type==='tower'){const d=Math.hypot(a,b);if(d<2.32-r||d>3+r)return false;if(b>1.5&&Math.abs(a)<1.12-r&&y+3.5<4.1)return false;return y<10;}
   if(o.type==='wall')return Math.abs(a)<3+r&&Math.abs(b)<.4+r&&y<3.8;
   if(o.type==='pillar')return Math.hypot(a,b)<.75+r&&y<3.3;
   if(o.type==='rocks')return Math.hypot(a/.85,b/.65)<1+r/.7&&y<.8;
   if(o.type==='stump')return Math.hypot(a,b)<.6+r&&y<1.15;
   if(o.type==='log')return Math.abs(a)<1.8+r&&Math.abs(b)<.35+r&&y<.65;
   return false;
  }
  function blocked(x,z,y=0,skip=null){for(const o of entities.values())if(o!==skip&&solid(o,x,z,y))return true;
   if(world)for(const c of world.chunks.values())for(const p of c.props)if(Math.hypot(x-p.x,z-p.z)<.68&&y<2.5)return true;return false;}
  function floorAt(x,z){let floor=0;for(const o of entities.values())if(o.state==='ground'&&['rocks','stump','log'].includes(o.type)){const[a,b]=local(o,x,z),inside=o.type==='log'?Math.abs(a)<1.6&&Math.abs(b)<.3:Math.hypot(a,b)<(o.type==='rocks'?.7:.55);if(inside)floor=Math.max(floor,o.type==='log'?.65:o.type==='rocks'?.8:1.15);}return floor;}
  function ceilingAt(x,z){let h=Infinity;for(const o of entities.values()){const[a,b]=local(o,x,z);if(o.type==='tower'&&Math.abs(a)<.7&&b>1.5&&b<3.5)h=Math.min(h,4.1);if(o.type==='arch'&&Math.abs(a)<5.5&&Math.abs(b)<1.5){const p=architecture.arch?.frontProfile;if(p){const u=clamp((a+6)/12,0,1)*(p.length-1),i=Math.min(p.length-2,Math.floor(u));const low=(p[i][2]*(1-(u-i))+p[i+1][2]*(u-i))*7;if(low>2)h=Math.min(h,low);}}}return h;}
  function release(o,throwing,yaw){o.state=throwing?'thrown':'ground';o.y=throwing?1.4:0;o.vx=throwing?Math.sin(yaw)*9:0;o.vz=throwing?Math.cos(yaw)*9:0;o.vy=throwing?3:0;o.hit=false;}
  function update(dt,game){if(game.time<lastTime)reset();lastTime=game.time;if(game.paused||!game.started||game.player.hp<=0)return;
   for(const [id,o]of entities)if(o.state!=='held'&&Math.hypot(o.x-game.player.x,o.z-game.player.z)>110&&!chunks.has(Math.floor(o.spawnX/24)+','+Math.floor(o.spawnZ/24)))entities.delete(id);
   for(const o of entities.values())if(o.state==='thrown'){
    const nx=o.x+o.vx*dt,nz=o.z+o.vz*dt;if(blocked(nx,nz,o.y,o)){o.vx*=-.2;o.vz*=-.2;}else{o.x=nx;o.z=nz;}o.vy-=12*dt;o.y=Math.max(0,o.y+o.vy*dt);
    if(!o.hit)for(const e of game.enemies)if(e.hp>0&&Math.hypot(e.x-o.x,e.z-o.z)<1.15&&o.y<2.5){o.hit=true;game.hitByProp(e,2);o.vx*=.25;o.vz*=.25;break;}
    if(o.y===0){o.state='ground';o.vx=o.vz=0;}
   }
   const p=game.player;for(const o of entities.values())if((o.type==='fire'||o.type==='crack')&&p.y<.7&&Math.hypot(p.x-o.x,p.z-o.z)<(o.type==='fire'?1.35:1.5)){game.damage(8);break;}
  }
  function grabbable(){return [...entities.values()].filter(o=>o.grabbable&&o.state==='ground');}
  function canGrab(o,p){return [.3,.6,.85].every(t=>!blocked(p.x+(o.x-p.x)*t,p.z+(o.z-p.z)*t,p.y,o));}
  function interact(game){if(game.paused||game.player.hp<=0)return false;for(const o of entities.values())if(o.type==='tower'&&!o.rewardUsed&&Math.hypot(game.player.x-o.x,game.player.z-o.z)<1.45){o.rewardUsed=true;game.receiveRuinReward(o.id);return true;}return false;}
  function snapshot(){return {activeChunks:chunks.size,objects:entities.size,types:[...new Set([...entities.values()].map(o=>o.type))],drawnLegacyPlanes:0,instances:[...entities.values()].map(o=>({id:o.id,type:o.type,x:o.x,z:o.z,y:o.y,state:o.state,grabbable:o.grabbable}))};}
  return {sync,reset,blocked,floorAt,ceilingAt,solid,local,release,update,interact,canGrab,grabbable,snapshot,get objects(){return [...entities.values()];}};
 }
 root.HeroRichWorld=Object.freeze({version:'0.20.0',dimensions,create});
})(globalThis);
