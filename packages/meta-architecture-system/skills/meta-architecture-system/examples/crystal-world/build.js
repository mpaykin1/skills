#!/usr/bin/env node
// Builds the autonomous crystal-world HTML: inlines the engine, the world graph (ArchWorld), the approved
// elements, the world elements (terraces, falls, dragon), the worker glue and the shaders into
// scene.template.html. Usage: node build.js [out.html]
'use strict';
const fs=require('fs'),path=require('path');const here=__dirname,root=path.join(here,'..','..');
const rd=p=>fs.readFileSync(path.join(root,p),'utf8');
const glow=rd('engine/glow-points.glsl'),vs=glow.split('// @@VS\n')[1].split('// @@FS\n')[0].trim(),fsx=glow.split('// @@FS\n')[1].trim();
const parts={ARCHSYS:rd('engine/archsys.js'),ELEMENTS:rd('elements/crystal-elements.js'),WELEMENTS:rd('elements/world-elements.js'),GLUE:rd('examples/crystal-deer/geo-glue.js'),WGLUE:rd('examples/crystal-world/geo-glue-world.js'),WORLD:rd('engine/world.js'),
  MICROGLOW:rd('engine/micro-glow.glsl'),MATERIALS:rd('engine/materials.glsl'),GLOWVS:vs,GLOWFS:fsx};
const code=['ARCHSYS','ELEMENTS','WELEMENTS','GLUE','WGLUE','WORLD'];
for(const [k,v] of Object.entries(parts))if(!code.includes(k)&&/`|\$\{|<\/script/i.test(v))throw Error(k+' would break the page');
for(const k of code)if(/<\/script/i.test(parts[k]))throw Error(k+' contains </script');
let h=fs.readFileSync(path.join(here,'scene.template.html'),'utf8');
for(const [k,v] of Object.entries(parts)){const tag='/*@@'+k+'@@*/';if(h.split(tag).length!==2)throw Error('placeholder '+k);h=h.replace(tag,()=>v)}
const out=process.argv[2]||path.join(here,'crystal-world.html');fs.writeFileSync(out,h);
console.log('built',out,(h.length/1024).toFixed(1)+' KB');
