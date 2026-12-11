// B01: original procedural model, hierarchical rigid bones and GPU linear blend skinning.
// Stationary performance, no invented walking clip: the source robe has no separate legs.
const mournerRig=(()=>{
 const bones=[
 ['pelvis',-1,[0,.86,0]],['spine',0,[.015,1.08,0]],['chest',1,[.025,1.43,0]],['head',2,[.02,1.78,.01]],
 ['upperL',2,[-.225,1.62,0]],['foreL',4,[-.36,1.33,.025]],['handL',5,[-.42,.86,.015]],
 ['upperR',2,[.225,1.62,0]],['foreR',7,[.36,1.33,.025]],['handR',8,[.42,.86,.015]]];
 const matrices=bones.map(()=>new T.Matrix4()), uniforms={};
 bones.forEach((b,i)=>uniforms['inkBone'+i]={value:matrices[i]});
 // Eight-second original keyframed gesture, degrees: pitch/yaw/roll per joint.
 // Pose 0 and 8 match, smoothstep interpolation gives zero seam velocity.
 const keys=[
 [0, [[0,0,0],[0,0,0],[0,0,0],[5,-5,-3],[0,0,-3],[-4,0,-6],[0,0,0],[0,0,4],[-3,0,5],[0,0,0]]],
 [2, [[0,0,0],[1,-2,-1],[-2,-4,-2],[-8,10,3],[0,0,-7],[-9,0,-9],[3,0,-3],[-3,0,7],[-12,0,10],[2,0,2]]],
 [4, [[0,0,0],[1,2,1],[-1,6,2],[-11,-15,-4],[-5,0,-12],[-15,0,-18],[6,0,-5],[2,0,5],[-5,0,7],[0,0,3]]],
 [6, [[0,0,0],[0,-1,0],[2,-2,0],[7,7,2],[1,0,-4],[-5,0,-6],[0,0,0],[-5,0,12],[-13,0,17],[5,0,4]]],
 [8, [[0,0,0],[0,0,0],[0,0,0],[5,-5,-3],[0,0,-3],[-4,0,-6],[0,0,0],[0,0,4],[-3,0,5],[0,0,0]]]];
 const local=new T.Matrix4(), rotX=new T.Matrix4(),rotY=new T.Matrix4(),rotZ=new T.Matrix4(), inv=new T.Matrix4(), trans=new T.Matrix4();
 function update(time){
  let t=((time%8)+8)%8,j=Math.min(3,Math.floor(t/2)),u=(t-keys[j][0])/2;u=u*u*(3-2*u);
  for(let i=0;i<bones.length;i++){
   let b=bones[i],p=b[2],a=keys[j][1][i],c=keys[j+1][1][i],r=a.map((v,k)=>(v+(c[k]-v)*u)*Math.PI/180);
   rotX.makeRotationX(r[0]);rotY.makeRotationY(r[1]);rotZ.makeRotationZ(r[2]);
   trans.makeTranslation(...p);inv.makeTranslation(-p[0],-p[1],-p[2]);local.copy(trans).multiply(rotZ).multiply(rotY).multiply(rotX).multiply(inv);
   matrices[i].copy(b[1]<0?local:matrices[b[1]]);if(b[1]>=0)matrices[i].multiply(local);
  }
 }
 const glsl=String.raw`
 uniform mat4 inkBone0,inkBone1,inkBone2,inkBone3,inkBone4,inkBone5,inkBone6,inkBone7,inkBone8,inkBone9;
 mat4 inkSkin(vec3 bind,float kind){
  if(kind>1.5){
   mat4 upper=kind<2.5?inkBone4:inkBone7,fore=kind<2.5?inkBone5:inkBone8,hand=kind<2.5?inkBone6:inkBone9;
   float el=1.-smoothstep(1.23,1.43,bind.y),wr=1.-smoothstep(.83,.94,bind.y),sh=smoothstep(1.48,1.68,bind.y);
   mat4 arm=upper*(1.-el)+fore*el;arm=arm*(1.-wr)+hand*wr;return arm*(1.-sh)+inkBone2*sh;
  }
  if(kind>.5)return inkBone3;
  float a=smoothstep(.54,1.13,bind.y),b=smoothstep(1.08,1.55,bind.y),c=smoothstep(1.66,1.82,bind.y);
  mat4 low=mat4(1.)*(1.-a)+inkBone1*a;mat4 top=low*(1.-b)+inkBone2*b;return top*(1.-c)+inkBone3*c;
 }
 vec3 inkPose(vec3 bind,vec3 p,float kind){return (inkSkin(bind,kind)*vec4(p,1.)).xyz;}
 `;
 update(0);return {bones,matrices,uniforms,glsl,update,keys};
})();
