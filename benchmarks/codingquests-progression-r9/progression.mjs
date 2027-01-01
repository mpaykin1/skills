// Bounded single-writer progression; XP curve authored by host, actual source fixture pinned separately.
// No side effects, callbacks, world clock or global state. Stable stat-name mapping belongs to host.
const I=2147483647,integer=(n,min=0,max=I)=>Number.isSafeInteger(n)&&n>=min&&n<=max;
const clone=s=>[...s.slice(0,5),s[5].slice()];
export function createProgression(cost,pointsPerLevel,statCosts,statCaps){
 if(!Array.isArray(cost)||cost.length<1||cost.length>100||!cost.every(n=>integer(n,1))||
 !integer(pointsPerLevel,1,1000)||!Array.isArray(statCosts)||!Array.isArray(statCaps)||statCosts.length!==statCaps.length||statCosts.length<1||statCosts.length>32||
 !statCosts.every(n=>integer(n,1,1000))||!statCaps.every(n=>integer(n,0,100000)))throw Error('invalid policy');
 const t=cost.slice(),prices=statCosts.slice(),caps=statCaps.slice(),cap=t.length+1;
 let state=[1,0,1,0,0,prices.map(()=>0)],restored=false;
 function valid(s){
  if(!Array.isArray(s)||s.length!==6||s[0]!==1||!integer(s[1])||!integer(s[2],1,cap)||!integer(s[3])||!integer(s[4])||!Array.isArray(s[5])||s[5].length!==prices.length)return false;
  if(s[2]===cap?s[3]!==0:s[3]>=t[s[2]-1])return false;
  let spent=0;for(let i=0;i<prices.length;i++){if(!integer(s[5][i],0,caps[i]))return false;spent+=s[5][i]*prices[i]}
  return spent+s[4]===(s[2]-1)*pointsPerLevel;
 }
 function apply(revision,kind,amount,stat=-1){
  if(!integer(revision)||revision!==state[1]||revision===I||!integer(amount,1))return false;
  const s=clone(state);
  if(kind===0){
   if(s[2]===cap)return false;
   // Addition remains exact in JS/Godot signed int; loop bounded by configured level count.
   let xp=s[3]+amount;
   while(s[2]<cap&&xp>=t[s[2]-1]){xp-=t[s[2]-1];s[2]++;s[4]+=pointsPerLevel}
   s[3]=s[2]===cap?0:xp;
  }else if(kind===1){
   if(!integer(stat,0,prices.length-1)||amount>caps[stat]-s[5][stat]||amount*prices[stat]>s[4])return false;
   s[4]-=amount*prices[stat];s[5][stat]+=amount;
  }else return false;
  s[1]++;if(!valid(s))return false;state=s;return true;
 }
 return {snapshot:()=>clone(state),apply,restoreInitial(s){if(restored||state[1]!==0||!valid(s))return false;state=clone(s);restored=true;return true}};
}
