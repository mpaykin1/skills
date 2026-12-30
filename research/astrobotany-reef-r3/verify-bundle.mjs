import fs from 'node:fs';import {createHash} from 'node:crypto';import vm from 'node:vm';
let s=fs.readFileSync('viewer.js','utf8'),a=s.indexOf('const __reefModule0='),b=s.indexOf('const __reefModule14=');
if(a<0||b<=a)throw Error('bad bundle scope');
let ctx=vm.createContext({console,TextDecoder});vm.runInContext(s.slice(a,b)+'\nglobalThis.__test={build:__reefModule10.build,clean:__reefModule11.cleanMesh,parse:__reefModule12.parseGLB,seat:__reefModule12.seat};',ctx);
let m=ctx.__test.clean(ctx.__test.build(17,1,2).m),h=createHash('sha256');for(let k of ['position','normal','color','glow','motion','index'])h.update(Buffer.from(m[k].buffer,m[k].byteOffset,m[k].byteLength));
let actual=h.digest('hex'),base=JSON.parse(fs.readFileSync('cpu-receipt.json')).rows.find(q=>q.seed===17&&q.variant===1&&q.lod===2);
if(actual!==base.meshSHA)throw Error('bundled CPU geometry mismatch');
let source=ctx.__test.parse(new Uint8Array(fs.readFileSync('whale-source-private.glb')));if(source.triangles!==12516||ctx.__test.seat(source,.055).samples!==97)throw Error('bundled source mismatch');
console.log(JSON.stringify({bundleGeometryExact:actual===base.meshSHA,meshSHA:actual,ownerGeometryExact:true,sourceTriangles:source.triangles,seat:97}));
