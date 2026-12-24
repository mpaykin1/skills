const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('assert');
let sibling=path.join(__dirname,'light-p4.js'),s=fs.readFileSync(fs.existsSync(sibling)?sibling:path.join(__dirname,'../runtime/light-p4.js'),'utf8'),q=vm.createContext({});vm.runInContext(s.slice(s.indexOf('function lbContactFactor'),s.indexOf('function lbContact(root)')),q);
let n=0,anchors=[[-2,-1,.325,.325],[2,-1,.325,.325],[-2,1,.325,.325],[2,1,.325,.325]];
for(let i=0;i<101;i++)for(let j=0;j<21;j++){let v=q.lbContactFactor(-2+i*.01,-1,.50-j*.01,.50,anchors);assert(v>=.69-1e-10&&v<=1);if(j>=10)assert.equal(v,1);n++;}
assert(q.lbContactFactor(-2,-1,.5,.5,anchors)<q.lbContactFactor(-1,-1,.5,.5,anchors));assert.equal(q.lbContactFactor(0,0,.5,.5,anchors),1);
let f=0;for(let power of [0,1,8,60,500])for(let r of [0,.2,.5,1])for(let a of [0,.25,.5,1])for(let d of [.2,1,3,10]){let x=q.lbFlux(power,r,a,4,d,1);assert(x>=0&&x<=18);assert(q.lbFlux(power,r,a,4,d*2,1)<=x);assert(q.lbFlux(power,r,a,4,d,0)===0);f++;}
let rejects=0;for(let a of [[NaN,1,1,1,1],[-1,1,1,1,1],[1,2,1,1,1],[1,1,-1,1,1],[1,1,1,1,0],[1,1,1,1,1,1.5]])try{q.lbFlux(...a)}catch{rejects++}assert.equal(rejects,6);assert.throws(()=>q.lbContactFactor(0,0,.5,.5,[]));console.log(JSON.stringify({contactCases:n,fluxCases:f,rejected:7}));
