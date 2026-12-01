// NOCTURNE runtime helpers. Inputs must be captured from actual authoritative engine state, never authored PASS flags.
export function motionErrors(s,eps=0.002){
 const e=[],finite=(...v)=>v.every(Number.isFinite),positive=n=>Number.isFinite(n)&&n>0;
 if(!Array.isArray(s)||!s.length||!positive(eps)||eps>0.002)return ["motion: missing samples or excessive tolerance"];
 let seen=new Set();
 for(const q of s){
  if(!q||!positive(q.dt)||!positive(q.units_per_meter)||!finite(q.x0,q.z0,q.x1,q.z1,q.speed_mps)||q.speed_mps<0||typeof q.clip!=="string"){e.push("motion: malformed sample");continue}
  seen.add(q.clip);
  const actual=Math.hypot(q.x1-q.x0,q.z1-q.z0),expected=q.speed_mps*q.units_per_meter*q.dt;
  if(Math.abs(actual-expected)>eps)e.push(`motion ${q.clip}: displacement ${actual} expected ${expected}`);
 }
 for(const c of ["walk","run","start","stop"])if(!seen.has(c))e.push("motion: missing "+c);
 return e;
}

export function onceErrors(samples){
 if(!Array.isArray(samples)||!samples.length)return ["once: missing samples"];
 const e=[];
 for(const q of samples)if(!q||!Number.isFinite(q.elapsed_s)||!Number.isFinite(q.duration_s)||q.duration_s<=0||q.elapsed_s<q.duration_s||!Number.isInteger(q.frame_count)||q.frame_count<1||q.frame!==q.frame_count-1||q.actual_clip!==q.requested_clip||!q.requested_clip)e.push("once: final frame not held or sample invalid");
 return e;
}

export function nearestErrors(samples){
 const e=[];
 if(!Array.isArray(samples)||samples.length<2)return ["targets: missing distinct scenarios"];
 const selected=new Set();
 for(const q of samples){
  if(!q||!Array.isArray(q.candidates)||!Number.isFinite(q.x)||!Number.isFinite(q.y)||!Number.isFinite(q.radius)||q.radius<=0){e.push("targets: malformed sample");continue}
  const candidates=q.candidates.filter(c=>c&&c.eligible===true);
  if(candidates.some(c=>typeof c.id!=="string"||!c.id||!Number.isFinite(c.x)||!Number.isFinite(c.y))){e.push("targets: invalid candidate");continue}
  const sorted=candidates.map(c=>({id:c.id,d:Math.hypot(c.x-q.x,c.y-q.y)})).filter(c=>c.d<=q.radius).sort((a,b)=>a.d-b.d||(a.id<b.id?-1:a.id>b.id?1:0));
  const expected=sorted[0]?.id??null;
  if(q.actual_target_id!==expected)e.push("targets: expected "+expected+", observed "+q.actual_target_id);
  selected.add(expected);
 }
 if(selected.size<2||!selected.has(null))e.push("targets: test must include eligible and outside-radius cases");
 return e;
}

export function roofErrors(samples){
 if(!Array.isArray(samples)||!samples.length)return ["geometry: missing roof samples"];
 return samples.flatMap(q=>{
  if(!q||![q.base_y,q.bound_max_y,q.scale,q.surface_y].every(Number.isFinite)||q.scale<=0)return ["geometry: malformed roof"];
  return Math.abs(q.base_y+q.bound_max_y*q.scale-q.surface_y)<=0.001?[]:["geometry: roof not derived from bounds"];
 });
}

export function stairErrors(samples){
 if(!Array.isArray(samples)||!samples.length)return ["geometry: missing stair samples"];
 const e=[];
 for(const q of samples)if(!q||![q.base_y,q.origin_row,q.alpha_row,q.px_per_unit,q.scale,q.surface_y].every(Number.isFinite)||q.scale<=0||q.px_per_unit<=0||Math.abs(q.base_y+(q.origin_row-q.alpha_row)/q.px_per_unit*q.scale-q.surface_y)>0.001)e.push("geometry: stair not derived from alpha");
 return e;
}
export async function installBrowserGuard(page){
 const errors=[];
 page.on("pageerror",e=>errors.push(String(e)));
 await page.addInitScript(()=>{
  const keys=["t","P","g","W","H"], tokens={};
  for(const k of keys){const token=Object.freeze({sentinel:k});tokens[k]=token;Object.defineProperty(window,k,{value:token,writable:true,configurable:true})}
  const calls=[];
  for(const method of ["fillText","strokeText"]){const original=CanvasRenderingContext2D.prototype[method];CanvasRenderingContext2D.prototype[method]=function(s,...args){if(String(s).trim())calls.push(String(s));return original.call(this,s,...args)}}
  Object.defineProperty(window,"__metaNocturneA2Probe",{value:{keys,tokens,calls},configurable:false});
 });
 return {
  errors,
  async inspect(menuSelector){
   const observed=await page.evaluate(selector=>{
    const p=window.__metaNocturneA2Probe;
    if(!p)return {missing:true};
    const visible=el=>{
     for(let x=el;x&&x.nodeType===1;x=x.parentElement){const st=getComputedStyle(x);if(st.display==="none"||st.visibility!=="visible"||Number(st.opacity)===0)return false}
     return true;
    };
    const onScreen=r=>r.width>0&&r.height>0&&r.right>0&&r.bottom>0&&r.left<innerWidth&&r.top<innerHeight;
    const text=[],generated=[];
    const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
    while(w.nextNode()){const n=w.currentNode,el=n.parentElement;if(!n.textContent.trim()||!el||el.closest("script,style,template,button,[role=button]")||!visible(el))continue;const range=document.createRange();range.selectNodeContents(n);if([...range.getClientRects()].some(onScreen))text.push(n.textContent.trim())}
    for(const el of document.body.querySelectorAll("*"))if(visible(el)&&!el.closest("button,[role=button]")&&onScreen(el.getBoundingClientRect()))for(const ps of ["::before","::after"]){const c=getComputedStyle(el,ps).content;if(c&&c!=="none"&&c!=="normal"&&c!=='""'&&c!=="''"&&!c.startsWith("url("))generated.push(c)}
    const menu=document.querySelector(selector),r=menu?.getBoundingClientRect();
    const canaries=p.keys.filter(k=>window[k]!==p.tokens[k]);
    return {canaries,text,generated,canvasText:p.calls.splice(0),menu:r&&visible(menu)?{left:r.left,right:r.right,top:r.top,bottom:r.bottom,w:innerWidth,h:innerHeight}:null};
   },menuSelector);
   const failures=[...errors];
   if(observed.missing)return [...failures,"browser: guard not initialized"];
   if(observed.canaries.length)failures.push("browser: globals overwritten "+observed.canaries.join(","));
   if(observed.text.length||observed.generated.length||observed.canvasText.length)failures.push("screen: visible text detected; inspect recorded frame for intentional clipped/offscreen canvas calls");
   const m=observed.menu;
   if(!m||m.left<m.w/2||m.top<0||m.top>m.h/4||m.right>m.w+1||m.bottom>m.h)failures.push("screen: menu not at top right");
   return failures;
  }
 };
}
