  // A later, indirect consequence of the player's first-sphere response. Same brazier/canonical reward.
  const memoryFieldIndex=isPromo?0:5, fieldB=BR[memoryFieldIndex],fieldAim=isPromo?{x:0,z:4}:BR[6];
  const fieldType=old.conditions?.flower_answered?'warm':old.conditions?.shore_answered?'shore':null;
  const fieldDir=new THREE.Vector2(fieldAim.x-fieldB.x,fieldAim.z-fieldB.z).normalize(),stampO=new THREE.Object3D();
  const fieldState={type:fieldType,active:false,grip:0,speed:0,samples:0};
  let fieldInk=null;
  if(fieldType){const warm=fieldType==='warm';const ink=new THREE.MeshBasicMaterial({color:warm?0xefbc75:0x87dcff,transparent:true,opacity:.62,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide});
   fieldInk=new THREE.InstancedMesh(new THREE.RingGeometry(.79,1,28).rotateX(-Math.PI/2),ink,9);fieldInk.visible=false;fieldInk.frustumCulled=false;fieldInk.renderOrder=4;scene.add(fieldInk);}
  function footprint(x,z){
   if(!fieldType||!fieldB.lit)return 0;const dx=x-fieldB.x,dz=z-fieldB.z;
   if(fieldType==='warm')return 1-THREE.MathUtils.smoothstep(Math.hypot(dx,dz),1.8,3.6);
   const u=dx*fieldDir.x+dz*fieldDir.y,v=Math.abs(dx*fieldDir.y-dz*fieldDir.x);
   return (1-THREE.MathUtils.smoothstep(v,.60,1.28))*(1-THREE.MathUtils.smoothstep(Math.max(-u,u-8.0),0,1));
  }
  function presentField(t){
   if(!fieldInk)return;const on=fieldB.lit&&fieldB.k>.035;fieldInk.visible=on;fieldState.active=on;if(!on)return;
   const warm=fieldType==='warm',p=fieldB.k;waterM.uniforms.uField.value.set(fieldB.x,fieldB.z,warm?1:-1,p);waterM.uniforms.uFieldDir.value.copy(fieldDir);
   for(let i=0;i<9;i++){const a=i*2.399,rr=warm?.35+(i/9)*1.9:0,at=(i+.36*Math.sin(t*1.8+i*.63))*.91;
    stampO.position.set(fieldB.x+(warm?Math.cos(a)*rr:fieldDir.x*at),water.position.y+.032+(i%2)*.003,fieldB.z+(warm?Math.sin(a)*rr:fieldDir.y*at));
    const r=warm?.25+.21*(.5+.5*Math.sin(t*2-a)):.28+.33*(.5+.5*Math.sin(t*3.1-i*.97));stampO.scale.set(r*p,1,r*p*(warm?.65:1));stampO.rotation.y=warm?-a:0;stampO.updateMatrix();fieldInk.setMatrixAt(i,stampO.matrix);}
   fieldInk.instanceMatrix.needsUpdate=true;fieldInk.material.opacity=p*(warm?.62:.73);
   setLC(memoryFieldIndex,warm?1:.23,warm?.62:.69,warm?.28:1);
  }
