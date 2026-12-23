// Кузница визуала — ядро. Один глобальный объект VF, Three.js передаёт игра. Метры и секунды.
(()=>{'use strict';
const VF=globalThis.VF=globalThis.VF||{};
VF.version='1.0.0';
VF.clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
VF.mix=(a,b,t)=>a+(b-a)*t;
VF.smooth=(a,b,x)=>{const t=VF.clamp((x-a)/(b-a));return t*t*(3-2*t);};
VF.damp=(a,b,k,dt)=>b+(a-b)*Math.exp(-k*dt);            // инерция, одинаковая на любом FPS
VF.rng=seed=>{let n=(Number(seed)||1)>>>0;return()=>{n=(n+0x6D2B79F5)>>>0;let t=n;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296;};};
// Пружина с перелётом: рывок щупальца, отдача оружия, качание вывески.
VF.spring=(o,k,target,freq,damping,dt)=>{const v=k+'V';o[v]=o[v]||0;const n=Math.max(1,Math.ceil(dt/.016)),h=dt/n;for(let i=0;i<n;i++){o[v]+=(freq*freq*(target-o[k])-2*damping*freq*o[v])*h;o[k]+=o[v]*h;}return o[k];};
VF.disposeTree=(root,keep=new Set())=>{const g=new Set(),m=new Set();root.traverse(o=>{if(o.geometry)g.add(o.geometry);if(o.material)for(const x of [].concat(o.material))if(!keep.has(x))m.add(x);if(o.isInstancedMesh)o.dispose?.();});root.removeFromParent();for(const x of g)x.dispose();for(const x of m)x.dispose();};
// Данные: в одном HTML лежат в VF.files (base64), в папке берутся по адресу VF.base.
VF.files=VF.files||{};VF.base=VF.base||'data/';
const cache=new Map();
VF.load=async name=>{if(cache.has(name))return cache.get(name);const p=(async()=>{let b;
 if(VF.files[name]){const s=atob(VF.files[name]);b=Uint8Array.from(s,c=>c.charCodeAt(0));}
 else{const r=await fetch(VF.base+name);if(!r.ok)throw Error('Нет файла '+name);b=new Uint8Array(await r.arrayBuffer());}
 if(!name.endsWith('.gz'))return b;
 return new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());})();
 cache.set(name,p);p.catch(()=>cache.delete(name));return p;};
VF.glslNoise=`float vfHash(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float vfNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(vfHash(i),vfHash(i+vec2(1,0)),f.x),mix(vfHash(i+vec2(0,1)),vfHash(i+vec2(1,1)),f.x),f.y);}
float vfFb(vec2 p){return .52*vfNoise(p)+.25*vfNoise(p*2.03+7.)+.13*vfNoise(p*4.17+19.)+.07*vfNoise(p*8.3)+.03*vfNoise(p*16.1);}
`;
})();
