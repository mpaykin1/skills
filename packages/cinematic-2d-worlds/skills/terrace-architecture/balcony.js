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

// Mid-plan projection of the original GLB surface and the same 64 true foliage slices.
// Source-image facade uses 2D coordinates; this is an explicitly approximate Canvas view.
function drawFacadeTerrace(g, ox, base, S, t, images, phase) {
 const F=BALCONY.foliage,atlas=images['balcony-foliage']; if(!atlas?.naturalWidth)return;
 const shift=.28,tilt=.24,proj=(x,y,z)=>[ox+S*(x+shift*z),base+S*(-y+tilt*z)];
 const q=[];
 for(const face of BALCONY.polygons){let z=0,y=0;for(const p of face.p){z+=p[2];y+=p[1]}q.push({d:(z+.11*y)/face.p.length,face});}
 for(const x of [-.94,.94])for(let n=0;n<F.layers;n++){const h=n*F.pitch; q.push({d:.49+h*.2,n,x:x+Math.sin(t*.92+phase+x+h*2.6)*.064*h*h,y:.245+h,z:.46});}
 q.sort((a,b)=>a.d-b.d);
 // Cast shadow from the projecting deck onto the original facade texture.
 g.save();g.fillStyle='rgba(4,8,10,.44)';g.beginPath();g.ellipse(ox+S*.1,base+S*.2,S*1.56,S*.14,0,0,Math.PI*2);g.fill();g.restore();
 for(const o of q){if(o.face){const f=o.face;g.beginPath();g.moveTo(...proj(...f.p[0]));for(let j=1;j<f.p.length;j++)g.lineTo(...proj(...f.p[j]));g.closePath();g.fillStyle=`rgb(${Math.round(f.c[0]*.88)},${Math.round(f.c[1]*.89)},${Math.round(f.c[2]*.85)})`;g.fill();}else{const a=proj(o.x-F.width*F.pitch*.5,o.y,o.z-F.depth*F.pitch*.5);g.save();g.transform(S*F.pitch,0,S*shift*F.pitch,S*tilt*F.pitch,a[0],a[1]);g.drawImage(atlas,(o.n%F.columns)*F.width,Math.floor(o.n/F.columns)*F.depth,F.width,F.depth,0,0,F.width,F.depth);g.restore();}}
}
