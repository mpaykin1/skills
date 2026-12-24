import sys
src,dst=sys.argv[1],sys.argv[2]
s=open(src,encoding='utf-8').read()
probe='''<script>window.t=1;window.P=2;window.g=3;window.W=4;window.H=5;window.L=6;window.R=7;window.S=8;window.U=9;window.A=10;window.G=11;window.D=12;
window.__E=[];addEventListener('error',e=>__E.push('err:'+e.message+' @'+(e.lineno||'')));addEventListener('unhandledrejection',e=>__E.push('rej:'+(e.reason&&e.reason.message||e.reason)));
const _ce=console.error;console.error=(...a)=>{__E.push('ce:'+a.map(String).join(' ').slice(0,400));_ce(...a)};
window.__D={d:0,t:0,fr:[]};{const P=WebGL2RenderingContext.prototype;for(const k of['drawArrays','drawElements','drawArraysInstanced','drawElementsInstanced']){const o=P[k];P[k]=function(...a){__D.d++;const n=k.endsWith('Instanced')?a[2]*a[4]:(k==='drawArrays'?a[2]:a[1]);__D.t+=k.startsWith('drawArrays')?(k==='drawArraysInstanced'?a[2]*a[3]:a[2]):(k==='drawElementsInstanced'?a[1]*a[4]:a[1]);return o.apply(this,a)}}}
(function g(){if(__D.d)__D.fr.push([__D.d,Math.round(__D.t/3)]);if(__D.fr.length>200)__D.fr.shift();__D.d=0;__D.t=0;requestAnimationFrame(g)})();
window.__F={n:0,t0:0,fps:[]};(function f(ts){const F=window.__F;F.n++;if(!F.t0)F.t0=ts;if(ts-F.t0>2000){F.fps.push(Math.round(F.n*1000/(ts-F.t0)*10)/10);F.n=0;F.t0=ts;if(F.fps.length>30)F.fps.shift()}requestAnimationFrame(f)})(0);</script>'''
s=s.replace('<head>','<head>'+probe,1)
open(dst,'w',encoding='utf-8').write(s)
