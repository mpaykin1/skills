/*
META Discovery Kernel v0.1.0 — browser ES module.
Adapted XState packages/core/src/utils.ts blob 7f49c98df4dfd2b964428404734c3bfca9a91109 (state matching/path conversion).
The MIT License (MIT)

Copyright (c) 2015 David Khourshid

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.


Adapted ink ink-engine-runtime/Path.cs blob 428b2fc763076aa18dabefbdb6a352133e4382c5 (PathByAppendingPath).
MIT License

Copyright (c) 2025 inkle Ltd.

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

*/
function discoveryKernel(){
  const clone=x=>JSON.parse(JSON.stringify(x));
  // XState utils.ts, MIT: adapted matchesState/toStatePath/toStateValue, plain state values only.
  function statePath(id){if(Array.isArray(id))return id;const result=[];let segment='';for(let i=0;i<id.length;i++){const ch=id[i];if(ch==='\\'){if(++i>=id.length)throw Error("trailing escape");segment+=id[i]==='.'?'\\.':id[i];}else if(ch==='.') {result.push(segment);segment='';}else segment+=ch;}result.push(segment);return result;}
  function stateValue(v){if(typeof v!=='string')return v;const p=statePath(v);if(p.length===1)return p[0];let o=Object.create(null),m=o;for(let i=0;i<p.length-1;i++)m=m[p[i]]=i===p.length-2?p[i+1]:Object.create(null);return o;}
  function matchesState(parentId,childId){const parent=stateValue(parentId),child=stateValue(childId);if(typeof child==='string')return typeof parent==='string'&&child===parent;if(!child||typeof child!=='object')return false;if(typeof parent==='string')return Object.hasOwn(child,parent);return !!parent&&Object.keys(parent).every(k=>Object.hasOwn(child,k)&&matchesState(parent[k],child[k]));}
  // ink Path.cs, MIT: PathByAppendingPath translated to arrays, ^ = parent.
  function appendPath(base,relative){let upwardMoves=0;for(let i=0;i<relative.length;i++){if(relative[i]==='^')upwardMoves++;else break;}const p=[];for(let i=0;i<base.length-upwardMoves;i++)p.push(base[i]);for(let i=upwardMoves;i<relative.length;i++)p.push(relative[i]);return p;}
  // Original META modules: no third-party engine code.
  function createWorld({seed=1,period=1320,initial={},events=[],laws=[],actions={}}={}){
    if(!Number.isSafeInteger(period)||period<1)throw Error("period ticks");
    const original=clone(initial),ordered=events.map((e,i)=>({...e,i})).sort((a,b)=>a.at-b.at||a.i-b.i),journal=[],hypotheses=new Map();
    let state=clone(original),tick=0,cycle=0,ended=false;
    const view=()=>({seed,tick,cycle,ended,state:clone(state)});
    function reset(){if(ended)return false;state=clone(original);tick=0;cycle++;return true;}
    function step(n=1){if(!Number.isSafeInteger(n)||n<0)throw Error("ticks");for(let i=0;i<n&&!ended;i++){tick++;for(const law of laws)law(state,{seed,tick,cycle});for(const e of ordered)if(e.at===tick&&(!e.when||e.when(state)))e.apply(state,{seed,tick,cycle});if(tick>=period)reset();}return view();}
    function act(id,input){if(ended)return false;const a=Object.hasOwn(actions,id)?actions[id]:null;if(!a||a.phase&&!matchesState(a.phase,state.phase)||a.when&&!a.when(state,tick,input))return false;const next=clone(state);const result=a.apply(next,input,{seed,tick,cycle});state=next;if(result?.end===true)ended=true;return result??true;}
    function observe(id,value,source){const item={id:String(id),source:String(source),value:clone(value),tick,cycle};journal.push(item);return clone(item);}
    function hypothesize(id,text){hypotheses.set(String(id),String(text));}
    function narrative(base,relative){return appendPath(base,relative).join(".");}
    return {view,step,act,reset,observe,hypothesize,narrative,knowledge:()=>({observations:clone(journal),hypotheses:[...hypotheses]})};
  }
  function solve(initial,expand,goal,{key=JSON.stringify,limit=20000}={}){
    if(!Number.isSafeInteger(limit)||limit<1)throw Error("limit");const q=[{s:initial,p:-1,a:null}],seen=new Set([key(initial)]);
    for(let head=0;head<q.length;head++){const cur=q[head];if(goal(cur.s)){const path=[];for(let i=head;q[i].p!==-1;i=q[i].p)path.push(q[i].a);return {status:"solved",path:path.reverse(),visited:seen.size};}for(const edge of expand(cur.s)){const k=key(edge.state);if(seen.has(k))continue;if(seen.size>=limit)return {status:"budget",visited:seen.size};seen.add(k);q.push({s:edge.state,p:head,a:edge.action});}}return {status:"unreachable",visited:seen.size};
  }
  function acceleration(bodies,G=1,softening=1e-3){const a=bodies.map(()=>[0,0,0]);for(let i=0;i<bodies.length;i++)for(let j=i+1;j<bodies.length;j++){const d=bodies[j].p.map((x,k)=>x-bodies[i].p[k]);const s=G/Math.pow(d.reduce((t,x)=>t+x*x,softening*softening),1.5);for(let k=0;k<3;k++){a[i][k]+=s*bodies[j].m*d[k];a[j][k]-=s*bodies[i].m*d[k];}}return a;}
  function verlet(bodies,dt,G=1,softening=1e-3){if(!Number.isFinite(dt)||dt<=0||softening<=0)throw Error("integration parameters");const a=acceleration(bodies,G,softening);const b=bodies.map((v,i)=>({...v,p:v.p.map((x,k)=>x+v.v[k]*dt+a[i][k]*dt*dt/2),v:[...v.v]}));const c=acceleration(b,G,softening);for(let i=0;i<b.length;i++)b[i].v=b[i].v.map((x,k)=>x+(a[i][k]+c[i][k])*dt/2);return b;}
  function relative(p,origin){return p.map((x,i)=>x-origin[i]);}
  function hash(x,y,z,seed){let h=(Math.imul(x,374761393)^Math.imul(y,668265263)^Math.imul(z,1274126177)^seed)|0;h=Math.imul(h^(h>>>13),1274126177);return ((h^(h>>>16))>>>0)/4294967295;}
  function terrain(x,y,z,seed=1,octaves=5){let total=0,weight=0,f=1,a=1;for(let n=0;n<octaves;n++,f*=2,a*=.5){const p=[x*f,y*f,z*f],i=p.map(Math.floor),t=p.map((v,k)=>{const u=v-i[k];return u*u*(3-2*u)});let v=0;for(let j=0;j<8;j++){const d=[j&1,(j>>1)&1,(j>>2)&1];v+=hash(i[0]+d[0],i[1]+d[1],i[2]+d[2],seed)*d.reduce((s,b,k)=>s*(b?t[k]:1-t[k]),1);}total+=(v*2-1)*a;weight+=a;}return total/(weight||1);}
  function signal(origin,emitter,power=1){const d=relative(emitter,origin),r=Math.hypot(...d);return {distance:r,direction:r?d.map(x=>x/r):[0,0,0],strength:power/(1+r*r)};}
  function orbit(t,{a,e=0,period,phase=0}){if(!(a>0&&period>0&&e>=0&&e<1))throw Error("elliptic orbit");const M=((phase+2*Math.PI*t/period)%(2*Math.PI)+2*Math.PI)%(2*Math.PI);let E=e<.8?M:Math.PI;for(let i=0;i<24;i++){const d=(E-e*Math.sin(E)-M)/(1-e*Math.cos(E));E-=d;if(Math.abs(d)<1e-12)break;}return [a*(Math.cos(E)-e),0,a*Math.sqrt(1-e*e)*Math.sin(E)];}
  return {createWorld,solve,verlet,relative,terrain,signal,orbit,matchesState,appendPath};
}
export const {createWorld,solve,verlet,relative,terrain,signal,orbit,matchesState,appendPath}=discoveryKernel();
