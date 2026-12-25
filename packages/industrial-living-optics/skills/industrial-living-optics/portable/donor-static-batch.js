// Source-authentic optimization of explicitly static scenery only. Preserve every vertex/normal/UV and material.
function batchDonorStatic(region){
 region.updateMatrixWorld(true);const inv=region.matrixWorld.clone().invert(),groups=new Map(),src=[];
 const animated=new Set(roomMotion.map(x=>x.obj));
 const acceptable=/^(Дерево|Заснеженный куст|Сухая трава|Тротуар|Старая ограда|Старая вывеска|Фонарь|Фонарь у прохода|Баки у гаража|Дом|Старый гараж)$/;
 for(let root of region.children.slice()){
  if(!root.isGroup||!acceptable.test(root.userData.pickName||''))continue;
  root.traverse(o=>{
   for(let q=o;q&&q!==root.parent;q=q.parent)if(animated.has(q)||q.userData.dynamicRoom)return;
   if(!o.isMesh||o.isInstancedMesh||o.isSkinnedMesh||Array.isArray(o.material)||o.material.transparent||o.material.isShaderMaterial||o.material.onBeforeCompile!==T.Material.prototype.onBeforeCompile||o.geometry.morphAttributes.position?.length)return;
   let attr=o.geometry.attributes,keys=Object.keys(attr).sort();if(!keys.every(k=>['position','normal','uv','uv2','color','tangent'].includes(k))||!attr.position||!attr.normal)return;
   let m=new T.Matrix4().multiplyMatrices(inv,o.matrixWorld);if(m.determinant()<0)return;
   let p=V().setFromMatrixPosition(m),cell=Math.floor(p.x/10)+','+Math.floor(p.z/10),key=[cell,o.material.uuid,o.castShadow,o.receiveShadow,o.renderOrder,keys.join(',')].join('|');
   if(!groups.has(key))groups.set(key,[]);groups.get(key).push({o,m,keys,root});
  });
 }
 let before=0,after=0;
 for(let list of groups.values()){
  if(list.length<2)continue;
  let columns={},range=[],offset=0;for(let k of list[0].keys)columns[k]=[];
  for(let row of list){let {o,m,keys,root}=row,geo=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();geo.applyMatrix4(m);geo.computeBoundingBox();
   for(let k of keys){let a=geo.attributes[k];for(let j=0;j<a.array.length;j++)columns[k].push(a.array[j]);}
   offset+=geo.attributes.position.count;range.push([offset,{name:o.userData.pickName||root.userData.pickName,center:geo.boundingBox.getCenter(V()).toArray(),size:geo.boundingBox.getSize(V()).toArray(),local:true}]);
   geo.dispose();o.removeFromParent();before++;
  }
  let g=new T.BufferGeometry();for(let k of list[0].keys){let a=list[0].o.geometry.attributes[k];g.setAttribute(k,new T.BufferAttribute(new a.array.constructor(columns[k]),a.itemSize,a.normalized));}
  g.computeBoundingSphere();let o=new T.Mesh(g,list[0].o.material);o.castShadow=list[0].o.castShadow;o.receiveShadow=list[0].o.receiveShadow;o.renderOrder=list[0].o.renderOrder;o.userData.pickRanges=range;region.add(o);after++;
 }
 return{before,after,saved:before-after};
}
