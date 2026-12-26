// Real convex chipped-corner sheet plate with shallow dent and sealed edges.
// Local coordinates: (x depth, y vertical, z along original wall bay).
function m14nHash(n){let x=Math.imul(n|0,374761393)^0x5e6a317; x=Math.imul(x^(x>>>13),1274126177);return((x^(x>>>16))>>>0)/4294967296;}
function m14nPlan(i,k,side,bay,lower,x,z,front,back){
 if(![i,k,side,bay,lower,x,z,front,back].every(Number.isFinite)||!Number.isInteger(i)||i<0||i>4||!Number.isInteger(k)||k<0||Math.abs(side)!==1||bay<1.7||lower<2||front<=back)throw Error('invalid source bay');
 let seed=917+i*131+k*31+(side>0?11:3),q=n=>m14nHash(seed+n*57),large=i===1||i===3,
 w=Math.min(bay-.92,(large?.81:.66)*bay)*( .87+.12*q(1)),h=Math.min(lower-.86,large?1.65:1.48)*(.76+.23*q(2)),
 cy=.48+h*.5+.17*q(3),cz=z+(q(4)-.5)*Math.min(.16,(bay-w-.82)*.3),th=.045+.023*q(5),dent=.006+.006*q(6),hx=w/2,hy=h/2;
 // Eight convex bevels; each corner has independent chip chamfer with still-sealed edge.
 let a=.065+.09*q(7),b=.065+.08*q(8),c=.055+.10*q(9),d=.07+.10*q(10);
 let ring=[[-hx+a,-hy],[hx-b,-hy],[hx,-hy+b],[hx,hy-c],[hx-c,hy],[-hx+d,hy],[-hx,hy-d],[-hx,-hy+a]];
 let bolts=[[-hx*.72,-hy*.67],[hx*.72,-hy*.67],[hx*.72,hy*.67],[-hx*.72,hy*.67]].map(([u,v],j)=>({u,v,r:.040+.014*q(12+j),seed:seed+j}));
 let wallX=x+side*.12,faceX=wallX+side*th;
 return {i,k,side,bay,lower,x,z,front,back,seed,w,h,cy,cz,th,dent,ring,bolts,wallX,faceX,kind:(i+k+(side>0?1:0))%3===0?'rust':'paint'};
}
function m14nDepth(q,u,v){
 // Concave dent follows the actual center fan interpolation. Boundary lies at full sheet thickness.
 let t=0;
 for(let j=0;j<q.ring.length;j++){let [a,b]=q.ring[j],[c,d]=q.ring[(j+1)%q.ring.length],dx=c-a,dy=d-b,cross=dx*(v-b)-dy*(u-a),origin=dx*(-b)-dy*(-a);if(origin<=0)throw Error('nonconvex sheet');t=Math.max(t,1-cross/origin);}
 return q.th-q.dent*(1-Math.min(1,Math.max(0,t)));
}
function m14nMeshArrays(q){
 let p=[],uv=[],tri=0,n=q.ring.length;
 const put=(a,b,c,ta,tb,tc,rev)=>{let r=rev?[a,c,b]:[a,b,c],t=rev?[ta,tc,tb]:[ta,tb,tc];for(let j=0;j<3;j++){p.push(...r[j]);uv.push(...t[j]);}tri++;};
 const get=(a,f)=>[q.wallX+q.side*(f?m14nDepth(q,a[0],a[1]):0),q.cy+a[1],q.cz+a[0]],map=a=>[.5+a[0]/q.w,.5+a[1]/q.h],o=[0,0];
 for(let j=0;j<n;j++){let a=q.ring[j],b=q.ring[(j+1)%n];
  put(get(o,true),get(a,true),get(b,true),map(o),map(a),map(b),q.side>0);
  put(get(o,false),get(a,false),get(b,false),map(o),map(a),map(b),q.side<0);
  // Outer sealed edge. Correct opposite normals on the paired front/back skin.
  put(get(a,false),get(b,false),get(b,true),[0,0],[1,0],[1,1],q.side>0);
  put(get(a,false),get(b,true),get(a,true),[0,0],[1,1],[0,1],q.side>0);
 }
 return {p,uv,tri};
}
if(typeof module!=='undefined'&&module.exports)module.exports={m14nPlan,m14nDepth,m14nMeshArrays};
