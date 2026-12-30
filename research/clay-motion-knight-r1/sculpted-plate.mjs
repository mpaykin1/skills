function polygonDist(x,y,poly){
 const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
 let d=1e6,inside=false;
 for(let i=0,j=poly.length-1;i<poly.length;j=i++){
  let a=poly[j],b=poly[i],dx=b[0]-a[0],dy=b[1]-a[1],px=x-a[0],py=y-a[1],t=clamp((px*dx+py*dy)/(dx*dx+dy*dy),0,1);
  d=Math.min(d,Math.hypot(px-t*dx,py-t*dy));if((a[1]>y)!=(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])inside=!inside;
 }return inside?-d:d;
}
export function plateShape(poly,t,dome,seed,nv){
 const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
 let xmax=Math.max(...poly.map(p=>Math.abs(p[0]))),ymax=Math.max(...poly.map(p=>Math.abs(p[1]))),r=.038;
 return (x,y,z)=>{
  let drift=nv(x*4+seed,y*4-seed,z*2)*.016;
  let d=polygonDist(x+drift,y+nv(x*3,y*3+seed,z*2)*.012,poly);
  let z0=dome*(1-clamp((x/(xmax+.001))**2*.77+(y/(ymax+.001))**2*.16,0,1))+.022*nv(x*4+seed,y*4,z*2);
  let q=Math.abs(z-z0)-t;
  return Math.hypot(Math.max(d,0),Math.max(q,0))+Math.min(Math.max(d,q),0)-r;
 };
}
