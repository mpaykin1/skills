import {WorldAdapter} from './world-adapter.mjs';
// Browser-only static inspection; imported scripts are never executed here.
export function inspectHTML(html, baseURL){
 const doc=new DOMParser().parseFromString(html,'text/html');
 const resolve=s=>{try{return new URL(s,baseURL).href}catch{return s}};
 const scripts=[...doc.querySelectorAll('script')].map((s,i)=>({index:i,type:s.type||'classic',src:s.getAttribute('src')?resolve(s.getAttribute('src')):null,code:s.getAttribute('src')?null:s.textContent}));
 const code=scripts.map(s=>s.code||s.src||'').join('\n');
 const resources=[...new Set([...doc.querySelectorAll('img[src],audio[src],video[src],source[src],link[href],script[src]')].map(e=>resolve(e.getAttribute('src')||e.getAttribute('href'))))];
 const signals={three:/\bTHREE\b|three(?:\.module|\.min|@|\/)/i.test(code),animationLoop:/requestAnimationFrame|setAnimationLoop/.test(code),physics:/Rapier|CANNON|Ammo|Matter\./i.test(code),input:/keydown|pointerdown|touchstart|addEventListener/.test(code),renderer:/WebGLRenderer|WebGPURenderer|getContext\s*\(/.test(code)};
 return {title:doc.title,baseURL,scripts,resources,signals,canvasCount:doc.querySelectorAll('canvas').length,requiresAdapter:true};
}
export function dependencyConflicts(manifests){
 const versions=new Map();for(const m of manifests)for(const s of m.scripts){if(!s.src)continue;const match=s.src.match(/(?:three|three-mesh-bvh|rapier|meshoptimizer)@([^/]+)/i);if(!match)continue;const name=match[0].split('@')[0].toLowerCase();if(!versions.has(name))versions.set(name,new Set());versions.get(name).add(match[1]);}return [...versions].filter(([,v])=>v.size>1).map(([name,v])=>({name,versions:[...v]}));
}
export function connectImportedWorld(id,manifest,hooks){
 if(!manifest?.requiresAdapter)throw Error('Missing inspection manifest');
 // Explicit source-specific hooks prevent executing unknown HTML or creating isolated iframe worlds.
 return new WorldAdapter(id,hooks);
}
