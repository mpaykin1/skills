import * as THREE from 'three';import {radialShell} from './volume-shell.mjs';import {foldedPanel} from './folded-panel.mjs';import {closedSurfaceAudit} from './closed-surface-audit.mjs';import assert from 'node:assert/strict';
const n=(x,y,z)=>Math.sin(x*1.39+y*.77+z*2.31)*.4;
let a=radialShell(THREE,n,{rx:.35,rz:.29,height:.28,seed:13}),b=radialShell(THREE,n,{rx:.35,rz:.29,height:.28,seed:19,angleStart:-1.5,arc:3}),c=foldedPanel(THREE,n,{outline:[[-1,-1],[1,-1],[1,1],[-1,1]],holes:[[-.5,0,.12,.20],[.5,.2,.14,.15]],seed:11,topReach:.15});
const results=[a,b,c].map(closedSurfaceAudit);assert(results.every(x=>x.valid));const hole=a.clone();hole.setIndex([...a.index.array].slice(3));const reverse=b.clone(),i=[...b.index.array];[i[1],i[2]]=[i[2],i[1]];reverse.setIndex(i);
const negative=[closedSurfaceAudit(hole),closedSurfaceAudit(reverse)];assert(negative.every(x=>!x.valid));console.log(JSON.stringify({results,negative}));
