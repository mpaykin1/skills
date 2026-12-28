import {makeGarden} from './upstream/src/garden.js';
import {makeShell} from './upstream/src/shell.js';
import fs from 'node:fs';import path from 'node:path';
fs.mkdirSync('results/shaders',{recursive:true});
let pfxV='#version 300 es\nprecision highp float;precision highp int;\n#define attribute in\n#define varying out\n#define texture2D texture\nuniform mat4 modelViewMatrix,projectionMatrix;uniform mat3 normalMatrix;in vec3 position,normal;in vec2 uv;\n';
let pfxF='#version 300 es\nprecision highp float;precision highp int;\n#define varying in\n#define texture2D texture\nlayout(location=0)out vec4 pc_fragColor;\n#define gl_FragColor pc_fragColor\n';
let rows=[];for(let [g,label]of [[makeShell(3,{},false),'SHELL'],[makeGarden(3,{},false),'GARDEN']])g.traverse(o=>{if(!o.isMesh)return;let m=o.material,kind=label==='SHELL'?'SHELL':Object.keys(m.defines).find(k=>k!=='STUDY'),defs=Object.entries(m.defines).map(([k,v])=>'#define '+k+' '+v).join('\n')+'\n';
 let vs=pfxV+defs+m.vertexShader,fsrc=pfxF+defs+m.fragmentShader;fs.writeFileSync('results/shaders/'+kind+'.vert',vs);fs.writeFileSync('results/shaders/'+kind+'.frag',fsrc);
 let vPick='uniform float pickBase; varying float vPickId;\n'+m.vertexShader.replace('void main(){','void main(){ vPickId=pickBase+float(gl_InstanceID);');
 let fPick='varying float vPickId;\nvoid main(){float id=floor(vPickId+.5),d=floor(gl_FragCoord.z*65535.+.5);gl_FragColor=vec4(mod(id,256.)/255.,floor(id/256.)/255.,mod(d,256.)/255.,floor(d/256.)/255.);}';
 fs.writeFileSync('results/shaders/pick-'+kind+'.vert',pfxV+defs+vPick);fs.writeFileSync('results/shaders/pick-'+kind+'.frag',pfxF+defs+fPick);rows.push(kind)
});console.log(rows)
