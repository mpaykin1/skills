import fs from 'node:fs';import assert from 'node:assert/strict';
const {srcSHA,samples,frames}=JSON.parse(fs.readFileSync('trace.json'));
const bit=(m,i)=>(Math.floor(m/2**i)%2)===1;
function expected(f){return f.action!==4?0:f.tick===1e6||f.tick<=320000?1:f.tick<780000?2:3}
function valid(f){
 if(![4,6].includes(f.count)||f.action>4||f.tick>1e6)return 1;
 if(f.phase!==expected(f))return 2;
 if(f.mask>=2**f.count)return 3;
 let n=Array.from({length:f.count},(_,i)=>Number(bit(f.mask,i))).reduce((a,b)=>a+b);
 if(f.action===4?(f.phase===2?n!==0:n!==f.count):f.action===0?n!==f.count:n<2)return 4;
 if(f.bone<0||f.bone>100)return 5;
 for(let i=0;i<f.count;i++){if(f.ground[i]<0)return 6;if(bit(f.mask,i)&&f.ground[i]>1)return 7;if(f.action===4&&f.phase===2&&f.ground[i]<=0)return 8}
 if(f.action===4&&(f.phase===1&&f.tick!==1e6&&f.root!==0||f.phase===3&&f.root!==380000||f.tick===1e6&&f.root!==380000||f.phase===2&&(f.root<=0||f.root>=380000)))return 9;
 return 0;
}
function edge(a,b){
 if(a.count!==b.count||a.action!==b.action||b.tick<=a.tick)return 10;
 if(valid(a)||valid(b))return 11;
 if(a.action===4){if(b.tick===1e6?(a.phase!==3||b.phase!==1):b.phase<a.phase||b.phase>a.phase+1)return 12;if(b.root<a.root)return 13;}
 if(a.action!==0)for(let i=0;i<a.count;i++)if(bit(a.mask,i)&&bit(b.mask,i)&&(Math.abs(a.worldZ[i]-b.worldZ[i])>2||Math.abs(a.worldX[i]-b.worldX[i])>2))return 14;
 return 0;
}
let jumpAir=0,jumpGround=0,edges=0,mutations={};
for(let i=0;i<frames.length;i++){
 let f=frames[i];assert.equal(valid(f),0);if(f.action===4){if(f.phase===2)jumpAir++;else jumpGround++}
 if(i>0&&f.count===frames[i-1].count&&f.action===frames[i-1].action){assert.equal(edge(frames[i-1],f),0);edges++}
 for(let k=0;k<4;k++){let m=structuredClone(f),code=[6,3,2,5][k];if(k===0)m.ground[0]=-1000;else if(k===1)m.mask+=2**f.count;else if(k===2)m.phase=5;else m.bone=1000;assert.equal(valid(m),code);mutations[code]=(mutations[code]||0)+1}
}
const allowed=new Map([['0:0',1],['1:0',1],['1:1',2],['2:1',2],['2:2',3],['3:2',3],['3:3',4]]);
let accept=0,reject=0,complete=0;
for(let i=0;i<4096;i++){let s=0,word=i;for(let j=0;j<6;j++){let ev=word%4;word=Math.floor(word/4);s=allowed.get(s+':'+ev)??99;if(s===99)break}if(s===99)reject++;else accept++;if(s===4)complete++;}
let r={srcSHA,actualSkinSamples:samples,frames:frames.length,edges,jumpAir,jumpGround,mutations,model:{sequences:4096,accept,reject,complete}};console.log(JSON.stringify(r,null,2));fs.writeFileSync('parity.json',JSON.stringify(r,null,2));
