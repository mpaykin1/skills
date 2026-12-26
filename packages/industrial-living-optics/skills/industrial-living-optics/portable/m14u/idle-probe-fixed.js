diag.idleGateProbe=t=>{
 S.position.set(0,0,0);S.updateMatrixWorld(true);let st=drivingFrame(t,false);S.updateMatrixWorld(true);const ground=terrainHeights.get(sceneA),p=V(),out=[];
 for(let i=0;i<fightActors.length;i++){
  let a=fightActors[i],state=st.actorAudit[i].mode,stateNorm=state==='fight'?'attack':state==='fallen'?'fall':state;
  let legs=[];
  for(let j=0;j<2;j++){
   const l=st.actorAudit[i].legs[j],shoe=a.legs[j].shoe;let sole=null,low=Infinity,support_y=0;
   const local=fightSoleVertices(shoe);let marker=0,minLocal=Infinity;
   for(let k=0;k<local.length;k+=3)minLocal=Math.min(minLocal,local[k+1]);
   let score=Infinity;for(let k=0;k<local.length;k+=3){if(local[k+1]>minLocal+1e-5)continue;const d=local[k]**2+(local[k+2]-.055)**2;if(d<score){score=d;marker=k;}}
   for(let k=0;k<local.length;k+=3){p.set(local[k],local[k+1],local[k+2]).applyMatrix4(shoe.matrixWorld);let h=ground(p.x,p.z);low=Math.min(low,p.y-h);}
   p.set(local[marker],local[marker+1],local[marker+2]).applyMatrix4(shoe.matrixWorld);sole=p.toArray();support_y=ground(p.x,p.z);
   const convert=arr=>a.o.localToWorld(V(...arr)).toArray();
   legs.push({hip:convert(l.hip),knee:convert(l.knee),ankle:convert(l.ankle),sole,planted:Math.abs(low)<=.009,support_y});
  }
  out.push({actor_id:'fight-actor-'+i,state:stateNorm,t,legs,action_evidence:stateNorm==='idle'?undefined:'Winter37 embedded fight source actorFrame (walk/attack/fall) preserved'});
 }
 S.position.copy(origin);S.updateMatrixWorld(true);return out;
};
