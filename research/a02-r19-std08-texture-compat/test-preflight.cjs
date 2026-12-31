const fs=require('fs'),assert=require('assert/strict'),vm=require('node:vm');
let calls=0;class GL{activeTexture(){calls++}bindTexture(){calls++}texStorage2D(){calls++}texSubImage2D(){calls++}deleteTexture(){calls++}};Object.assign(GL.prototype,{TEXTURE0:1,TEXTURE_2D:2,TEXTURE_CUBE_MAP:3,TEXTURE_CUBE_MAP_POSITIVE_X:4,TEXTURE_CUBE_MAP_NEGATIVE_Z:9});
const context=vm.createContext({WebGL2RenderingContext:GL});vm.runInContext(fs.readFileSync('immutable-upload-preflight.js','utf8'),context);
let g=new GL(),a={},b={};g.bindTexture(2,a);g.texStorage2D(2,8,3,128,128);g.texSubImage2D(2,0,0,0,768,768,5,6,new Uint8Array(4));
g.activeTexture(2);g.bindTexture(2,b);g.texStorage2D(2,10,3,768,768);g.texSubImage2D(2,0,0,0,5,6,{width:768,height:768});g.activeTexture(1);g.deleteTexture(a);
let q=context.__immutableUploadPreflight();assert.equal(calls,9);assert.equal(q.allocations,2);assert.equal(q.uploads,2);assert.equal(q.deletes,1);assert.equal(q.overflows.length,1);assert.equal(q.legacyUploads768.length,2);assert.equal(q.legacyUploads768[1].ok,true);assert.equal(q.instrumentationError,undefined);console.log('PASS',JSON.stringify(q));
