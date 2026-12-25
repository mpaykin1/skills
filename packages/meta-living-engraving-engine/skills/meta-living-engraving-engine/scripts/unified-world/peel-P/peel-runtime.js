// Deterministic accepted solid plates; original data and geometry remain intact.
const peelConfig=JSON.parse(new TextDecoder().decode(gun(PEEL_PAYLOAD))),peelByName=new Map(peelConfig.groups.map(g=>[g.name,g])),peelMeshes=[];
const peelStats={seed:peelConfig.seed,plates:0,groups:0,highTriangles:0,lowTriangles:0,activeHigh:0,activeMorph:0,activeLow:0,activeTriangles:0,attributeBytes:0};
let peelEnabled=true,peelForce=false;
function materialPeel(){
 const mat=mats.wood.clone();mat.uniforms.peelMorph={value:0};
 mat.vertexShader='attribute vec3 peelLowPos;attribute vec3 peelLowNormal;attribute float peelEdge;varying float peelE;uniform float peelMorph;\n'+mat.vertexShader.replace('vec3 q=position;','peelE=peelEdge;vec3 q=mix(position,peelLowPos,peelMorph);').replace('vn=normalize(mat3(modelMatrix)*normal);','vn=mat3(modelMatrix)*mix(normal,peelLowNormal,peelMorph);');
 mat.fragmentShader='varying float peelE;\n'+mat.fragmentShader.replace('barkResponse(barkP,n,barkCol,barkN,barkR,barkAO);','barkResponse(barkP,n,barkCol,barkN,barkR,barkAO);float exposed=smoothstep(.15,.95,peelE);vec3 splitWood=vec3(.155,.102,.083)*(.61+.47*barkNoise(barkP*vec3(8.,8.,2.)));barkCol=mix(barkCol,splitWood,exposed*.78);barkR=mix(barkR,.85,exposed*.7);');
 return mat;
}
function makePeelMesh(name,d,parent,scale){
 const g=peelByName.get(name);if(!g||!g.faces.length)return;
 let plates=[];for(let fi of g.faces){let r=PEE.make(d.p,d.bark,d.ind,fi,peelConfig.seed,g.id,scale);if(!r)throw Error('approved plate geometry mismatch '+name+' '+fi);plates.push(r)}
 let h=PEE.combine(plates,'hi'),l=PEE.combine(plates,'lo');
 const hi=geometry(new Float32Array(h.p),new Uint32Array(h.ind),'wood'),lo=geometry(new Float32Array(l.p),new Uint32Array(l.ind),'wood');
 barkAttribute(hi,h.bark);barkAttribute(lo,l.bark);
 for(let [meshdata,geom] of [[h,hi],[l,lo]])geom.setAttribute('peelEdge',new T.BufferAttribute(Uint8Array.from(meshdata.edge,x=>Math.round(Math.max(0,Math.min(1,x))*255)),1,true));
 hi.setAttribute('peelLowPos',new T.Float32BufferAttribute(h.lowP,3));let lowN=lo.attributes.normal.array,lN=new Float32Array(h.lowMap.length*3);for(let i=0;i<h.lowMap.length;i++){let [a,b,t]=h.lowMap[i];for(let k=0;k<3;k++)lN[i*3+k]=lowN[a*3+k]*(1-t)+lowN[b*3+k]*t;}hi.setAttribute('peelLowNormal',new T.BufferAttribute(lN,3));
 lo.setAttribute('peelLowPos',lo.attributes.position);lo.setAttribute('peelLowNormal',lo.attributes.normal);
 let mat=materialPeel(),m=new T.Mesh(hi,mat);m.name='Original solid peeling bark '+name;m.userData={id:parent.userData.id,kind:'wood',peel:true};parent.add(m);parent.updateWorldMatrix(true,false);m.updateWorldMatrix(true,false);
 hi.computeBoundingBox();let box=hi.boundingBox.clone().applyMatrix4(m.matrixWorld);allPick.push(m);GR.push(m);peelMeshes.push({m,hi,lo,box,mat});
 peelStats.plates+=plates.length;peelStats.groups++;peelStats.highTriangles+=h.ind.length/3;peelStats.lowTriangles+=l.ind.length/3;peelStats.attributeBytes+=Object.values(hi.attributes).reduce((a,x)=>a+x.array.byteLength,0)+Object.entries(lo.attributes).filter(([k])=>k!=='peelLowPos'&&k!=='peelLowNormal').reduce((a,[k,x])=>a+x.array.byteLength,0)+hi.index.array.byteLength+lo.index.array.byteLength;
}
function peelLOD(){
 let near=0,morph=0,far=0,tri=0;for(let c of peelMeshes){let d=c.box.distanceToPoint(cam.position),t=peelForce||inspect?.id===c.m.userData.id?0:smooth(10,24,d);c.m.visible=peelEnabled&&(!inspect||inspect.id===c.m.userData.id)&&c.m.parent.visible;c.mat.uniforms.inspected.value=inspect?1:0;c.mat.uniforms.uTime.value=phase;c.mat.uniforms.barkEnabled.value=mats.wood.uniforms.barkEnabled.value;if(!c.m.visible)continue;
 if(t>=1){c.mat.uniforms.peelMorph.value=0;c.m.geometry=c.lo;far++;tri+=c.lo.index.count/3;}
 else{c.mat.uniforms.peelMorph.value=t;c.m.geometry=c.hi;if(t>0)morph++;else near++;tri+=c.hi.index.count/3;}
 }Object.assign(peelStats,{activeHigh:near,activeMorph:morph,activeLow:far,activeTriangles:tri});
}
