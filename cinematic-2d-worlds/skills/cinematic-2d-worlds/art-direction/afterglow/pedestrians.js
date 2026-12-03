/* CPU deferred surface lighting for original mesh-derived pedestrian animation. */
function createPedestrians(art,clip){
 const camera=[-.25,2.25,10],f0=[.01,-.055,-1],fl=Math.hypot(...f0),f=f0.map(v=>v/fl),r0=[1,0,.01],rl=Math.hypot(...r0),r=r0.map(v=>v/rl),u=[r[1]*f[2]-r[2]*f[1],r[2]*f[0]-r[0]*f[2],r[0]*f[1]-r[1]*f[0]],lens=198/.43;
 const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),proj=(x,y,z)=>{let q=[x-camera[0],y-camera[1],z-camera[2]],d=dot(q,f);return {x:300+lens*dot(q,r)/d,y:198-lens*dot(q,u)/d,d,scale:lens/d}};
 function pixels(im){let c=document.createElement('canvas');c.width=im.width;c.height=im.height;let g=c.getContext('2d',{willReadFrequently:true});g.drawImage(im,0,0);return g.getImageData(0,0,c.width,c.height).data}
 const depth=pixels(art['depth.png']),maps={};for(const name of Object.keys(art))if(/^(albedo|surface)-/.test(name))maps[name]=pixels(art[name]);
 const scratch=document.createElement('canvas'),sg=scratch.getContext('2d');scratch.width=clip.w;scratch.height=clip.h;const image=sg.createImageData(clip.w,clip.h);
 const ic=document.createElement('canvas');ic.width=clip.idle.w;ic.height=clip.idle.h;const ig=ic.getContext('2d',{willReadFrequently:true});
 const lanes=[{z:-.68,x:-7.1,speed:.79,dir:1,phase:.16},{z:.65,x:3.7,speed:.68,dir:-1,phase:.52},{z:4.25,x:-3.7,speed:.79,dir:1,phase:.77,near:true}];
 const lights=[[-2,3.49,-1.42,1,.43,.12,27],[-4.8,3.08,-1.2,1,.14,.055,10],[3.8,2.65,-1.08,.1,.63,.65,5],[3.6,2.66,-3.12,.28,.85,.65,3.5],[-5,2.7,-3.75,1,.49,.22,5],[-.7,3.4,-4.85,.25,.8,.38,4]];
 const limit=12,cycle=2*limit,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 function draw(g,t,player){
  const actors=lanes.map(a=>({...a,x:((a.x+a.dir*a.speed*t+limit)%cycle+cycle)%cycle-limit,y:0,frame:Math.floor((((t*a.speed/clip.stride+a.phase)%1+1)%1)*clip.n)}));actors.push({...player,frame:Math.floor(player.phase*clip.n),isPlayer:true});actors.sort((a,b)=>a.z-b.z);
  for(const a of actors){
   const x=a.x,z=a.z,y=a.y||0,p=proj(x,y+.02,z),frame=a.frame,page=Math.floor(frame/8),local=frame%8;
   if(a.isPlayer&&!a.moving){const c=clip.idle,frame=Math.floor(t*c.fps)%c.n,img=art['idle-'+Math.floor(frame/8)],k=frame%8,scale=p.scale/c.scale,w=c.w*scale,h=c.h*scale,left=p.x-c.origin[0]*scale,top=p.y-c.origin[1]*scale;
    // Original idle artwork faces the camera. Depth mask and local illumination are applied to the original frames.
    ig.clearRect(0,0,c.w,c.h);ig.drawImage(img,(k%4)*c.w,Math.floor(k/4)*c.h,c.w,c.h,0,0,c.w,c.h);const id=ig.getImageData(0,0,c.w,c.h),dd=id.data;let rgb=[.065,.085,.105];for(const l of lights){let ds=(x-l[0])**2+(y+.9-l[1])**2+(z-l[2])**2;for(let j=0;j<3;j++)rgb[j]+=l[j+3]*l[6]/(4+ds)*.48}for(let yy=0;yy<c.h;yy++)for(let xx=0;xx<c.w;xx++){let j=4*(yy*c.w+xx);if(!dd[j+3])continue;let sx=Math.floor(left+(xx+.5)*scale),sy=Math.floor(top+(yy+.5)*scale),dist=Math.hypot(x-camera[0]+(xx-c.origin[0])/c.scale,y-camera[1]+(c.origin[1]-yy)/c.scale,z-camera[2]);if(sx>=0&&sx<600&&sy>=0&&sy<396&&depth[4*(sy*600+sx)]/255*40+.24<dist){dd[j+3]=0;continue}for(let j2=0;j2<3;j2++)dd[j+j2]=Math.min(255,dd[j+j2]*Math.sqrt(rgb[j2]))}ig.putImageData(id,0,0);g.save();g.globalAlpha=.29;g.fillStyle='#06080a';g.beginPath();g.ellipse(p.x,p.y,11*p.scale/46,3*p.scale/46,0,0,Math.PI*2);g.fill();g.restore();g.drawImage(ic,left,top,w,h);continue;}

   const scale=p.scale/clip.scale,ww=clip.w*scale,hh=clip.h*scale,left=p.x-clip.origin[0]*scale,top=p.y-clip.origin[1]*scale;if(left>600||left+ww<0||top>396||top+hh<0)continue;
   const alb=maps[`albedo-${a.dir}-${page}`],surf=maps[`surface-${a.dir}-${page}`],data=image.data;data.fill(0);const fade=clamp((limit-Math.abs(x))/.7,0,1);
   for(let yy=0;yy<clip.h;yy++)for(let xx=0;xx<clip.w;xx++){
    const si=4*((Math.floor(local/4)*clip.h+yy)*clip.w*4+(local%4)*clip.w+xx),i=4*(yy*clip.w+xx);if(!alb[si+3])continue;
    let nx=surf[si]/127.5-1,ny=surf[si+1]/127.5-1,nz=Math.sqrt(Math.max(0,1-nx*nx-ny*ny)),wz=z+surf[si+2]/255-.5,wx=x+(xx+.5-clip.origin[0])/clip.scale,wy=y+(clip.origin[1]-yy-.5)/clip.scale+.02;
    const sx=Math.floor(left+(xx+.5)*scale),sy=Math.floor(top+(yy+.5)*scale),dist=Math.hypot(wx-camera[0],wy-camera[1],wz-camera[2]);if(sx>=0&&sx<600&&sy>=0&&sy<396&&depth[4*(sy*600+sx)]/255*40+.24<dist)continue;
    let R=.05,G=.065,B=.085;for(const l of lights){const dx=l[0]-wx,dy=l[1]-wy,dz=l[2]-wz,ds=dx*dx+dy*dy+dz*dz,nd=Math.max(0,(nx*dx+ny*dy+nz*dz)/Math.sqrt(ds)),k=l[6]/(2+ds)*(.12+nd*.82);R+=k*l[3];G+=k*l[4];B+=k*l[5]}
    // Camera-facing surfaces receive soft diffuse ambient and the actual six world lights.
    data[i]=Math.min(255,alb[si]*Math.sqrt(R));data[i+1]=Math.min(255,alb[si+1]*Math.sqrt(G));data[i+2]=Math.min(255,alb[si+2]*Math.sqrt(B));data[i+3]=Math.round(fade*255);
   }
   sg.putImageData(image,0,0);
   // Ground contacts use original per-frame foot positions, not a generic shadow beneath the root.
   const feet=clip.contacts[frame];for(const foot of feet){if(!foot.stance)continue;const side=Math.abs(a.dir)===1;const fp=proj(x+(side?a.dir*foot.z:(a.dir/2)*foot.side*.104),y+.02,z+(side?-a.dir*foot.side*.104:(a.dir/2)*foot.z));g.save();g.translate(fp.x,fp.y);g.scale(Math.max(1,fp.scale*.13),Math.max(.7,fp.scale*.05));let sh=g.createRadialGradient(0,0,0,0,0,1);sh.addColorStop(0,`rgba(3,5,6,${.48*fade})`);sh.addColorStop(1,'rgba(3,5,6,0)');g.fillStyle=sh;g.fillRect(-1,-1,2,2);g.restore()}
   if(z>=0){g.save();g.translate(left,p.y);g.scale(1,-.36);g.globalAlpha=.13*fade;g.drawImage(scratch,0,-hh,ww,hh);g.restore()}
   g.save();if(a.near)g.filter="brightness(.42) blur(1.2px)";g.drawImage(scratch,left,top,ww,hh);g.restore();
  }
 }
 return {draw,project:proj};
}
