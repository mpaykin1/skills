#!/usr/bin/env node
'use strict';
const fs=require('fs'),vm=require('vm'),assert=require('assert/strict');
const s=fs.readFileSync(process.argv[2],'utf8'),ctx=vm.createContext({assert,console});function blk(p){let a=s.indexOf(p);assert(a>=0,p);let i=s.indexOf('{',a),l=1;while(++i<s.length&&l){if(s[i]==='{')l++;if(s[i]==='}')l--}return s.slice(a,i)}
const names=['scCell','scAllowed','scKey','scRand','scSup','scLight','scRope','scWalk','scLadder','scBuilding','scBuild','frame6','sup6','rope6','registerParkour','packDistrictVertices','bamboo','lash','windQuad'];
let js=s.slice(s.indexOf('const add=(a,b)=>'),s.indexOf('let TT=0;'))+'\n'+blk('class Geo{')+'\n'+['disk','ring','cylc','ell'].map(k=>blk('Geo.prototype.'+k+'=')+';').join('\n')+'\n'+names.map(n=>blk('function '+n+'(')).join('\n');
js+='\n'+s.slice(s.indexOf('const BAMB=['),s.indexOf(';',s.indexOf('const BAMB=['))+1)+s.slice(s.indexOf('const TEXN=['),s.indexOf('const TS=256;'))+`
const dist6=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2]);const SC={size:64,z0:34},SUPS=[],ROPES=[],FR=[],LIGHTS=[],ParkourIds=new WeakMap(),ParkourRegistry=new Map();
const out=[];for(const [i,j] of [[0,1],[-4,-1],[5,-8]]){let c=scBuild(i,j,false),f=new Float32Array(c.g.v);assert(f.every(Number.isFinite));const raw=new Uint32Array(f.buffer),packed=packDistrictVertices(f,13),re=new Uint32Array(packed.vertices.buffer,0,packed.vertices.length);
 assert(packed&&packed.after<packed.prior);for(let k=0;k<raw.length;k++)assert.equal(re[packed.indices[k/13|0]*13+k%13],raw[k]);out.push({i,j,triangles:f.length/39,floatWordsChecked:raw.length,before:packed.prior,after:packed.after,savedPct:+((1-packed.after/packed.prior)*100).toFixed(3)})};console.log(JSON.stringify(out,null,2))
`;
vm.runInContext(js,ctx,{timeout:120000});
