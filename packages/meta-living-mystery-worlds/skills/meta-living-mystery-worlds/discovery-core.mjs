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
  function createWorld({seed=1,period=1320,initial={},events=[],laws=[],actions={},listeners=[]}={}){
    if(!Number.isSafeInteger(period)||period<1)throw Error("period ticks");
    const original=clone(initial),ordered=events.map((e,i)=>({...e,i})).sort((a,b)=>a.at-b.at||a.i-b.i),journal=[],hypotheses=new Map();
    let state=clone(original),tick=0,cycle=0,ended=false;
    const view=()=>({seed,tick,cycle,ended,state:clone(state)});
    function reset(){if(ended)return false;state=clone(original);tick=0;cycle++;return true;}
    function step(n=1){if(!Number.isSafeInteger(n)||n<0)throw Error("ticks");for(let i=0;i<n&&!ended;i++){tick++;for(const law of laws)law(state,{seed,tick,cycle});for(const e of ordered)if(e.at===tick&&(!e.when||e.when(state)))e.apply(state,{seed,tick,cycle});if(listeners.length)safeInvoke(listeners,[view()]);if(tick>=period)reset();}return view();}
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

/* Selective adaptations, MIT notices:
Outer-Wilds-New-Horizons/new-horizons @ 5611a9ce01f881d8798de5c0342f99ba3cee3e47
NewHorizons/Components/Orbital/Gravity.cs blob 9d7dc4087c4e45702a6259ebfaf411c384fb7989
MIT License

Copyright (c) 2021-2023 New Horizons Team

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


ow-mods/owml @ d58505f01d37630e71152ef0b78921b3d2c08f4f
src/OWML.Utils/EventExtensions.cs blob 1384de684a2c0ca8ac3fb1c03dbb5c2942e24935
MIT License

Copyright (c) 2019 - 2021 Aleksander Waage (AmazingAlek), Ricardo Lopes (Raicuparta), Henry Pointer (_nebula / misternebula), and TAImatem.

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

0xWerz/ephemera @ e9e0a38448deb70907563d47d4e0648e9f79356f
unreal/Source/Ephemera/Public/SimulationMath.h blob 4e1f847d87e16c09fe9846e6e25b2ab2823f2cec
MIT License

Copyright (c) 2026 0xWerz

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


DigitalPulseSoftware/ThisSpaceOfMine @ 3a71337c2a530677a9a3a1b4154dbc3361f005a7
src/CommonLib/Chunk.cpp blob fb0119140b656c6e48776d753bda52615e474f32
Copyright (C) 2026 Jérôme "SirLynix" Leclercq
MIT License

Copyright (c) 2023 DigitalPulseSoftware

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


orbitersim/orbiter @ 1f4bde6ea00980a2c9dc7b984e17c6d61fc021ff
OVP/D3D9Client/samples/DrawOrbits/Tools.cpp blob 6fe3f22f8144160f1520168159eebd4b22c0b650
Copyright (c) 2021-2026 Jarmo Nikkanen
MIT License

Copyright (c) 2000-2026 Martin Schweiger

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


XenoverseUp/procedural-planets @ 82df52b810edb6a59b7df5d1c39f97708132526e
src/lib/noise.ts blob 22acb36acea56654ac5f6d14debdb3a0239222a3
MIT License

Copyright (c) 2024 Muhammed Can Durmus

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
function worldAdapters(){
  // New Horizons Gravity(BaseModule): infer gravity parameter from surface acceleration.
  function surfaceMass(g,r,power=2,G=1){if(!(r>0&&G>0&&g>=0&&[1,2].includes(power)))throw Error("gravity");return {mass:g*Math.pow(r,power)/G,power};}
  // OWML SafeInvoke: errors from one listener never suppress other listeners.
  function safeInvoke(listeners,args=[],onError=()=>{}){const errors=[];for(const fn of [...listeners]){try{fn(...args);}catch(e){errors.push(e);try{onError(e);}catch{}}}return errors;}
  // EphemeraSim::Gravity, ChangeFrameVelocity, Dilation: plain numeric vectors, no Unreal runtime.
  function bodyGravity(offset,radius,surface,maximum=Infinity){const distance=Math.hypot(...offset);if(distance<.001||radius<=0)return [0,0,0];const g=distance>=radius?surface*radius*radius/(distance*distance):surface*distance/radius;return offset.map(x=>x*Math.min(g,maximum)/distance);}
  function changeFrameVelocity(relative,oldPointVelocity,newPointVelocity){return relative.map((v,i)=>v+oldPointVelocity[i]-newPointVelocity[i]);}
  function dilation(radius,depths){if(!depths.length)return 1;let previous=depths[0];if(!(previous.radius>0))throw Error("radius");if(radius>=previous.radius){const alpha=Math.max(0,Math.min(1,(radius-previous.radius)/(previous.radius*.6)));return previous.factor+(1-previous.factor)*alpha;}for(let i=1;i<depths.length;i++){const current=depths[i];if(!(current.radius<previous.radius))throw Error("descending radii required");if(radius>=current.radius){const alpha=(radius-current.radius)/(previous.radius-current.radius);return current.factor+(previous.factor-current.factor)*alpha;}previous=current;}return previous.factor;}
  // This Space Of Mine Chunk::ComputeBlockCorners and Serialize palette concept. Browser layout, 8/16-bit indexes.
  function blockCorners(indices,size,blockSize){const p=indices.map((n,i)=>(n-size[i]*.5)*blockSize);return Array.from({length:8},(_,i)=>[p[0]+(i&1)*blockSize,p[2]+((i>>1)&1)*blockSize,p[1]+((i>>2)&1)*blockSize]);}
  function packChunk(blocks){const counts=new Map();for(const id of blocks)counts.set(id,(counts.get(id)||0)+1);const palette=[...counts.keys()];if(palette.length>65536)throw Error("palette overflow");const index=new Map(palette.map((id,i)=>[id,i])),data=palette.length<=256?new Uint8Array(blocks.length):new Uint16Array(blocks.length);let i=0;for(const id of blocks)data[i++]=index.get(id);return {palette,data};}
  function unpackChunk({palette,data}){return Array.from(data,i=>{if(i>=palette.length)throw Error("invalid palette index");return palette[i];});}
  // Orbiter Tools.cpp PQW. Left-handed cross, caller supplies orthonormal i/k axes.
  function orbitalBasis(lan,inc,agp,i=[1,0,0],k=[0,0,1]){const sl=Math.sin(lan),cl=Math.cos(lan),ca=Math.cos(agp),sa=Math.sin(agp),si=Math.sin(inc),ci=Math.cos(inc),j=[k[2]*i[1]-k[1]*i[2],k[0]*i[2]-k[2]*i[0],k[1]*i[0]-k[0]*i[1]];return {p:i.map((v,n)=>v*(cl*ca-sl*ci*sa)+j[n]*(sl*ca+cl*ci*sa)+k[n]*(si*sa)),q:i.map((v,n)=>v*(-cl*sa-sl*ci*ca)+j[n]*(-sl*sa+cl*ci*ca)+k[n]*(si*ca))};}
  // Procedural Planets RidgidNoiseFilter.evaluate: inject deterministic noise3D, avoid importing simplex-noise/Three.js.
  function ridgedTerrain(point,noise3D,{strength=1,roughness=2,center=[0,0,0],persistence=.5,baseRoughness=1,minValue=1.22,layerCount=4}={}){let noise=0,frequency=baseRoughness,amplitude=1,weight=1;for(let i=0;i<layerCount;i++){const p=point.map((n,k)=>n*frequency+center[k]);let v=(1-Math.abs(noise3D(...p)))**2;v*=weight;weight=v;noise+=v*amplitude;frequency*=roughness;amplitude*=persistence;}return Math.max(0,noise-minValue)*strength;}
  return {surfaceMass,safeInvoke,bodyGravity,changeFrameVelocity,dilation,blockCorners,packChunk,unpackChunk,orbitalBasis,ridgedTerrain};
}
export const {surfaceMass,safeInvoke,bodyGravity,changeFrameVelocity,dilation,blockCorners,packChunk,unpackChunk,orbitalBasis,ridgedTerrain}=worldAdapters();
