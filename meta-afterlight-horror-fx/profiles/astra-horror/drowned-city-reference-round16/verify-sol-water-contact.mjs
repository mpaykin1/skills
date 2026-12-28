import assert from 'node:assert/strict';
import {buildWaterLightVisibility,selectTransmittedLamp} from './sol-water-light.mjs';
import {buildWaterContact} from './sol-water-contact.mjs';

const T = await import(process.env.SOL_THREE_MODULE ||
  '../abyss-recovery/triage/deps/node_modules/three/build/three.module.js');

const scene = new T.Group();
const source = (name,size,position,angle=0) => {
  const mesh = new T.Mesh(new T.BoxGeometry(...size),new T.MeshStandardMaterial());
  mesh.name=name;
  mesh.position.set(...position);
  mesh.rotation.y=angle;
  scene.add(mesh);
  return mesh;
};
const pier=source('rotated closed pier',[1,1,1],[0,.225,0],Math.PI/4);
source('raised deck',[2,.1,2],[3,.62,0]);
source('left opening pier',[.45,1,.55],[-3,.225,-.7]);
source('right opening pier',[.45,1,.55],[-3,.225,.7]);
source('upper opening lintel',[.45,.25,2.0],[-3,.75,0]);
const threshold=source('thin sloped ledge',[.8,.025,.5],[6,.239,0]);
const floor=source('broken stone',[.54,.13,.8],[0,.22,-3],.22);
floor.rotation.z=.21;
const field=buildWaterContact(T,scene,.225);
assert(field.sample(0,0).every(v=>v<0),'closed solid is dry in all slices');
assert(field.sample(.6,.6).every(v=>v>0),'outside rotated contour but inside box bounds stays wet');
assert(field.sample(3,0).every(v=>v>0),'raised deck does not drain water below it');
assert(field.sample(-3,0).every(v=>v>0),'the physical arch opening stays open');
assert(field.sample(6,0)[0]>0 && field.sample(6,0)[2]<0,'moving water samples the actual ledge height');
assert(field.sample(0,-3)[1]<0,'actual broken stone contacts the mid slice');
pier.position.x=1.8;
const moved=buildWaterContact(T,scene,.225);
assert(moved.sample(0,0)[1]>0 && moved.sample(1.8,0)[1]<0,'moved solid changes the cut');
assert(field.receipt.slices.every(slice=>slice.openRows===0));
console.log(JSON.stringify({slices:field.receipt.slices.map(({level,occupied,segments})=>({level,occupied,segments})),
  dry:field.sample(0,0),open:field.sample(-3,0),tide:field.sample(6,0),moved:moved.sample(1.8,0)}));


const lightScene=new T.Group();
const wall=new T.Mesh(new T.BoxGeometry(.10,3,3.5),new T.MeshStandardMaterial());
wall.position.set(0,1.6,0);
lightScene.add(wall);
const pane=new T.Mesh(new T.BoxGeometry(.02,.8,.8),new T.MeshStandardMaterial({transparent:true}));
pane.name='physical transparent emitter pane';
pane.position.set(1,1.5,.1);
lightScene.add(pane);
lightScene.updateMatrixWorld(true);
const viewer={position:new T.Vector3(3,1.5,1)};
const picked=selectTransmittedLamp(T,lightScene,new Set([pane.material]),viewer,new T.Vector3(1,1.5,0));
assert.equal(picked.name,pane.name);
const visibility=buildWaterLightVisibility(T,lightScene,.225,picked.point,new T.Vector3(22,16,-22));
assert(visibility.receipt.lampBlocked > 0 && visibility.receipt.lampBlocked < visibility.receipt.lampProbes);
const {data,width,height}=visibility.texture.image;
function lampAt(x,z) {
  const i=Math.floor((x-visibility.origin[0])/visibility.span[0]*width);
  const j=Math.floor((z-visibility.origin[1])/visibility.span[1]*height);
  return data[(j*width+i)*4];
}
assert.equal(lampAt(2,0),255,'visible pane reaches water');
assert.equal(lampAt(-1,0),0,'actual wall blocks the incident path');
console.log(JSON.stringify({incident:visibility.receipt,unblocked:lampAt(2,0),blocked:lampAt(-1,0)}));
