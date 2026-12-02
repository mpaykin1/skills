/* Candidate CPU sprite projection. Original NPC-01 frames, no new poses or geometry. */
function createPedestrians(art,clip){
 const camera=[-.25,2.25,10],f0=[.01,-.055,-1],fl=Math.hypot(...f0),f=f0.map(v=>v/fl),r0=[1,0,.01],rl=Math.hypot(...r0),r=r0.map(v=>v/rl),u=[r[1]*f[2]-r[2]*f[1],r[2]*f[0]-r[0]*f[2],r[0]*f[1]-r[1]*f[0]],lens=198/.43;
 const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),proj=(x,y,z)=>{let q=[x-camera[0],y-camera[1],z-camera[2]],d=dot(q,f);return {x:300+lens*dot(q,r)/d,y:198-lens*dot(q,u)/d,d,scale:lens/d}};
 const dc=document.createElement('canvas');dc.width=600;dc.height=396;const dg=dc.getContext('2d',{willReadFrequently:true});dg.drawImage(art['depth.png'],0,0);const depth=dg.getImageData(0,0,600,396).data;
 const scratch=document.createElement('canvas');scratch.width=220;scratch.height=320;const sg=scratch.getContext('2d',{willReadFrequently:true});
 const lanes=[{z:-.68,x:-7.1,speed:.79,dir:1,phase:.16},{z:.65,x:3.7,speed:.68,dir:-1,phase:.52},{z:3.65,x:-2.35,speed:.92,dir:1,phase:.81}];
 const lights=[[-2,3.49,-1.42,1,.43,.12,18],[-4.8,3.08,-1.2,1,.14,.055,10],[3.8,2.65,-1.08,.1,.63,.65,10],[-.7,3.4,-4.85,.25,.8,.38,4]];
 const limit=12,cycle=2*limit;const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 function draw(g,t){
  for(const a of lanes){
   const x=((a.x+a.dir*a.speed*t+limit)%cycle+cycle)%cycle-limit,z=a.z,p=proj(x,.02,z);const frame=Math.floor((((t*a.speed/clip.stride+a.phase)%1+1)%1)*clip.n),page=art['npc-'+Math.floor(frame/8)],local=frame%8;
   const ww=Math.ceil(clip.w/clip.scale*p.scale),hh=Math.ceil(clip.h/clip.scale*p.scale);if(ww<1||hh<1||ww>220||hh>320)continue;
   // Same foot pivot in either direction, no per-frame rescaling.
   const ox=(a.dir>0?clip.origin[0]:clip.w-clip.origin[0])/clip.scale*p.scale,oy=clip.origin[1]/clip.scale*p.scale,left=Math.round(p.x-ox),top=Math.round(p.y-oy);
   if(left>600||left+ww<0||top>396||top+hh<0)continue;
   sg.clearRect(0,0,ww,hh);sg.save();if(a.dir<0){sg.translate(ww,0);sg.scale(-1,1)}sg.drawImage(page,(local%4)*clip.w,Math.floor(local/4)*clip.h,clip.w,clip.h,0,0,ww,hh);sg.restore();
   const data=sg.getImageData(0,0,ww,hh),pixels=data.data;let rgb=[.19,.22,.23];for(const l of lights){const dist=(x-l[0])**2+(.9-l[1])**2+(z-l[2])**2;for(let k=0;k<3;k++)rgb[k]+=l[3+k]*l[6]/(4+dist)*.42;}rgb=rgb.map(v=>clamp(v,.14,1.16));
   // Fade only outside the view route; natural shadow and source-depth occlusion.
   const fade=clamp((limit-Math.abs(x))/.7,0,1);
   for(let yy=0;yy<hh;yy++)for(let xx=0;xx<ww;xx++){const i=4*(yy*ww+xx);if(!pixels[i+3])continue;const sx=left+xx,sy=top+yy;for(let k=0;k<3;k++)pixels[i+k]=Math.round(pixels[i+k]*rgb[k]);pixels[i+3]*=fade;if(sx>=0&&sx<600&&sy>=0&&sy<396){const ray=Math.sqrt(1+((sx-300)/lens)**2+((sy-198)/lens)**2),sceneDist=depth[4*(sy*600+sx)]/255*40;if(sceneDist+.28<p.d*ray)pixels[i+3]=0;}}
   sg.putImageData(data,0,0);g.save();g.globalAlpha=.24*fade;g.fillStyle='#05080a';g.beginPath();g.ellipse(p.x,p.y,ww*.42,Math.max(1,ww*.105),0,0,Math.PI*2);g.fill();g.restore();
   // Approximate wet-floor reflection with vertical compression and fade, not a second actor.
   if(z>=0){g.save();g.globalAlpha=.16;g.translate(left,p.y+1);g.scale(1,-.35);g.drawImage(scratch,0,0,ww,hh,0,-hh,ww,hh);g.restore();}
   g.drawImage(scratch,0,0,ww,hh,left,top,ww,hh);
  }
 }
 return {draw};
}
