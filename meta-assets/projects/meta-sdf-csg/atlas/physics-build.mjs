import fs from 'node:fs';let h=fs.readFileSync('atlas-sdf-v060.html','utf8');const runtime=fs.readFileSync('atlas-physics.js','utf8');function req(a,b){if(!h.includes(a))throw Error('missing '+a);h=h.replace(a,b)}
req('Atlas · SDF Living Worlds v0.6.0','Atlas · SDF Living Worlds v0.7.0');
req('sdfAssets.push({...a,vao:m.vao,count:ix.length});','const asset={...a,vao:m.vao,count:ix.length,collider:makeCollider(v,ix)};sdfAssets.push(asset);for(let i=0;i<3;i++)spawnOrb(asset,i,"mesh");');
req('sdfLive.push({o,anchor,s:a.s,phase:a.phase,name:p.name})','sdfLive.push({o,anchor,s:a.s,phase:a.phase,name:p.name,index:i})');
req('initSdfLive();initSdfAssets();',runtime+'\ninitSdfLive();initPhysics();initSdfAssets();');
req('drawSdf(E,F,Rt,Up,lens,visible);','drawSdf(E,F,Rt,Up,lens,visible);drawPhysics(E,F,Rt,Up,lens,visible);');
req('</style><canvas',' #physFocus{position:fixed;bottom:max(18px,env(safe-area-inset-bottom));right:18px;width:52px;height:52px;border:1px solid #d3e0c77d;border-radius:50%;background:#13262ad9;color:#d9e6cc;font-size:27px;touch-action:manipulation;z-index:3}</style><button id="physFocus" aria-label="Осмотр физики" title="Physics focus">↧</button><canvas');
req('if(overview){E=[0,145,105];target=[0,0,0]}','if(overview){E=[0,145,105];target=[0,0,0]}if(physicsFocus>=0){let a=physicsStations()[physicsFocus];if(a){target=a.center.slice();let r=Math.max(1.2,a.r);E=add(target,physicsFocus<3?[r*.5,r*4.2,-r*2.7]:[r*1.1,r*1.65,r*2.8]);}}');
fs.writeFileSync('atlas-sdf-v070.html',h);console.log('bytes',Buffer.byteLength(h));
