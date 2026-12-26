import {agedMaterial} from './materials.mjs';
export function furnish(THREE,interior,{seed=1}={}){
 const wood=agedMaterial(THREE,{seed,kind:'wood'}), dark=new THREE.MeshStandardMaterial({color:0x30251d,roughness:.88}), brass=new THREE.MeshStandardMaterial({color:0x76613a,metalness:.65,roughness:.48});
 const root=interior.root,rockers=[],curtains=[],lamps=[];
 const cloth=new THREE.MeshStandardMaterial({color:0x51483e,roughness:1,side:THREE.DoubleSide});
 const rugMat=agedMaterial(THREE,{seed:seed+31});rugMat.color.setHex(0x695047);
 function box(parent,w,h,d,x,y,z,mat){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;parent.add(m);return m;}
 function cylinder(parent,r1,r2,h,x,y,z,mat){const m=new THREE.Mesh(new THREE.CylinderGeometry(r1,r2,h,12),mat);m.position.set(x,y,z);m.castShadow=true;parent.add(m);return m;}
 for(const [i,door] of interior.doors.entries()){
 const z=(i+.5)*4.8;
 for(const sign of [-1,1]){
 for(const y of [.57,1.59]){
 box(door.hinge,.018,.82,.78,sign*.048,y,.5,dark);
 for(const zz of [.12,.88])box(door.hinge,.035,.86,.055,sign*.06,y,zz,wood);
 for(const yy of [y-.41,y+.41])box(door.hinge,.035,.055,.8,sign*.06,yy,.5,wood);
 }
 const knob=new THREE.Mesh(new THREE.SphereGeometry(.045,12,8),brass);knob.position.set(sign*.1,1.03,.91);door.hinge.add(knob);
 }
 // Brass escutcheons and hinge barrels, attached to the original door.
 for(const sign of [-1,1]){
 box(door.hinge,.014,.19,.085,sign*.082,1.03,.91,brass);
 for(const yy of [.22,1.82])cylinder(door.hinge,.018,.018,.13,sign*.065,yy,.035,brass);
 }
 const windowGroup=new THREE.Group();windowGroup.position.set(4.98,1.95,z-1.35);root.add(windowGroup);
 const glass=new THREE.MeshStandardMaterial({color:0x263b48,emissive:0x526c85,emissiveIntensity:.35,roughness:.45});
 box(windowGroup,.025,1.35,1.15,0,0,0,glass);
 for(const yy of [-.69,0,.69])box(windowGroup,.09,.055,1.23,-.035,yy,0,wood);
 for(const zz of [-.59,0,.59])box(windowGroup,.09,1.43,.055,-.035,0,zz,wood);
 const cool=new THREE.PointLight(0x829fbd,2.5,4,2);cool.position.set(-.22,0,0);windowGroup.add(cool);
 const pendant=new THREE.Group();pendant.position.set(3.15,3.05,z);root.add(pendant);
 cylinder(pendant,.009,.009,.42,0,-.21,0,dark);
 const shade=new THREE.Mesh(new THREE.CylinderGeometry(.075,.24,.18,24,1,true),new THREE.MeshStandardMaterial({color:0x625344,roughness:.85,side:THREE.DoubleSide}));shade.position.y=-.49;pendant.add(shade);
 const bulb=new THREE.Mesh(new THREE.SphereGeometry(.055,12,8),new THREE.MeshStandardMaterial({color:0xbda481,emissive:0x9b7040,emissiveIntensity:.3}));bulb.position.y=-.53;pendant.add(bulb);const warm=new THREE.PointLight(0xffc68a,.7,3,2);warm.position.y=-.58;pendant.add(warm);lamps.push({warm,bulb,phase:i*2.7});
 const cracks=new THREE.BufferGeometry();const lines=[];
 for(let j=0;j<7;j++){const a=j*2.399+i;let y=.18,zz=.12;for(let k=0;k<4;k++){const ny=THREE.MathUtils.clamp(y+Math.sin(a+k*.6)*.13,-.64,.64),nz=THREE.MathUtils.clamp(zz+Math.cos(a+k*.7)*.12,-.55,.55);lines.push(-.016,y,zz,-.016,ny,nz);y=ny;zz=nz;}}
 cracks.setAttribute('position',new THREE.Float32BufferAttribute(lines,3));windowGroup.add(new THREE.LineSegments(cracks,new THREE.LineBasicMaterial({color:0x8d9da4,transparent:true,opacity:.55})));
 const table=new THREE.Group();table.position.set(4.3,0,z+.95);table.rotation.y=.025*Math.sin(seed+i);root.add(table);
 box(table,.65,.07,1.35,0,.83,0,wood);
 for(const x of [-.25,.25])for(const zz of [-.58,.58])cylinder(table,.035,.023,.79,x,.395,zz,wood);
 box(table,.53,.16,1.2,0,.71,0,wood);
 for(const zz of [-.3,.3]){
 box(table,.035,.12,.53,-.28,.71,zz,dark);
 box(table,.025,.085,.48,-.302,.71,zz,wood);
 const pull=cylinder(table,.012,.012,.12,-.33,.71,zz,brass);pull.rotation.x=Math.PI/2;
 }
 for(const x of [-.25,.25])for(const zz of [-.58,.58])for(const yy of [.12,.56,.73])cylinder(table,.044,.034,.045,x,yy,zz,wood);
 interior.colliders.push(box(table,.58,.65,1.25,0,.33,0,new THREE.MeshBasicMaterial({visible:false})));
 const frame=new THREE.Group();frame.position.set(4.98,1.85,z+.95);frame.rotation.y=Math.PI/2+.035*Math.sin(i+seed);root.add(frame);
 box(frame,.68,.86,.045,0,0,0,dark);const portrait=document.createElement('canvas');portrait.width=128;portrait.height=160;const pc=portrait.getContext('2d');
 const bg=pc.createRadialGradient(64,55,5,64,80,100);bg.addColorStop(0,'#84735b');bg.addColorStop(1,'#29251e');pc.fillStyle=bg;pc.fillRect(0,0,128,160);
 pc.fillStyle='#292522';pc.beginPath();pc.ellipse(64,144,43,53,0,0,Math.PI*2);pc.fill();
 pc.fillStyle='#9b8167';pc.beginPath();pc.ellipse(64,62,20,29,-.08,0,Math.PI*2);pc.fill();
 pc.fillStyle='#40332b';pc.beginPath();pc.ellipse(62,45,22,15,-.12,0,Math.PI*2);pc.fill();
 pc.fillStyle='#45392e';pc.fillRect(51,60,7,2);pc.fillRect(69,60,7,2);pc.fillRect(60,78,10,2);
 for(let j=0;j<300;j++){pc.fillStyle='rgba(40,30,20,.09)';pc.fillRect((j*73+i*19)%128,(j*47)%160,2,3);}
 const portraitTex=new THREE.CanvasTexture(portrait);portraitTex.colorSpace=THREE.SRGBColorSpace;
 const portraitMesh=new THREE.Mesh(new THREE.PlaneGeometry(.55,.72),new THREE.MeshStandardMaterial({map:portraitTex,roughness:1}));portraitMesh.position.z=.045;frame.add(portraitMesh);
 for(const x of [-.31,.31])box(frame,.055,.83,.065,x,0,.025,wood);
 for(const y of [-.4,.4])box(frame,.65,.055,.065,0,y,.025,wood);
 const chair=new THREE.Group();chair.position.set(3.2,0,z-1.3);chair.rotation.y=.18*Math.sin(seed+i);root.add(chair);
 box(chair,.46,.07,.46,0,.48,0,wood);
 for(const x of [-.18,.18])for(const zz of [-.18,.18])cylinder(chair,.025,.019,.46,x,.23,zz,wood);
 for(const x of [-.19,.19])box(chair,.045,.65,.045,x,.81,-.2,wood);
 for(let j=0;j<3;j++)box(chair,.36,.055,.035,0,.65+j*.18,-.2,wood);
 interior.colliders.push(box(chair,.46,.48,.46,0,.24,0,new THREE.MeshBasicMaterial({visible:false})));
 const rug=box(root,1.1,.012,2.1,0,.035,z,rugMat);rug.rotation.y=.012*Math.sin(i+seed);
 if(i%2===0){
 for(const x of [-.19,.19]){
 const points=[];for(let j=0;j<=24;j++){const t=(j/24-.5)*1.25;points.push(new THREE.Vector3(x,.045+ .23*t*t,t*.55));}
 const rail=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points),24,.027,8,false),wood);chair.add(rail);
 }
 rockers.push({chair,phase:i+seed});
 }
 const g=new THREE.PlaneGeometry(.72,1.5,32,12),p=g.attributes.position;
 for(let j=0;j<p.count;j++){const x=p.getX(j),y=p.getY(j);p.setZ(j,.045*Math.sin(x*55)+.018*Math.sin(y*7+x*12));}g.computeVertexNormals();
 const curtain=new THREE.Mesh(g,cloth);curtain.position.set(4.85,1.85,z-1.35);curtain.rotation.y=-Math.PI/2;root.add(curtain);curtain.castShadow=true;curtains.push({g,p,base:p.array.slice(),phase:i});

 }
 const originalUpdate=interior.update.bind(interior);let time=0;
 interior.update=(dt,...args)=>{originalUpdate(dt,...args);time+=Math.max(0,dt);for(const {warm,bulb,phase} of lamps){const v=.75+.15*Math.sin(time*7+phase)+.08*Math.sin(time*19+phase);warm.intensity=v;bulb.material.emissiveIntensity=v*.4;}for(const {g,p,base,phase} of curtains){for(let j=0;j<p.count;j++){const y=base[j*3+1];p.setZ(j,base[j*3+2]+.025*(.75-y)*Math.sin(time*1.8+base[j*3]*9+phase));}p.needsUpdate=true;g.computeVertexNormals();}for(const {chair,phase} of rockers){const angle=.035*Math.sin(time*1.6+phase);chair.rotation.x=angle;chair.position.y=.025*Math.abs(Math.sin(angle));}};
 root.updateMatrixWorld(true);return interior;
}
