// Read-only instrumentation: observe actual call parameters without consuming GL error,
// changing bound state, texture contents, rendering, or exception behavior.
(()=>{const proto=globalThis.WebGL2RenderingContext?.prototype;if(!proto)return;
const contexts=new WeakMap(),summary={contexts:0,allocations:0,uploads:0,deletes:0,knownUploads:0,overflows:[],legacyAlloc128:[],legacyAlloc768:[],legacyDeletes128:[],legacyUploads768:[],traceLimit:256};
let id=0,cid=0;const pending=[];const trace=(a,x)=>{if(a.length<summary.traceLimit)a.push(x)};
const lookup=gl=>{let s=contexts.get(gl);if(!s){s={id:++cid,unit:gl.TEXTURE0,binds:new Map(),textures:new WeakMap()};contexts.set(gl,s);summary.contexts++;}return s;};
const norm=(gl,target)=>target>=gl.TEXTURE_CUBE_MAP_POSITIVE_X&&target<=gl.TEXTURE_CUBE_MAP_NEGATIVE_Z?gl.TEXTURE_CUBE_MAP:target;
const key=(gl,s,target)=>s.unit+':'+norm(gl,target);
const entry=(gl,s,target)=>s.binds.get(key(gl,s,target));
const record=(s,t)=>{if(!t)return null;let q=s.textures.get(t);if(!q){q={id:++id,storage:null};s.textures.set(t,q);}return q;};
function wrap(n,observe){const original=proto[n];if(typeof original!=='function')throw Error('missing GL method '+n);Object.defineProperty(proto,n,{value:function(...args){try{observe(this,args)}catch(e){summary.instrumentationError=String(e)}return Reflect.apply(original,this,args)},configurable:true,writable:true});}
wrap('activeTexture',(gl,[unit])=>{lookup(gl).unit=unit});
wrap('bindTexture',(gl,[target,t])=>{let s=lookup(gl);s.binds.set(key(gl,s,target),t);record(s,t)});
wrap('texStorage2D',(gl,[target,levels,internalFormat,w,h])=>{const s=lookup(gl),q=record(s,entry(gl,s,target));if(!q)return;const st={levels:Math.trunc(levels),internalFormat,w,h};q.storage=st;summary.allocations++;if(w===128&&h===128)trace(summary.legacyAlloc128,{id:q.id,context:s.id,...st});if(w===768&&h===768)trace(summary.legacyAlloc768,{id:q.id,context:s.id,...st})});
wrap('texSubImage2D',(gl,args)=>{summary.uploads++;const [target,level,x,y]=args,s=lookup(gl),q=record(s,entry(gl,s,target));if(!q?.storage)return;
 let w,h;if(args.length>=9){w=args[4];h=args[5]}else{const src=args[6];w=src?.videoWidth??src?.naturalWidth??src?.width;h=src?.videoHeight??src?.naturalHeight??src?.height}
 if(!Number.isFinite(w)||!Number.isFinite(h))return;
 const st=q.storage,sw=Math.max(1,Math.floor(st.w/2**level)),sh=Math.max(1,Math.floor(st.h/2**level));const ok=level>=0&&level<st.levels&&x>=0&&y>=0&&x+w<=sw&&y+h<=sh;const z={id:q.id,context:s.id,level,x,y,w,h,allocated:[sw,sh],levels:st.levels,ok};
 summary.knownUploads++;if(w===768&&h===768){trace(summary.legacyUploads768,z);const data=args[8];if(globalThis.crypto?.subtle&&ArrayBuffer.isView(data)){pending.push(crypto.subtle.digest('SHA-256',data).then(v=>{z.sha=Array.from(new Uint8Array(v),x=>x.toString(16).padStart(2,'0')).join('')}).catch(e=>{z.digestError=String(e)}));}}if(!ok)trace(summary.overflows,z);
});
wrap('deleteTexture',(gl,[t])=>{if(!t)return;const s=lookup(gl),q=s.textures.get(t);if(q?.storage){summary.deletes++;if(q.storage.w===128&&q.storage.h===128)trace(summary.legacyDeletes128,{id:q.id,context:s.id,...q.storage});}for(const [k,v] of s.binds)if(v===t)s.binds.delete(k);s.textures.delete(t);});
Object.defineProperty(globalThis,'__immutableUploadPreflight',{value:()=>JSON.parse(JSON.stringify(summary)),configurable:true});
Object.defineProperty(globalThis,'__immutableUploadPreflightWait',{value:async()=>{await Promise.all(pending);return JSON.parse(JSON.stringify(summary))},configurable:true});
})();
