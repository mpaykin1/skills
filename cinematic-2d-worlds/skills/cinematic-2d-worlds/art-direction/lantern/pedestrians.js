/* CPU deferred surface lighting for original mesh-derived pedestrian animation. */
function createPedestrians(art,clip){
 const camera=[-.25,2.25,10],f0=[.01,-.055,-1],fl=Math.hypot(...f0),f=f0.map(v=>v/fl),r0=[1,0,.01],rl=Math.hypot(...r0),r=r0.map(v=>v/rl),u=[r[1]*f[2]-r[2]*f[1],r[2]*f[0]-r[0]*f[2],r[0]*f[1]-r[1]*f[0]],lens=198/.43;
 const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),proj=(x,y,z)=>{let q=[x-camera[0],y-camera[1],z-camera[2]],d=dot(q,f);return {x:300+lens*dot(q,r)/d,y:198-lens*dot(q,u)/d,d,scale:lens/d}};
 function pixels(im){let c=document.createElement('canvas');c.width=im.width;c.height=im.height;let g=c.getContext('2d',{willReadFrequently:true});g.drawImage(im,0,0);return g.getImageData(0,0,c.width,c.height).data}
 const depth=pixels(art['depth.png']),maps={};for(const name of Object.keys(art))if(/^(albedo|surface)-/.test(name))maps[name]=pixels(art[name]);
 const scratch=document.createElement('canvas'),sg=scratch.getContext('2d');scratch.width=clip.w;scratch.height=clip.h;const image=sg.createImageData(clip.w,clip.h);
 const lanes=[{z:-.68,x:-7.1,speed:.79,dir:1,phase:.16},{z:.65,x:3.7,speed:.68,dir:-1,phase:.52},{z:3.65,x:-2.35,speed:.92,dir:1,phase:.81}].sort((a,b)=>a.z-b.z);
 const lights=[[-2,3.49,-1.42,1,.43,.12,18],[-4.8,3.08,-1.2,1,.14,.055,10],[3.8,2.65,-1.08,.1,.63,.65,10],[3.6,2.66,-3.12,.28,.85,.65,6],[-5,2.7,-3.75,1,.49,.22,5],[-.7,3.4,-4.85,.25,.8,.38,4]];
 const limit=12,cycle=2*limit,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 function draw(g,t){
  for(const a of lanes){
   const x=((a.x+a.dir*a.speed*t+limit)%cycle+cycle)%cycle-limit,z=a.z,p=proj(x,.02,z),frame=Math.floor((((t*a.speed/clip.stride+a.phase)%1+1)%1)*clip.n),page=Math.floor(frame/8),local=frame%8;
   const scale=p.scale/clip.scale,ww=clip.w*scale,hh=clip.h*scale,left=p.x-clip.origin[0]*scale,top=p.y-clip.origin[1]*scale;if(left>600||left+ww<0||top>396||top+hh<0)continue;
   const alb=maps[`albedo-${a.dir}-${page}`],surf=maps[`surface-${a.dir}-${page}`],data=image.data;data.fill(0);const fade=clamp((limit-Math.abs(x))/.7,0,1);
   for(let yy=0;yy<clip.h;yy++)for(let xx=0;xx<clip.w;xx++){
    const si=4*((Math.floor(local/4)*clip.h+yy)*clip.w*4+(local%4)*clip.w+xx),i=4*(yy*clip.w+xx);if(!alb[si+3])continue;
    let nx=surf[si]/127.5-1,ny=surf[si+1]/127.5-1,nz=Math.sqrt(Math.max(0,1-nx*nx-ny*ny)),wz=z+surf[si+2]/255-.5,wx=x+(xx+.5-clip.origin[0])/clip.scale,wy=(clip.origin[1]-yy-.5)/clip.scale+.02;
    const sx=Math.floor(left+(xx+.5)*scale),sy=Math.floor(top+(yy+.5)*scale),dist=Math.hypot(wx-camera[0],wy-camera[1],wz-camera[2]);if(sx>=0&&sx<600&&sy>=0&&sy<396&&depth[4*(sy*600+sx)]/255*40+.24<dist)continue;
    let R=.13,G=.15,B=.17;for(const l of lights){const dx=l[0]-wx,dy=l[1]-wy,dz=l[2]-wz,ds=dx*dx+dy*dy+dz*dz,nd=Math.max(0,(nx*dx+ny*dy+nz*dz)/Math.sqrt(ds)),k=l[6]/(2+ds)*(.12+nd*.82);R+=k*l[3];G+=k*l[4];B+=k*l[5]}
    // Camera-facing surfaces receive soft diffuse ambient and the actual six world lights.
    data[i]=Math.min(255,alb[si]*Math.sqrt(R));data[i+1]=Math.min(255,alb[si+1]*Math.sqrt(G));data[i+2]=Math.min(255,alb[si+2]*Math.sqrt(B));data[i+3]=Math.round(fade*255);
   }
   sg.putImageData(image,0,0);
   // Ground contacts use original per-frame foot positions, not a generic shadow beneath the root.
   const feet=clip.contacts[frame];for(const foot of feet){if(!foot.stance)continue;const fp=proj(x+a.dir*foot.z,.02,z-a.dir*foot.side*.104);g.save();g.translate(fp.x,fp.y);g.scale(Math.max(1,fp.scale*.13),Math.max(.7,fp.scale*.05));let sh=g.createRadialGradient(0,0,0,0,0,1);sh.addColorStop(0,`rgba(3,5,6,${.48*fade})`);sh.addColorStop(1,'rgba(3,5,6,0)');g.fillStyle=sh;g.fillRect(-1,-1,2,2);g.restore()}
   if(z>=0){g.save();g.translate(left,p.y);g.scale(1,-.36);g.globalAlpha=.13*fade;g.drawImage(scratch,0,-hh,ww,hh);g.restore()}
   g.drawImage(scratch,left,top,ww,hh);
  }
 }
 return {draw};
}
