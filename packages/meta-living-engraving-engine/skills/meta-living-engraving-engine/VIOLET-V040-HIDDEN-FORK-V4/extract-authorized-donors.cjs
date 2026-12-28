'use strict';
const fs=require('fs'),zlib=require('zlib'),assert=require('node:assert/strict'),crypto=require('crypto'),path=require('path');
const h=fs.readFileSync(process.argv[2],'utf8'),out=process.argv[3]||path.join(__dirname,'donor-profiles-private.json');
assert(crypto.createHash('sha256').update(h).digest('hex')==='923fd4a9c92065529da927d20200dbf85cf90444d13b71d9fc7c5cfae3258a4b');
const alphabet=Array.from({length:94},(_,i)=>String.fromCharCode(33+i)).filter(c=>!['"',String.fromCharCode(92),'<'].includes(c)).join('');
function gun(s){let v=-1,b=0,n=0,o=[];for(let c of s){let x=alphabet.indexOf(c);if(x<0)throw Error('base91');if(v<0)v=x;else{v+=x*91;b|=v<<n;n+=(v&8191)>88?13:14;do{o.push(b&255);b>>=8;n-=8}while(n>7);v=-1}}if(v>=0)o.push((b|v<<n)&255);return zlib.gunzipSync(Buffer.from(o))}
const scripts=[...h.matchAll(/globalScript\("([^"]*)"\);/g)].map(m=>gun(m[1]).toString());assert(scripts.length===3);
const forest=scripts.find(s=>s.startsWith('const DATA=X_BAG.DATA;'));assert(forest);
const codec=forest.match(/^function (?:XPath|unpackPaths)\(.*$/gm).join('\n'),d=h.split('\n').find(x=>x.startsWith('const X_BAG='));
const data=JSON.parse(d.slice('const X_BAG={"DATA":'.length,d.indexOf('],"CFG"')+1)),entries=data.filter(e=>/^Gnarled tree \d+$/.test(e.name));
const donors=new Function('gun','entries',codec+'\nreturn entries.map(e=>unpackPaths(XPath(e)).find(r=>r[0]==="generic"));')(gun,entries);
assert(donors.length===12&&donors.every(x=>x[1].length===15));
const raw=JSON.stringify(donors),sha=crypto.createHash('sha256').update(raw).digest('hex');assert(sha==='f8498568b657c15d15228e2582e6b5f0c23506027f3bb5b33e5353ccb1810671');
fs.writeFileSync(out,raw);console.log('exact authorized donor profile 12 count, SHA',sha,'private local output only');
