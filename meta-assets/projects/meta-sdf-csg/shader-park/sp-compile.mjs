import fs from 'node:fs';import {sculptToGLSL,sculptureStarterCode,uniformsToGLSL} from 'shader-park-core';
const presets=JSON.parse(fs.readFileSync('sp-presets.json','utf8'));
for(const p of presets){let x=sculptToGLSL(p.code);console.log(p.name,JSON.stringify(x.error),x.geoGLSL?.length,x.colorGLSL?.length);if(x.error)throw Error(JSON.stringify(x.error));p.geo=x.geoGLSL;p.color=x.colorGLSL;p.uniforms=uniformsToGLSL(x.uniforms)}
fs.writeFileSync('sp-compiled.json',JSON.stringify({starter:sculptureStarterCode,presets}));
