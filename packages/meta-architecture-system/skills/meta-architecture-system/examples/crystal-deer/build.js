#!/usr/bin/env node
// Builds the autonomous crystal-deer route HTML: inlines the engine, the approved elements, the worker glue
// and the shaders into scene.template.html. Usage: node build.js [out.html]
'use strict';
const fs=require('fs'),path=require('path');const here=__dirname,root=path.join(here,'..','..');
const rd=p=>fs.readFileSync(path.join(root,p),'utf8');
const glow=rd('engine/glow-points.glsl'),vs=glow.split('// @@VS\n')[1].split('// @@FS\n')[0].trim(),fsx=glow.split('// @@FS\n')[1].trim();
const parts={ARCHSYS:rd('engine/archsys.js'),ELEMENTS:rd('elements/crystal-elements.js'),GLUE:rd('examples/crystal-deer/geo-glue.js'),MICROGLOW:rd('engine/micro-glow.glsl'),MATERIALS:rd('engine/materials.glsl'),GLOWVS:vs,GLOWFS:fsx};
for(const [k,v] of Object.entries(parts))if(/`|\$\{|<\/script/i.test(v)&&k!=='ARCHSYS'&&k!=='ELEMENTS'&&k!=='GLUE')throw Error(k+' would break the page');
for(const k of ['ARCHSYS','ELEMENTS','GLUE'])if(/<\/script/i.test(parts[k]))throw Error(k+' contains </script');
let h=fs.readFileSync(path.join(here,'scene.template.html'),'utf8');
for(const [k,v] of Object.entries(parts)){const tag='/*@@'+k+'@@*/';if(h.split(tag).length!==2)throw Error('placeholder '+k);h=h.replace(tag,()=>v)}
const out=process.argv[2]||path.join(here,'crystal-deer-system.html');fs.writeFileSync(out,h);
console.log('built',out,(h.length/1024).toFixed(1)+' KB');
