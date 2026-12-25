// Original industrial contrast recipe: one shared 512x256 RGBA atlas.
// Source-only owner-approved composition reference: large painted letters on heavily worn housing.
const stencilAudit={atlasPixels:512*256,baselinePixels:15*160*64,textureCount:1,baselineTextures:15,markings:0,surfaceBoards:0,erasedPixels:[],attachments:[]};
function buildStencilAtlas(){
 const c=document.createElement('canvas');c.width=512;c.height=256;
 const ctx=c.getContext('2d',{willReadFrequently:true}),labels=['НАСОС','ВЕНТ','ПОДЪЁМ','ФИЛЬТР','ШЛЮЗ'],nums=['07','02','03','12','05'];
 for(let k=0;k<8;k++){
  const x=k%4*128,y=Math.floor(k/4)*128,r=TFMobileParams.rng(417+k*91);
  ctx.save();ctx.translate(x,y);ctx.beginPath();ctx.rect(5,5,118,118);ctx.clip();
  ctx.fillStyle='#e9dfbc';ctx.textBaseline='top';ctx.textAlign='center';
  if(k<5){
   ctx.font='bold 22px sans-serif';ctx.fillText(labels[k],64,9,112);ctx.font='900 78px sans-serif';ctx.fillText(nums[k],64,27,113);
   ctx.font='bold 9px monospace';ctx.fillText('СЕРИЯ • M-1948',64,109,112);
  }else if(k===5){
   ctx.fillStyle='#e7b344';ctx.beginPath();ctx.moveTo(64,10);ctx.lineTo(119,110);ctx.lineTo(9,110);ctx.closePath();ctx.fill();
   ctx.fillStyle='#272723';ctx.beginPath();ctx.moveTo(67,28);ctx.lineTo(47,68);ctx.lineTo(64,68);ctx.lineTo(55,95);ctx.lineTo(84,53);ctx.lineTo(66,53);ctx.closePath();ctx.fill();
  }else if(k===6){
   ctx.fillStyle='#d3b04d';for(let i=-4;i<8;i++){ctx.beginPath();ctx.moveTo(24*i,128);ctx.lineTo(24*i+11,128);ctx.lineTo(24*i+62,0);ctx.lineTo(24*i+51,0);ctx.closePath();ctx.fill()}
  }else{
   ctx.fillStyle='#c7593c';ctx.beginPath();ctx.arc(64,65,42,.2,4.8,false);ctx.lineWidth=12;ctx.strokeStyle='#c7593c';ctx.stroke();ctx.beginPath();ctx.moveTo(61,13);ctx.lineTo(88,29);ctx.lineTo(57,38);ctx.closePath();ctx.fill();
   ctx.fillStyle='#e9dfbc';ctx.font='bold 14px sans-serif';ctx.fillText('ПАР',64,53);ctx.font='bold 11px sans-serif';ctx.fillText('220 В',64,72);
  }
  const prior=ctx.getImageData(x,y,128,128).data.reduce((n,v,i)=>n+(i%4===3&&v>127),0);
  ctx.globalCompositeOperation='destination-out';ctx.fillStyle='rgba(0,0,0,.95)';
  for(let j=0;j<112;j++){let xx=7+r()*114,yy=7+r()*114;ctx.beginPath();ctx.ellipse(xx,yy,.4+r()*2.4,.5+r()*3.1,r()*6.28,0,6.28);ctx.fill()}
  for(let j=0;j<11;j++){ctx.lineWidth=.7+r()*1.3;ctx.beginPath();let xx=r()*128,yy=r()*128;ctx.moveTo(xx,yy);ctx.lineTo(xx+3+r()*13,yy+1+r()*9);ctx.strokeStyle='rgba(0,0,0,.8)';ctx.stroke()}
  ctx.restore();
  const a=ctx.getImageData(x,y,128,128).data,after=a.reduce((n,v,i)=>n+(i%4===3&&v>127),0);stencilAudit.erasedPixels.push({tile:k,originalPaintedPixels:prior,paintedPixels:after,erasedFraction:1-after/Math.max(1,prior)});
 }
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=Math.min(4,R.capabilities.getMaxAnisotropy());
 return new T.MeshStandardMaterial({map:tex,alphaTest:.35,roughness:.77,metalness:.08,side:T.FrontSide});
}
const stencilMaterial=buildStencilAtlas();
function stencilDecal(group,tile,x,y,z,w,h,name,surface=null){
 const geo=new T.PlaneGeometry(w,h,surface?10:1,surface?10:1),uv=geo.attributes.uv;
 if(surface){let p=geo.attributes.position;for(let j=0;j<p.count;j++)p.setZ(j,surface(x+p.getX(j),y+p.getY(j))+z);geo.computeVertexNormals();z=0;}
 for(let i=0;i<uv.count;i++){let u=uv.getX(i),v=uv.getY(i);uv.setXY(i,(tile%4*128+5+u*118)/512,1-(Math.floor(tile/4)*128+5+(1-v)*118)/256)}
 let o=deMesh(geo,stencilMaterial,group,x,y,z,name);o.castShadow=false;stencilAudit.markings++; return o;
}
// Rounded cast-steel cover, sampled dome and solid rim, not a flat facade.
function castHousing(grp,w,h){
 const X=w*.5,Y=h*.5,ringN=48,radialN=8,depth=.15,bulge=.32;
 const surface=(x,y)=>depth*.5+bulge*Math.max(0,1-Math.pow(Math.abs(x/X),3.4)-Math.pow(Math.abs(y/Y),3.4));
 const points=[],uv=[],indices=[],add=(x,y,z)=>{points.push(x,y,z);uv.push(.5+x/w,.5+y/h);return points.length/3-1};
 const outline=(i)=>{let a=i/ringN*Math.PI*2,ca=Math.cos(a),sa=Math.sin(a);return [X*Math.sign(ca)*Math.pow(Math.abs(ca),2/3.4),Y*Math.sign(sa)*Math.pow(Math.abs(sa),2/3.4)]};
 add(0,0,surface(0,0));
 for(let j=1;j<=radialN;j++)for(let i=0;i<ringN;i++){let [x,y]=outline(i);x*=j/radialN;y*=j/radialN;let z=surface(x,y);if(j===radialN)z+=.009*colRand(i,17);add(x,y,z)}
 for(let i=0;i<ringN;i++)indices.push(0,1+i,1+(i+1)%ringN);
 // Ragged through-perforations in the front sheet; back casing remains a real recessed cavity.
 const holes=new Set(['6:0','6:1','6:23','6:24','6:25','5:24']),edgeCounter=new Map();
 const edge=(u,v)=>{let k=Math.min(u,v)+':'+Math.max(u,v),old=edgeCounter.get(k);edgeCounter.set(k,old?null:[u,v]);};
 for(let j=1;j<radialN;j++)for(let i=0;i<ringN;i++){let a=1+(j-1)*ringN+i,b=1+(j-1)*ringN+(i+1)%ringN,c=a+ringN,d=b+ringN;if(holes.has(j+':'+i)){edge(a,c);edge(c,d);edge(d,b);edge(b,a);continue;}indices.push(a,c,d,a,d,b)}
 for(let pair of edgeCounter.values()){if(!pair)continue;let [u,v]=pair,u0=u*3,v0=v*3,a=add(points[u0],points[u0+1],points[u0+2]-.07),b=add(points[v0],points[v0+1],points[v0+2]-.07);indices.push(u,a,b,u,b,v);}
 stencilAudit.castHoles={count:2,removedQuads:holes.size,boundaryEdges:[...edgeCounter.values()].filter(Boolean).length};
 const back=points.length/3;for(let i=0;i<ringN;i++){let [x,y]=outline(i);add(x,y,-depth*.5);}
 const c=add(0,0,-depth*.5);
 for(let i=0;i<ringN;i++){let ni=(i+1)%ringN,a=1+(radialN-1)*ringN+i,b=1+(radialN-1)*ringN+ni;indices.push(a,back+i,back+ni,a,back+ni,b,c,back+ni,back+i)}
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(points,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(indices);geo.computeVertexNormals();
 deMesh(geo,coPaint,grp,0,0,0,'Массивный выпуклый литой кожух с неоднородной коррозией');
 // Individually worn rim bolts physically follow the contour.
 for(let i=0;i<ringN;i+=4){let [x,y]=outline(i);x*=.89;y*=.89;colBolt(grp,x,y,surface(x,y)+.025,.040,.032)}
 return surface;
}
function mountStencils(g,i){
 const cfg=[{x:1.64,y:2.88,z:2.20,w:2.36,h:2.66},{x:0,y:6.38,z:1.60,w:2.35,h:.84},{x:1.97,y:5.73,z:1.94,w:1.22,h:1.72},{x:0,y:6.05,z:1.86,w:2.15,h:.80},{x:2.22,y:4.80,z:1.64,w:.92,h:1.88}][i];
 const {x,y,z,w,h}=cfg,grp=colGroup(g,'Ветхий корпус с заводским трафаретом',x,y,z);
 grp.userData.inspectParts=true;grp.userData.stencilInspection=true;
 let surface=i===0?castHousing(grp,w,h):null;
 if(!surface)colPlate(grp,coPaint,0,0,0,w,h,.11,'Выбитая обшивка, нанесённые трафареты');
 // A liquid paint stencil conforms to the actual sampled dome surface.
 let zf=surface ? .018 : .078,mainw=w*.76,mainh=Math.min(h*.7,w*.76);
 const mark=(tile,x,y,z,w,h,name)=>stencilDecal(grp,tile,x,y,z,w,h,name,surface);
 mark(i,0,h*.10,zf,mainw,mainh,'Полустёртая маркировка и крупный заводской номер');
 mark(5,-w*.36,h*.29,zf+.001,w*.13,Math.min(h*.17,w*.13),'Потёртый предупреждающий знак');
 mark(7,w*.29,-h*.31,zf+.001,w*.24,Math.min(h*.21,w*.24),'Стрелка направления и заводская надпись');
 mark(6,0,-h*.36,zf+.003,w*.72,Math.min(h*.14,w*.17),'Облупленная предупреждающая полоса');
 for(let s of [-1,1])mark(7,s*w*.28,h*.37,zf+.004,w*.15,Math.min(h*.11,w*.15),'Выцветшие дополнительные знаки');
 // Fixed carriers outside moving envelopes; pumps attach to fixed right frame upright, drum/header to top cross member.
 if(i===0){
 for(let sy of [-1,1]){let yy=sy*h*.38;colRod(grp,coRust,[w*.39,yy,-.08],[3-x,yy,1.65-z],.065,.065,'Вынесенный кронштейн к неподвижной стойке');}
 // Copper service line follows upper outer rim; gold unions and silver clamps stay visibly distinct.
 colPipe(grp,[[w*.48,-h*.30,.28],[w*.48,h*.16,.28],[w*.41,h*.43,.28],[w*.13,h*.49,.28]],.084,accentCu,'Старая медная трубка на внешнем кожухе');
 for(let yy of [-h*.25,h*.17]){colCyl(grp,accentBr,w*.48,yy,.28,.113,.105,'y','Латунный фитинг медной трубы');colBox(grp,accentAl,w*.48,yy+.13,.18,.22,.062,.075,'Алюминиевый хомут');}
 // One physical cage lamp and stationary arm, reuses existing two-light budget.
 colRod(grp,coRust,[3-x,4.75-y,1.65-z],[3-x,4.75-y,2.67-z],.048,.048,'Консоль рабочего фонаря');
 colLight(grp,3-x,4.75-y,2.67-z,0xffd2a0);
 }
 else if(i===3){for(let sx of [-1,1]){
 colRod(grp,coRust,[sx*2.74,4.75-y,1.70-z],[sx*2.74,-.30,1.70-z],.063,.063,'Опора над неподвижной балкой');
 colRod(grp,coRust,[sx*2.74,-.30,1.70-z],[sx*w*.44,-.30,-.06],.055,.055,'Поперечное крепление высоко над барабаном');
 }}
 else if(i===4){for(let sy of [-1,1])colRod(grp,coRust,[.15,sy*h*.37,-.06],[2.38-x,sy*h*.37,1.05-z],.055,.055,'Крепление к фиксированной направляющей');}
 else{for(let s of [-1,1])colBox(grp,coRust,s*w*.44,0,-.10,.15,h*.70,.10,'Кронштейн корпуса к неподвижной раме');}
 if(!surface)for(let sx of [-1,1])for(let j=0;j<4;j++)colBolt(grp,sx*w*.455,(j/3-.5)*h*.82,.083,.035,.025);
 colFlushBolts();
 // Register the actual added geometry before batching, including instanced fasteners.
 grp.updateWorldMatrix(true,true);let inv=g.matrixWorld.clone().invert(),solids=[];
 grp.traverse(o=>{if(!o.isMesh||o.material===stencilMaterial||!o.geometry?.attributes.position)return;if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();
  let transform=new T.Matrix4().multiplyMatrices(inv,o.matrixWorld);
  if(o.isInstancedMesh){let matrix=new T.Matrix4();for(let j=0;j<o.count;j++){o.getMatrixAt(j,matrix);let b=o.geometry.boundingBox.clone().applyMatrix4(transform.clone().multiply(matrix));solids.push({label:o.userData.pickName||'fastener',min:b.min.toArray(),max:b.max.toArray()});}}
  else{let b=o.geometry.boundingBox.clone().applyMatrix4(transform);solids.push({label:o.userData.pickName||'housing',min:b.min.toArray(),max:b.max.toArray()});}
 });
 batchLocal(grp);stencilAudit.surfaceBoards++;stencilAudit.attachments.push({machine:i,boardCenter:[x,y,z],boardSize:[w,h,surface ? .47 : .11],offset:zf,marks:6,solids});mobile.stencilAudit=stencilAudit;
}
