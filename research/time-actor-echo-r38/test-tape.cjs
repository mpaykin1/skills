const fs=require('fs'),assert=require('assert/strict');const create=Function(fs.readFileSync(require('path').join(__dirname,'echo-tape.js'),'utf8')+';return createEchoTape')();let e=create(),n=0;
let sample=i=>({invView:[1,0,0,0,0,1,0,0,0,0,1,0,i/30,1.51,7,1],pose:[1,1,0,0,i/15,0,1],aspect:1.6});
assert.equal(e.toggle(),'record');for(let i=0;i<120;i++){let s=sample(i);assert.equal(e.tick(1/30,s),null);s.invView[12]=999;n++}
assert.equal(e.stats().frames,120);assert.equal(e.toggle(),'replay');
let old=-1;for(let i=0;i<119;i++){let r=e.tick(1/30);assert(r.index>=old);assert.equal(r.eye[0],r.index/30);assert.equal(r.pose[4],r.index/15);old=r.index;n+=3}
e.tick(1/30);e.tick(1/30);assert.equal(e.stats().mode,'idle');assert.equal(e.stats().frames,0);
for(let j=0;j<50;j++){e.toggle();for(let i=0;i<185;i++){e.tick(1/30,sample(i));assert(e.stats().frames<=360);n++}e.stop()}
assert.equal(e.stats().frames,0);e.toggle();e.tick(-1,sample(0));assert.equal(e.stats().frames,0);e.tick(.1,{invView:[],pose:[],aspect:1});assert.equal(e.stats().frames,0);e.toggle();assert.equal(e.stats().mode,'idle');
console.log(JSON.stringify({checks:n,originalSamplesExact:true,bounded:true,noMutation:true,negativeInputRejected:true}));
