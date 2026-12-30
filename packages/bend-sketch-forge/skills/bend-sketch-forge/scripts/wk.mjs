// WebKit (движок iPhone, WebKitGTK) через WebDriver: node wk.mjs файл.html outdir
import fs from 'fs';import {spawn} from 'child_process';
const file=process.argv[2],out=process.argv[3];fs.mkdirSync(out,{recursive:true});
const html=fs.readFileSync(file,'utf8').replace('<head>','<head><script>for(const n of["t","P","g","W","H","S","R","G","M4","V3","MX","A","B"])window[n]={busy:1};window.__errs=[];addEventListener("error",e=>__errs.push(String(e.message)));</script>');
const tf=out+'/wk-test.html';fs.writeFileSync(tf,html);
const X=spawn('Xvfb',[':99','-screen','0','1280x900x24'],{stdio:'ignore'});await new Promise(r=>setTimeout(r,800));
const D=spawn('WebKitWebDriver',['--port=4455'],{stdio:'ignore',env:{...process.env,DISPLAY:':99'}});await new Promise(r=>setTimeout(r,1200));
const base='http://127.0.0.1:4455';const rq=async(m,u,b)=>{const r=await fetch(base+u,{method:m,headers:{'content-type':'application/json'},body:b?JSON.stringify(b):undefined});return (await r.json()).value;};
let sid;try{
 const s=await rq('POST','/session',{capabilities:{alwaysMatch:{browserName:'MiniBrowser','webkitgtk:browserOptions':{binary:'/usr/lib/x86_64-linux-gnu/webkit2gtk-4.1/MiniBrowser',args:['--automation','--enable-webgl=true']}}}});
 sid=s.sessionId;if(!sid)throw new Error(JSON.stringify(s));
 const ex=async(code)=>rq('POST',`/session/${sid}/execute/sync`,{script:code,args:[]});
 const shot=async n=>{const b=await rq('GET',`/session/${sid}/screenshot`);fs.writeFileSync(`${out}/${n}.png`,Buffer.from(b,'base64'));};
 await rq('POST',`/session/${sid}/window/rect`,{width:1100,height:800});
 await rq('POST',`/session/${sid}/url`,{url:'file://'+fs.realpathSync(tf)});
 const W=ms=>new Promise(r=>setTimeout(r,ms));await W(6000);
 console.log('ua',await ex('return navigator.userAgent'));
 console.log('webgl2',await ex('const c=document.createElement("canvas");const g=c.getContext("webgl2");return !!g&&[!!g.getExtension("EXT_color_buffer_float"),!!g.getExtension("EXT_color_buffer_half_float")].join(",")'));
 console.log('state',JSON.stringify(await ex('return window.BendSketchForge&&BendSketchForge.state()')));await shot('wk-01-demo');
 await ex('BendSketchForge.sample()');await W(6000);console.log('sample',JSON.stringify(await ex('return BendSketchForge.state()')));await ex('BendSketchForge.view(.6,.35)');await W(2500);await shot('wk-02-sample');
 await ex('BendSketchForge.creature()');await W(6000);console.log('creature',JSON.stringify(await ex('return BendSketchForge.state()')));await shot('wk-03-creature');
 console.log('glb',await ex('const b=BendSketchForge.glb();return b?b.byteLength:0'));
 // v1.1 «Оживить»: кости, движения, живой GLB
 await ex('BendSketchForge.anim("bones");BendSketchForge.view(0,.08,4.8)');await W(2500);console.log('rig',JSON.stringify(await ex('return BendSketchForge.rig()')));await shot('wk-05-bones');await ex('BendSketchForge.anim("bones")');
 for(const m of['walk','wave','dance']){await ex('BendSketchForge.anim("'+m+'");BendSketchForge.view(.5,.12,4.8)');await W(3000);console.log(m,JSON.stringify(await ex('return BendSketchForge.animState()')));await shot('wk-06-'+m);}
 console.log('anim glb',await ex('const b=BendSketchForge.animGLB();return b?b.length:0'));
 for(let k=0;k<2;k++){console.log('lose',await ex('const c=document.querySelector("#stage canvas");const g=c.getContext("webgl2");const x=g&&g.getExtension("WEBGL_lose_context");if(x)x.loseContext();return !!x'));await W(3000);console.log('after',JSON.stringify(await ex('return BendSketchForge.state()')));await shot('wk-04-lost-'+k);}
 console.log('errors',JSON.stringify(await ex('return window.__errs')));
}catch(e){console.log('FAIL',e.message);}finally{if(sid)await rq('DELETE',`/session/${sid}`).catch(()=>{});D.kill();X.kill();}
