const m14eAudit={doors:[],pieces:0,hinges:0,hingeSegments:0,handles:{lever:0,ring:0,knob:0},actualSolidRays:0,actualHardwareRays:0,maxBoundsOutside:0,actualUvTriangles:0,minUvArea:1,textureObjects:0,textureBytes:0,atlas:null,woodSourceRngPreserved:true};
let m14eWoodMat;
function m14eMaterial(){
 if(m14eWoodMat)return m14eWoodMat;let t=m14eWoodAtlas(),c=document.createElement('canvas');c.width=t.width;c.height=t.height;let ctx=c.getContext('2d'),im=ctx.createImageData(t.width,t.height);im.data.set(t.data);ctx.putImageData(im,0,0);let tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.ClampToEdgeWrapping;tex.anisotropy=Math.min(4,R.capabilities.getMaxAnisotropy());m14eWoodMat=new T.MeshStandardMaterial({map:tex,bumpMap:tex,bumpScale:.008,color:0xffffff,roughness:.94,metalness:0});
 m14eAudit.textureObjects=1;m14eAudit.textureBytes=t.width*t.height*4;m14eAudit.atlas={width:t.width,height:t.height,tile:t.tile,mins:t.mins,maxs:t.maxs,means:t.means,sharedBump:true};return m14eWoodMat;
}
function m14eMap(geo,k,off,z0){
 let p=geo.attributes.position,n=geo.attributes.normal,u=geo.attributes.uv;for(let i=0;i<p.count;i++){let x=p.getX(i)+off[0],y=p.getY(i)+off[1],z=p.getZ(i)+off[2],nx=n.getX(i),ny=n.getY(i);if(Math.abs(nx)>.5&&Math.abs(nx)>=Math.abs(ny))x-=Math.sign(nx)*(z-z0)*.65;else if(Math.abs(ny)>.5)y-=Math.sign(ny)*(z-z0)*.65;u.setXY(i,...m14eUV(k,x,y));}
 let index=geo.index,iCount=index?index.count:p.count;for(let i=0;i<iCount;i+=3){let a=index?index.getX(i):i,b=index?index.getX(i+1):i+1,c=index?index.getX(i+2):i+2,area=Math.abs((u.getX(b)-u.getX(a))*(u.getY(c)-u.getY(a))-(u.getY(b)-u.getY(a))*(u.getX(c)-u.getX(a)))*.5;if(!Number.isFinite(area)||area<1e-12)throw Error('M14e degenerate actual wood UV');m14eAudit.actualUvTriangles++;m14eAudit.minUvArea=Math.min(m14eAudit.minUvArea,area)}
}
function m14eBuildDoor(g,k,d){
 const a=m14ePlan(k),z=d*.5,group=iwG(g,'Состаренная деревянная дверь с фурнитурой',.3,0,z),wood=m14eMaterial(),panels=[],hardware=[],all=[];
 function add(o,kind){all.push(o);(kind==='hardware'?hardware:panels).push(o);return o;}
 let q=a.backing,bbg=new T.BoxGeometry(q.x1-q.x0,q.y1-q.y0,q.z1-q.z0),off=[(q.x0+q.x1)*.5,(q.y0+q.y1)*.5,(q.z0+q.z1)*.5];m14eMap(bbg,k,off,q.z0);add(deMesh(bbg,wood,group,...off,'Основа закрытой деревянной двери'),'panel');
 for(let p of a.pieces){let sh=new T.Shape();sh.moveTo(...p.poly[0]);for(let b of p.poly.slice(1))sh.lineTo(...b);sh.closePath();let g0=new T.ExtrudeGeometry(sh,{depth:p.bounds[5]-p.bounds[4],bevelEnabled:false,steps:1,curveSegments:1});g0.translate(0,0,p.bounds[4]);m14eMap(g0,k,[0,0,0],p.bounds[4]);add(deMesh(g0,wood,group,0,0,0,p.name),'panel');m14eAudit.pieces++;}
 let iron=k%3===0?coRust:coDark,metal=k%3===1?coRust:coBrass;
 const box=(m,x,y,z,w,h,d,n)=>add(iwB(group,m,x,y,z,w,h,d,n),'hardware'),cy=(m,x,y,z,r,h,axis,n,r2=r,seg=10)=>add(colCyl(group,m,x,y,z,r,h,axis,n,r2,seg),'hardware'),rod=(m,a,b,r,n)=>add(iwR(group,m,a,b,r,r*.93,n),'hardware');
 for(let h of a.hinges){box(iron,h.doorPlateX,h.y,.111,.178,.068,.035,'Стальная полоса старой петли');box(iron,h.jambPlateX,h.y,.115,.075,.076,.025,'Скоба крепления петли к косяку');
  for(let j=-1;j<=1;j++){cy(j===0?coDark:iron,h.x,h.y+j*.038,.133,.023,.035,'y','Цилиндрический шарнир петли',.023,10);m14eAudit.hingeSegments++}
  for(let x of [h.side*.262,h.side*.37,h.side*.469])cy(iron,x,h.y,.124,.010,.05,'z','Головка крепёжного винта петли',.009,6);
  m14eAudit.hinges++;}
 let h=a.handle;box(metal,h.x,h.y,.111,.078,.153,.038,'Потёртая металлическая накладка замка');
 for(let sign of [-1,1])cy(coDark,h.x,h.y+sign*.059,.108,.009,.065,'z','Крепёж замковой накладки',.008,6);
 cy(coDark,h.x,h.y-.044,.134,.008,.009,'z','Тёмная скважина замка',.008,8);
 cy(metal,h.x,h.y+.011,.154,.023,.070,'z','Опора дверной ручки',.021,10);
 if(h.kind==='lever'){rod(metal,[h.x,h.y+.011,.187],[h.x-h.side*.115,h.y+.028,.187],.013,'Литая дверная ручка-рычаг');let o=deMesh(new T.SphereGeometry(.016,10,6),metal,group,h.x-h.side*.115,h.y+.028,.187,'Скруглённый конец ручки');add(o,'hardware');}
 if(h.kind==='ring'){let o=deMesh(new T.TorusGeometry(.037,.009,6,18),metal,group,h.x,h.y-.030,.181,'Кольцевая дверная ручка');add(o,'hardware');rod(iron,[h.x-.022,h.y+.008,.181],[h.x+.022,h.y+.008,.181],.012,'Штифт крепления кольца');}
 if(h.kind==='knob'){let o=deMesh(new T.SphereGeometry(.038,12,8),metal,group,h.x,h.y+.011,.188,'Латунная поворотная дверная ручка');o.scale.set(1,.90,.80);add(o,'hardware');}
 m14eAudit.handles[h.kind]++;group.updateWorldMatrix(true,true);
 // Hardware/door actual native local bounds remain strictly inside existing porch envelope; source footprint unchanged.
 let inverse=group.matrixWorld.clone().invert(),bound=new T.Box3();for(let o of all){if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();bound.union(o.geometry.boundingBox.clone().applyMatrix4(inverse.clone().multiply(o.matrixWorld)));}
 let maxOutside=Math.max(0,-.60-bound.min.x,-bound.min.y,-.12-bound.min.z,bound.max.x-.60,bound.max.y-1.94,bound.max.z-.31);if(maxOutside>1e-6)throw Error('M14e assembly exceeds existing porch/door envelope');m14eAudit.maxBoundsOutside=Math.max(m14eAudit.maxBoundsOutside,maxOutside);
 // Every closed leaf interior sample and each hardware plate mount ray hits actual geometry.
 let ray=new T.Raycaster(),dir=V(0,0,-1).transformDirection(group.matrixWorld);function hits(x,y,objects){let p=group.localToWorld(V(x,y,.32));ray.set(p,dir);ray.near=0;ray.far=.40;return ray.intersectObjects(objects,false).length;}
 for(let x of [-.39,-.2,0,.2,.39])for(let y of [.06,.24,.42,.60,.84,1.03,1.29,1.53,1.78]){if(!hits(x,y,panels))throw Error('M14e close-door sample has gap through backing');m14eAudit.actualSolidRays++;}
 for(let p of [...a.hinges.flatMap(t=>[[t.doorPlateX,t.y],[t.jambPlateX,t.y]]),[h.x,h.y]]){if(!hits(...p,hardware)||!hits(...p,panels))throw Error('M14e hardware lacks timber mount');m14eAudit.actualHardwareRays++;}
 m14eAudit.doors.push({k,mode:a.mode,side:a.side,pieces:a.pieces.length,hinges:a.hinges.length,handle:h.kind,bounds:[bound.min.toArray(),bound.max.toArray()]});
}
window.__winterDoorAudit=m14eAudit;
