import {validateConfig} from './meta-ripple.mjs';
import assert from 'node:assert/strict';
let checks=0;for(const a of [{n:7},{n:512.1},{dt:0},{dt:.017},{k:1e7},{k:NaN},{k:0},{damp:1.001},{damp:0}]){assert.throws(()=>validateConfig(a));checks++}
const c=validateConfig();assert.equal(c.cfl,.15);console.log(JSON.stringify({rejected:checks,default:c}));
