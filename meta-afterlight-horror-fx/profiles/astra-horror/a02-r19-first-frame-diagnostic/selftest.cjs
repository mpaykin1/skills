const fs=require('fs'), vm=require('vm'), assert=require('node:assert/strict'), path=require('path');
const source=fs.readFileSync(path.join(__dirname,'first-frame-probe.js'),'utf8');let passed=0;
function eq(a,b){assert.deepEqual(a,b);passed++}
function run(p={}){let rows=[], t=0; const cx={window:{},console:{info:s=>rows.push(JSON.parse(s.slice(9)))},performance:{now:()=>++t},Uint8Array};vm.createContext(cx);vm.runInContext(source,cx);
let nread=0;let gl={drawingBufferWidth:p.w??40,drawingBufferHeight:p.h??55,FRAMEBUFFER_BINDING:1,RGBA:2,UNSIGNED_BYTE:3,getParameter:()=>p.fbo??null,isContextLost:()=>p.lost??false,readPixels(ax,ay,w,h,f,ty,a){nread++;for(let i=0;i<a.length;i+=4){const v=p.flat??((i/4)%256);a[i]=v;a[i+1]=v;a[i+2]=v;a[i+3]=p.alpha??255}}};cx.renderer={getContext:()=>gl,info:{render:{calls:p.calls??5,triangles:p.triangles??137}}};
vm.runInContext('__mark("preview.flag")',cx);eq(cx.window.__A02boot.firstNonempty,null);vm.runInContext('__checkFrame(renderer);__checkFrame(renderer);__checkFrame(renderer);__checkFrame(renderer);',cx);return {rows, diag:cx.window.__A02boot,nread}}
for(const p of [{flat:0},{flat:255},{flat:115},{alpha:0},{calls:0},{triangles:0}]){const z=run(p);eq(z.diag.firstNonempty,null);eq(z.nread,3);eq(z.rows.at(-1).label,'frame.blank')}
for(const p of [{fbo:12},{lost:true},{w:0},{h:0}]){const z=run(p);eq(z.diag.firstNonempty,null);eq(z.nread,0)}
const ok=run();eq(ok.diag.firstNonempty.nonempty,true);eq(ok.nread,1);eq(ok.rows.at(-1).label,'frame.nonempty');
{
 const ctx={window:{},console:{info:()=>{}},performance:{now:()=>1}};vm.createContext(ctx);vm.runInContext(source,ctx);
 const result=vm.runInContext('const o={k:8,onBeforeRender:function(a,b){return this.k+a+b}};__wrapBeforeRender(o,"water.reflectionCallback");let m=o.onBeforeRender(3,7);__diag.framesChecked=1;let j=o.onBeforeRender(4,8);JSON.stringify([m,j,__diag.events.filter(q=>q.label.startsWith("water.")).length]);',ctx);
 eq(result,'[18,20,2]');
}
console.log(JSON.stringify({assertions:passed,negativeScenarios:10,positiveScenarios:1,scope:'synthetic CPU controls, never visual evidence'}));
