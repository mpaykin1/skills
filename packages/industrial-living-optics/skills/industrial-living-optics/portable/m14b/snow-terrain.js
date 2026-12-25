// M14b: correlated, seeded wind-eroded relief on the real existing indexed ground mesh.
// No body temperature, human motion, road edit, or new texture/geometry resource.
const m14bClamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const m14bSmooth=t=>{t=m14bClamp(t,0,1);return t*t*(3-2*t);};
function m14bHash(x,z,s){let a=Math.imul(x|0,374761393)+Math.imul(z|0,668265263)+Math.imul(s|0,1442695041)|0;a=Math.imul(a^(a>>>13),1274126177);return ((a^(a>>>16))>>>0)/4294967296;}
function m14bNoise(x,z,s){let a=Math.floor(x),b=Math.floor(z),u=m14bSmooth(x-a),v=m14bSmooth(z-b);let n=(i,j)=>m14bHash(i,j,s);return(n(a,b)*(1-u)+n(a+1,b)*u)*(1-v)+(n(a,b+1)*(1-u)+n(a+1,b+1)*u)*v;}
function m14bField(x,z,seed,theta){
 const c=Math.cos(theta),s=Math.sin(theta),u=x*c+z*s,v=-x*s+z*c,W=m14bNoise(u*.073,v*.10,seed+1),B=m14bNoise(u*.14+2.1*W,v*.25-1.6*W,seed+2),F=m14bNoise(u*.27+W,v*.53+B,seed+3),fine=m14bNoise(u*.91+3*B,v*1.36+W,seed+4),grain=m14bNoise(x*2.2,z*2.6,seed+5);
 let ridge=Math.pow(Math.max(0,1-Math.abs(2*B-1)),2),drift=m14bClamp((.56*W+.29*B+.15*F-.25)*2,0,1),h=.30*(W-.5)+.14*(ridge-.5)+.07*(F-.5);
 return{h,dx:.42*(m14bNoise(x*.23,z*.31,seed+6)-.5),dz:.42*(m14bNoise(x*.29,z*.22,seed+7)-.5),drift,crust:1-drift,grain,fine,ridge};
}
function m14bDistanceToBox(x,z,b){let dx=Math.max(0,b.x0-x,x-b.x1),dz=Math.max(0,b.z0-z,z-b.z1);return Math.hypot(dx,dz);}
function m14bRouteDistance(x,z,route){let min=Infinity;for(let [px,pz] of route){let q=(x-px)**2+(z-pz)**2;if(q<min)min=q;}return Math.sqrt(min);}
function m14bMask(x,z,boxes,route){
 if(![x,z].every(Number.isFinite)||!Array.isArray(boxes)||!Array.isArray(route)||!route.length)throw Error('invalid terrain support mask');
 let seam=Math.min(x+46,46-x,z+152,-45-z,18-x);if(seam<3.25)return 0;
 let d=m14bRouteDistance(x,z,route);if(d<6.4)return 0;
 let b=Infinity;for(let q of boxes){b=Math.min(b,m14bDistanceToBox(x,z,q));if(b<3.25)return 0;}
 return Math.min(m14bSmooth((seam-3.25)/3.5),m14bSmooth((d-6.4)/3.5),m14bSmooth((b-3.25)/3.5));
}
function m14bTexel(rgb,rgh,field,mask){
 if(!mask)return {rgb,rgh};
 let lift=18*(field.drift-.5)+12*(field.ridge-.5)+14*(field.fine-.5)+9*(field.grain-.5),warm=field.crust*.8;
 return{rgb:[m14bClamp(Math.round(rgb[0]+mask*(lift+3*warm)),0,255),m14bClamp(Math.round(rgb[1]+mask*(lift+warm)),0,255),m14bClamp(Math.round(rgb[2]+mask*(lift-2*warm)),0,255)],rgh:m14bClamp(Math.round(rgh+mask*(18*(field.drift-.5)+10*(field.grain-.5))),0,255)};
}
if(typeof module!=='undefined'&&module.exports)module.exports={m14bField,m14bDistanceToBox,m14bRouteDistance,m14bMask,m14bTexel};
