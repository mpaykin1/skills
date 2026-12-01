import assert from 'node:assert/strict';import fs from 'node:fs';
import '../runtime/infinite-world.js';import '../runtime/rich-world.js';import '../runtime/rich-meshes.js';import '../runtime/ash-adventure.js';
const pack=JSON.parse(fs.readFileSync(new URL('../assets/rich-world-assets.json',import.meta.url),'utf8'));
const w=HeroInfiniteWorld.create();w.update(0,8,()=>({}),()=>{});const scene=HeroRichWorld.create({architecture:pack.buildings});scene.sync(w);
assert(scene.objects.length>30);for(const t of ['arch','tower','wall','pillar','rocks','stump','log','crack','fire'])assert(scene.objects.some(o=>o.type===t),t);
const arch=scene.objects.find(o=>o.id==='entry_arch'),tower=scene.objects.find(o=>o.id==='watchtower'),log=scene.objects.find(o=>o.id==='fallen_trunk');
assert(!scene.solid(arch,arch.x,arch.z,0),'open arch passage');assert(scene.solid(arch,arch.x+4,arch.z,0),'solid pier');
assert(!scene.solid(tower,tower.x,tower.z+3,0),'open tower doorway');assert(scene.solid(tower,tower.x+3,tower.z,0),'solid tower side');assert(!scene.solid(tower,tower.x,tower.z,0),'hollow interior');
assert(scene.solid(log,log.x,log.z,0));assert(!scene.solid(log,log.x,log.z,1),'jump clears low log');
const geometry=HeroRichMeshes.create(pack,data=>({vertices:data,count:data.length/8}));
for(const kind of ['arch','tower','wall','pillar']){const parts=geometry.make(kind);assert.equal(new Set(parts.map(p=>p.face)).size,5);for(const p of parts){assert(pack.assets[p.texture]);assert(p.mesh.count>0);assert([...p.mesh.vertices].every(Number.isFinite));}const zs=parts.flatMap(p=>[...p.mesh.vertices].filter((_,i)=>i%8===2));assert(Math.max(...zs)-Math.min(...zs)>.5);}
class Input{keys=new Set;edges=new Set;held(k){return this.keys.has(k)}pressed(k){return this.edges.has(k)}down(k){if(!this.keys.has(k))this.edges.add(k);this.keys.add(k)}up(k){this.keys.delete(k)}}
const input=new Input(),game=HeroAdventure.create({blocked:scene.blocked,props:scene});game.begin();const tick=(n=1)=>{for(let j=0;j<n;j++){game.update(1/60,input);scene.update(1/60,game);input.edges.clear();}};
const quick=new Input(),quickGame=HeroAdventure.create();quickGame.begin();quick.down('left');quick.up('left');quickGame.update(.05,quick);assert(quickGame.player.x<0,'short arrow tap between RAFs must not be lost');const tapX=quickGame.player.x;quick.edges.clear();quickGame.update(.05,quick);assert.equal(quickGame.player.x,tapX,'consumed tap must not keep walking');
input.down('right');input.down('up');for(let n=0;n<140;n++){tick();if(Math.hypot(game.player.x-3.2,game.player.z-3.2)<2.4)break;}input.up('right');input.up('up');input.down('grab');tick();assert.equal(game.grabbed,'throwable_stone');assert(scene.objects.find(o=>o.id===game.grabbed).state==='held');
input.down('attack');tick();input.up('attack');input.up('grab');assert.equal(game.grabbed,null);assert(game.events.some(e=>e.type==='propThrow'));tick(100);assert.equal(scene.objects.find(o=>o.id==='throwable_stone').state,'ground');
let hits=0;const fake={player:{x:8,z:-3,y:0,hp:100},time:100,paused:false,started:true,enemies:[],damage(n){assert.equal(n,8);hits++},receiveRuinReward(){throw Error('unrequested reward')}};scene.update(.05,fake);assert(hits>0);fake.player.y=1;hits=0;scene.update(.05,fake);assert.equal(hits,0);
for(const[x,z]of[[500,0],[-500,0],[0,500],[0,-500]]){w.update(x,z,()=>({}),()=>{});scene.sync(w);assert.equal(w.chunks.size,49);assert(scene.snapshot().activeChunks<=49);assert(scene.objects.length<270);}
console.log('PASS authored five-view volumes, open arch/door, physical solids/jump clearance, input-only stone grab/throw, fire damage/jump immunity, bounded scene');
