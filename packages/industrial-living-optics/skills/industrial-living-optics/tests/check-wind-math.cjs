const fs=require('fs'),vm=require('vm'),assert=require('assert/strict'),path=require('path');
const src=fs.readFileSync(process.argv[2]||(fs.existsSync(path.join(__dirname,'wind-p6.js'))?path.join(__dirname,'wind-p6.js'):path.join(__dirname,'../runtime/wind-p6.js')),'utf8').split('const WI6=')[0];const c={};vm.createContext(c);vm.runInContext(src,c);
let count=0,extreme=0,maxLengthError=0,minClear=Infinity;
for(let seed=0;seed<48;seed++)for(let k of ['wire','sign'])for(let side of [-1,1]){let prior=null;for(let i=0;i<=480;i++){let t=i*.05,a=c.wi6Angle(t,seed,k),ang=-side*(.27+.70*a);assert.ok(Number.isFinite(a)&&Math.abs(a)<= (k==='wire'?.36:.26)+1e-10);assert.ok(ang*side<0);extreme=Math.max(extreme,Math.abs(ang));if(prior!==null)assert.ok(Math.abs(ang-prior)<.075);prior=ang;count++;
 if(k==='wire'&&i%24===0){let points=c.wi6Path(5.4,.61,32),q=points.map(([x,y])=>[x,y*Math.cos(ang),y*Math.sin(ang)]),L=s=>s.slice(1).reduce((a,p,j)=>a+Math.hypot(...p.map((v,k)=>v-s[j][k])),0);maxLengthError=Math.max(maxLengthError,Math.abs(L(points)-L(q)));assert.ok(q[0][1]===0&&q.at(-1)[1]===0);for(let p of q)minClear=Math.min(minClear,side*(side*1.25+p[2])-1.15-.047);}}}
assert.ok(minClear>.05&&maxLengthError<1e-10);
for(let a of [[NaN,1,'wire'],[0,Infinity,'wire'],[0,1,'invalid']])assert.throws(()=>c.wi6Angle(...a));
for(let a of [[0,.1,32],[4,4,32],[4,.3,0],[NaN,.2,4],[3,.4,4.5],[4,0,32]])assert.throws(()=>c.wi6Path(...a));
console.log(JSON.stringify({pass:true,count,extreme,maxLengthError,minClear,negative:9}));
