// Requires approved skeletal hand rig and actual IK adapter.
export function createDoorInteraction(THREE,{hand,solveIK,canRotate,maxReach=.85,contactTolerance=.035}){
 if(!hand?.getWorldPosition||typeof solveIK!=='function'||typeof canRotate!=='function')throw new Error('Missing rig, IK or collision adapter');
 const target=new THREE.Vector3(),actual=new THREE.Vector3();let active=null;
 function contact(handle){handle.getWorldPosition(target);solveIK(target);hand.updateWorldMatrix(true,false);return hand.getWorldPosition(actual).distanceTo(target)<=contactTolerance;}
 return {begin({door,handle,shoulder,destination}){
 if(active||!handle?.getWorldPosition||!shoulder?.getWorldPosition||!door?.hinge||!Number.isFinite(destination))return false;
 handle.getWorldPosition(target);shoulder.getWorldPosition(actual);if(actual.distanceTo(target)>maxReach)return false;
 active={door,handle,shoulder,destination};return true;
 },update(dt){
 if(!active)return 'idle';const {door,handle,shoulder,destination}=active;
 handle.getWorldPosition(target);shoulder.getWorldPosition(actual);
 if(actual.distanceTo(target)>maxReach||!contact(handle)){active=null;return 'lost-contact';}
 const old=door.angle,next=THREE.MathUtils.damp(old,destination,5,Math.max(0,Math.min(.05,dt)));
 if(!canRotate(door,next)){active=null;return 'blocked';}
 door.hinge.rotation.y=next;door.hinge.updateWorldMatrix(true,true);
 if(!contact(handle)){door.hinge.rotation.y=old;door.hinge.updateWorldMatrix(true,true);contact(handle);active=null;return 'lost-contact';}
 door.angle=door.target=next;
 if(Math.abs(next-destination)<.005){active=null;return 'complete';}return 'moving';
 },cancel(){active=null;}};
}
