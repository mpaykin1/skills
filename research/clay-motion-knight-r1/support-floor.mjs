// Evaluate actual local mesh positions transformed by authored joint world matrices.
export function minWorldY(parts){
 let y=Infinity;
 for(const m of parts){const a=m.geometry.attributes.position.array,e=m.matrixWorld.elements;for(let i=0;i<a.length;i+=3)y=Math.min(y,e[1]*a[i]+e[5]*a[i+1]+e[9]*a[i+2]+e[13]);}
 if(!Number.isFinite(y))throw Error('no finite source support vertices');return y;
}
export function placeOnFloor(root,footParts,floor){
 if(!Number.isFinite(floor))throw Error('invalid floor');
 root.position.y=0;root.updateMatrixWorld(true);root.position.y=floor-minWorldY(footParts);root.updateMatrixWorld(true);return minWorldY(footParts)-floor;
}
