//'node lint-lifetime-init.test.cjs' checks preload book-keeping, not real GPU behavior.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const init=fs.readFileSync(__dirname+'/lint-lifetime-init.js','utf8');
let req=0,ext=0,config=[];let gl={drawArrays(){},getExtension(t){ext++;return {setConfiguration(v){config.push(v.maxDrawCalls)}}},isContextLost(){return false}};
class Canvas{getContext(t){req++;return t==='2d'?{}:gl}}
const w={};vm.runInNewContext(init,{window:w,HTMLCanvasElement:Canvas});
const c=new Canvas(),state=()=>w.__metaWebglLintLifetime();
assert.equal(state().active,false);assert.equal(req,0);c.getContext('2d');assert.equal(state().contexts,0);c.getContext('webgl2');assert.equal(state().active,true);assert.deepEqual(config,[100000]);assert.equal(ext,1);c.getContext('webgl2');assert.equal(ext,1);assert.equal(state().contexts,1);assert.equal(state().requests,2);assert.equal(req,3);
gl.drawArrays=()=>{};assert.equal(state().active,false);assert.equal(state().removedOrReplaced,1);assert.equal(req,3);gl.isContextLost=()=>true;assert.equal(state().lost,1);
gl={drawArrays(){},getExtension(){return null},isContextLost(){return false}};c.getContext('webgl');assert.equal(state().unsupported,1);assert.equal(state().active,false);assert.equal(state().contexts,2);
console.log('PASS: no observer-triggered acquisition, pinned budget, expiry, context loss, absent helper, multi-context and duplicate requests');
