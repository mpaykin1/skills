/* Original META Glyph Magic Engine v0.1.0. No third-party code imported. */
(function(root){
"use strict";
const rows=[["S034","𓋹","анх","heal"],["D010","𓂀","око","reveal"],["L001","𓆣","скарабей","restore"],["R011","𓊽","джед","fortify"],["N035","𓈖","вода","water"],["N005","𓇳","солнечный диск","sunlight"],["I009","𓆑","змея","summonSnake"],["G005","𓅃","сокол","scout"],["O001","𓉐","дом","shelter"],["N001","𓇯","небо","clearSky"],["N025","𓈉","гористая земля","raiseTerrain"],["N026","𓈋","гора","stoneWall"],["N028","𓈍","восход","dawn"],["N036","𓈘","канал","channel"],["N037","𓈙","водоём","pool"],["M001","𓆭","дерево","growTree"],["M002","𓆰","растение","growPlants"],["M003","𓆱","ветвь","growBridge"],["M012","𓆼","лотос","bloom"],["D021","𓂋","рот","voice"],["D036","𓂝","рука","moveObject"],["D054","𓂻","ноги","haste"],["E001","𓃒","бык","strength"],["E023","𓃭","лев","summonLion"],["E034","𓃹","заяц","agility"],["G017","𓅓","сова","nightVision"],["O034","𓊃","засов","unlock"],["T003","𓌉","булава","shockwave"],["U001","𓌳","серп","harvest"],["W024","𓏌","сосуд","fillVessel"]];
const glyphs=Object.freeze(rows.map(([id,glyph,motif,action])=>Object.freeze({id,glyph,motif,action,cost:1})));
const byId=new Map(glyphs.map(g=>[g.id,g]));
const recipes=Object.freeze({"S034+N035":"healWater","N005+D010":"revealHidden","L001+R011":"rebuildTemple","S034+I009":"animateStoneSnake"});
function createGlyphMagic(adapter,{energy=30,cooldownMs=450,clock=()=>performance.now()}={}){
 if(!adapter||typeof adapter.apply!=="function")throw new TypeError("World adapter required");
 if(!Number.isFinite(energy)||energy<0||!Number.isFinite(cooldownMs)||cooldownMs<0)throw new TypeError("Invalid budget");
 let mana=energy,busy=false,last=-Infinity;
 const fail=reason=>({ok:false,reason,energy:mana});
 async function cast(ids,target){
  if(busy)return fail("busy");
  const seq=Array.isArray(ids)?ids.slice():[ids];
  if(seq.length<1||seq.length>2||seq.some(id=>!byId.has(id)))return fail("unknown glyph");
  const action=seq.length===1?byId.get(seq[0]).action:recipes[seq.join("+")];
  if(!action)return fail("unknown recipe");
  if(target==null)return fail("no target");
  const cost=seq.length;
  if(mana<cost)return fail("energy");
  if(clock()-last<cooldownMs)return fail("cooldown");
  const req=Object.freeze({ids:Object.freeze(seq),action,target,cost});
  busy=true;
  try{
   if(adapter.canApply&&!(await adapter.canApply(req)))return fail("invalid target");
   const result=await adapter.apply(req);
   if(result?.ok!==true)return fail(result?.reason||"world rejected");
   mana-=cost;last=clock();
   try{if(adapter.fx)await adapter.fx(req,result)}catch(e){return {ok:true,action,energy:mana,fxError:String(e)}}
   return {ok:true,action,energy:mana};
  }catch(e){return fail(String(e))}finally{busy=false}
 }
 return Object.freeze({cast,get energy(){return mana},get busy(){return busy}});
}
const api=Object.freeze({glyphs,recipes,createGlyphMagic});
if(typeof module==="object"&&module.exports)module.exports=api;
else root.MetaGlyphMagic=api;
})(typeof globalThis==="object"?globalThis:this);
