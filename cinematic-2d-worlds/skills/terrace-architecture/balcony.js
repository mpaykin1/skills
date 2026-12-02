/* CPU projection of actual bevelled 3D architecture and true XYZ foliage slices.
   Candidate art, painter projection (no depth buffer); no physics or WebGL claims. */
function renderBalcony(g,W,H,cam,t,images){
 const data=BALCONY, atlas=images['balcony-foliage'];if(!data||!atlas?.naturalWidth)return;
 const S=H/7.0,base=H*.976, offset=cam*.0125, period=2.92, origin=Math.floor(offset/period), tilt=.31+.055*Math.sin(t*.24), shift=.32+.07*Math.cos(t*.21);
 const F=data.foliage, proj=(x,y,z,ox)=>[ox+S*(x+shift*z),base+S*(-y+tilt*z)];
 const queue=[];
 for(let i=origin-4;i<=origin+4;i++){
  // Continuous near walkway modules in consistent world coordinates; no flat billboard.
  const ox=W*.5+(i*period-offset-.1)*S;if(ox+2.4*S<0||ox-2.4*S>W)continue;
  for(const face of data.polygons){const p=face.p; const z=p.reduce((a,v)=>a+v[2],0)/p.length;const y=p.reduce((a,v)=>a+v[1],0)/p.length;const x=p.reduce((a,v)=>a+v[0],0)/p.length;queue.push({d:z+y*.12-x*.035,face,p,ox});}
  for(const x of (i%3===1?[-.94]:[-.94,.94]))for(let n=0;n<F.layers;n++){
    const h=n*F.pitch,dx=Math.sin(t*.92+i*1.7+x+h*2.6)*.064*h*h;
    const z=.46;queue.push({d:z+h*.21+.03,leaf:true,n,x:x+dx,y:.245+h,z,ox});
  }
 }
 queue.sort((a,b)=>a.d-b.d);
 for(const q of queue){if(q.leaf){const w=F.width*F.pitch,d=F.depth*F.pitch;const a=proj(q.x-w*.5,q.y,q.z-d*.5,q.ox);g.save();g.transform(S*F.pitch,0,S*shift*F.pitch,S*tilt*F.pitch,a[0],a[1]);g.drawImage(atlas,(q.n%F.columns)*F.width,Math.floor(q.n/F.columns)*F.depth,F.width,F.depth,0,0,F.width,F.depth);g.restore();continue;}
  const pts=q.p.map(v=>proj(...v,q.ox));g.beginPath();g.moveTo(...pts[0]);for(let j=1;j<pts.length;j++)g.lineTo(...pts[j]);g.closePath();const col=q.face.c;g.fillStyle=`rgb(${Math.round(col[0]*.77)},${Math.round(col[1]*.86)},${Math.round(col[2]*.91)})`;g.fill();
 }
}
