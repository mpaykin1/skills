import {buildCityArchitecture} from './architecture-reference.mjs';
import {makeRegion,tiles,rng} from './surface-forge.mjs';
export function buildLegacyFixture(T,art,materials){
 const V=(...a)=>new T.Vector3(...a),root=new T.Group(),scene=new T.Scene(),surf=[],pickRoots=[],colliders=[],motionObjects=[];
 scene.add(root);const box=(parent,mat,x,y,z,w,h,d,name='',collider=false)=>{const o=new T.Mesh(new T.BoxGeometry(w,h,d),mat);o.position.set(x,y,z);o.name=name;o.castShadow=true;o.receiveShadow=true;parent.add(o);if(collider)colliders.push(o);return o};
 const add=m=>{if(m)surf.push(m);return m};const batch=(frame,name,mat)=>makeRegion(T,root,mat,frame,name),addProp=(o,collision=true)=>{pickRoots.push(o);if(collision)o.traverse(x=>{if(x.isMesh&&!x.userData.flexible)colliders.push(x)});return o};
 function floor(mat,back){
 box(root,back,0,-.25,-4,12.24,.5,40,'solid foundation',false);
 for(let zi=0;zi<5;zi++){const o=V(-6.08,0,16-8*zi),a=batch({origin:o,u:V(1,0,0),v:V(0,0,-1),n:V(0,1,0)},'Broken flooded paving sector '+zi,mat);
  tiles(a,null,{W:12.16,H:8,seed:201+zi*31,role:'floor',row:[.55,1.46],width:[.65,2.05],gap:.035,relief:[.018,.087],depth:.14,wear:.065,color:[.82,.91,.85]});add(a.finish())}
}

 floor(materials.slab,materials.back);
 const architecture=buildCityArchitecture(T,root,scene,art,materials,{addProp,colliders,motionObjects,rng,box,V});
  const portalPier=new T.Group();portalPier.name='near floodgate right eroded stone pier';portalPier.position.set(7.13,0,2.25);root.add(portalPier);
 const pierMat=art.stone.clone();pierMat.color.setHex(0x8b908a);pierMat.vertexColors=false;
 const pierDark=art.plaster.clone();pierDark.color.setHex(0x555b59);pierDark.vertexColors=false;
 box(portalPier,pierDark,0,4.75,0,1.19,9.5,1.17,'solid pier core',true);
 for(let j=0;j<14;j++){let y=.38+j*.60,w=1.26+.09*Math.sin(j*3.7),d=1.28+.08*Math.cos(j*3.9),g=new T.BoxGeometry(w,.58,d,2,2,2),a=g.attributes.position;for(let k=0;k<a.count;k++){let x=a.getX(k),yy=a.getY(k),z=a.getZ(k),v=.019*Math.sin(x*23+yy*28+z*19+j*6);a.setXYZ(k,x+v,yy+v*.7,z+v*.7)}g.computeVertexNormals();let m=new T.Mesh(g,pierMat);m.position.y=y;m.castShadow=true;m.receiveShadow=true;portalPier.add(m);}
 for(const [y,w,h]of [[.23,1.76,.30],[.48,1.51,.18],[7.76,1.52,.21],[8.01,1.74,.22]])box(portalPier,pierMat,0,y,0,w,h,w,'chipped moulded pier band');
 addProp(portalPier,false);

 root.updateMatrixWorld(true);return {root,scene,architecture,surf,pickRoots,colliders,motionObjects};
}
