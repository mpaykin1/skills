function m14jRoad(road,prior){
 if(!road?.geometry?.index||road.geometry.attributes.position.count!==1232||road.geometry.index.count!==6660)throw Error('M14j exact source road unavailable');
 let g=road.geometry,material=prior.clone(),audit={scope:'single existing 112-row continuous winter street only',materialClones:1,addedTextures:0,addedDraws:0,addedVertices:0,addedIndices:0,addedBuffers:0,physicalDisplacement:false,opticalHeightBound:.004,roughness:[.22,.97],compiled:0,sourceVertices:g.attributes.position.count,sourceTriangles:g.index.count/3};
 m14jAttachRoad(material,prior,audit);road.material=material;
 // Source face ranges permit physical road-surface inspection without huge root picking or extra geometry.
 let ranges=[],p=g.attributes.position,ix=g.index;
 for(let i=0;i<111;i+=8){let start=i*20,end=Math.min(111,i+8)*20,box=new T.Box3();for(let j=start*3;j<end*3;j++)box.expandByPoint(V().fromBufferAttribute(p,ix.getX(j)));ranges.push({start,end,name:'Обледенелая колея '+(ranges.length+1),box});}
 road.userData.m12Ranges=ranges;road.userData.m14jRoad=true;audit.sourceRanges=ranges.length;window.__winterRoadAudit=audit;
}
