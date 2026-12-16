/* META Sprite Stacking Cinematic — Canvas2D adapter, source-compatible. */
const CinematicStack = (() => {
  const paths = new Map(), beams = new Map(), clamp = (x,a,b) => Math.max(a,Math.min(b,x));
  const rgba = (c,a) => `rgba(${c[0]},${c[1]},${c[2]},${clamp(a,0,1)})`;
  const shade = (c,f) => `rgb(${c.map(v=>Math.round(clamp(v*f,0,255))).join(',')})`;
  function slices(w,h,k) {
    const key = `${w}:${h}:${k}`; if(paths.has(key)) return paths.get(key);
    const layers = [], N = 12, van = k==='van', sport = k==='sports';
    for(let i=0;i<N;i++) {
      const z=i/(N-1), L=w*.5*(.90+.10*Math.sin(z*Math.PI*.83)), B=h*.5*(.89+.11*Math.sin(z*Math.PI*.83));
      const nose=van?.87:sport?.70:.76, tail=van?.92:.79, inset=(1-z)*.8;
      const p=new Path2D();p.moveTo(-L+4,-B*tail);p.quadraticCurveTo(-L+1,-B*tail,-L+1,-B*.48);p.lineTo(-L+1,B*.48);p.quadraticCurveTo(-L+1,B*tail,-L+5,B*tail);
      p.quadraticCurveTo(-L+8,B-inset,-L+14,B);p.lineTo(L-13,B);p.quadraticCurveTo(L-5,B,L-1,B*nose);p.quadraticCurveTo(L+1,B*.5,L+1,0);p.quadraticCurveTo(L+1,-B*.5,L-1,-B*nose);p.quadraticCurveTo(L-5,-B,L-13,-B);p.lineTo(-L+14,-B);p.quadraticCurveTo(-L+8,-B,-L+4,-B*tail);p.closePath();layers.push(p);
    }
    if(paths.size>=64)paths.delete(paths.keys().next().value); paths.set(key,layers);return layers;
  }
  function body(g,w,h,k,c,f=1) {
    const ls=slices(w,h,k), depth=Math.min(8,h*.24), m=g.getTransform(), a=Math.atan2(m.b,m.a), dx=Math.sin(a)*.86+Math.cos(a)*.36,dy=Math.cos(a)*.86-Math.sin(a)*.36;
    g.save();for(let i=0;i<ls.length;i++){const t=i/(ls.length-1),d=depth*(1-t);g.save();g.translate(dx*d,dy*d);g.fillStyle=shade(c,f*(.30+.70*t));g.fill(ls[i]);g.restore();}
    const p=ls[ls.length-1], grad=g.createLinearGradient(0,-h/2,0,h/2);grad.addColorStop(0,shade(c,f*.49));grad.addColorStop(.12,shade(c,f*1.27));grad.addColorStop(.26,shade(c,f*.93));grad.addColorStop(.52,shade(c,f*1.08));grad.addColorStop(.79,shade(c,f*.78));grad.addColorStop(.91,shade(c,f*1.17));grad.addColorStop(1,shade(c,f*.50));g.fillStyle=grad;g.fill(p);g.strokeStyle='rgba(8,12,20,.68)';g.lineWidth=.75;g.stroke(p);g.clip(p);
    g.strokeStyle='rgba(235,246,255,.25)';g.lineWidth=.75;g.beginPath();g.moveTo(-w*.35,-h*.38);g.lineTo(w*.31,-h*.38);g.quadraticCurveTo(w*.44,-h*.34,w*.46,-h*.19);g.stroke();
    g.strokeStyle='rgba(8,12,20,.35)';g.beginPath();g.moveTo(w*.28,-h*.34);g.lineTo(w*.28,h*.34);g.moveTo(-w*.34,-h*.34);g.lineTo(-w*.34,h*.34);g.stroke();g.restore();
  }
  function ray(x,y,dx,dy,length,blocks) {
    let end=length;for(const b of blocks){let lo=0,hi=end;for(const [p,d,a,z] of [[x,dx,b.x,b.x+b.w],[y,dy,b.y,b.y+b.h]]){if(Math.abs(d)<1e-7){if(p<a||p>z){lo=1;hi=0;break;}}else{let u=(a-p)/d,v=(z-p)/d;if(u>v)[u,v]=[v,u];lo=Math.max(lo,u);hi=Math.min(hi,v);}if(hi<lo)break;}if(hi>=lo&&lo<end)end=Math.max(0,lo);}
    return end;
  }
  function collect(cars,buildings,v,night=false) {
    const cx=(v.x0+v.x1)/2,cy=(v.y0+v.y1)/2, near=(x,y,r)=>x>v.x0-r&&x<v.x1+r&&y>v.y0-r&&y<v.y1+r;
    const lights=[], blocks=buildings.filter(b=>near(b.x+b.w/2,b.y+b.h/2,280+Math.max(b.w,b.h)/2));
    const visible=cars.filter(c=>!c.dead&&near(c.x,c.y,220)&&(c.driver||(c.kind==='police'&&c.sirenOn?.()))).sort((a,b)=>(a.x-cx)**2+(a.y-cy)**2-(b.x-cx)**2-(b.y-cy)**2).slice(0,12);
    for(const c of visible){const a=c.angle,dx=Math.cos(a),dy=Math.sin(a), w=c.t.w/2,h=c.t.h*.31;
      for(const s of [-1,1])lights.push({x:c.x+dx*w-dy*h*s,y:c.y+dy*w+dx*h*s,a,r:night?218:156,spread:.29,col:[255,231,173],power:night?.54:.21});
      if(c.brake)lights.push({x:c.x-dx*w,y:c.y-dy*w,a:a+Math.PI,r:43,spread:1.1,col:[255,40,36],power:.38});
      if(c.kind==='police'&&c.sirenOn?.()){const red=(Math.floor(c.sirenPhase*8)%2)!==0;lights.push({x:c.x,y:c.y,r:128,col:red?[255,48,72]:[65,120,255],power:night?.67:.44});}
    }return {lights,blocks};
  }
  function beam(col,spread) {
    const key=col.join(',')+':'+spread;if(beams.has(key))return beams.get(key);
    const c=document.createElement('canvas');c.width=128;c.height=128;const g=c.getContext('2d'),im=g.createImageData(128,128),d=im.data;
    for(let y=0;y<128;y++)for(let x=0;x<128;x++){const u=(x+.5)/128,v=(y+.5-64)/128*2*Math.tan(spread),r=Math.hypot(u,v),a=Math.abs(Math.atan2(v,u))/spread,i=(y*128+x)*4;const f=Math.pow(Math.max(0,1-r),1.7)*Math.pow(Math.max(0,1-a*a),2);d[i]=col[0];d[i+1]=col[1];d[i+2]=col[2];d[i+3]=Math.round(f*255);}
    g.putImageData(im,0,0);beams.set(key,c);return c;
  }
  function ground(g,scene) {
    g.save();g.globalCompositeOperation='lighter';for(const l of scene.lights){const cone=l.spread!==undefined, n=cone?12:24,a=cone?l.a-l.spread:0,span=cone?l.spread*2:Math.PI*2;
      g.beginPath();if(cone)g.moveTo(l.x,l.y);for(let i=0;i<=n;i++){const t=a+span*i/n,dx=Math.cos(t),dy=Math.sin(t),d=ray(l.x,l.y,dx,dy,l.r,scene.blocks);if(i===0&&!cone)g.moveTo(l.x+dx*d,l.y+dy*d);else g.lineTo(l.x+dx*d,l.y+dy*d);}g.closePath();g.save();g.clip();
      if(cone){g.translate(l.x,l.y);g.rotate(l.a);g.globalAlpha=l.power;const b=l.r*Math.tan(l.spread);g.drawImage(beam(l.col,l.spread),0,-b,l.r,2*b);g.restore();continue;}
      const q=g.createRadialGradient(l.x,l.y,0,l.x,l.y,l.r);q.addColorStop(0,rgba(l.col,l.power));q.addColorStop(.18,rgba(l.col,l.power*.8));q.addColorStop(.60,rgba(l.col,l.power*.25));q.addColorStop(1,rgba(l.col,0));g.fillStyle=q;g.fillRect(l.x-l.r,l.y-l.r,l.r*2,l.r*2);g.restore();
    }g.restore();
  }
  function smoke(g,p,scene) {
    const t=clamp(p.life/p.max,0,1), base=clamp(p.g*255,0,255);let c=[base,base,base];
    for(const l of scene.lights){const dx=p.x-l.x,dy=p.y-l.y,d=Math.hypot(dx,dy);if(d>=l.r)continue;if(l.spread!==undefined&&d>1&&Math.cos(Math.atan2(dy,dx)-l.a)<Math.cos(l.spread))continue;if(ray(l.x,l.y,dx/(d||1),dy/(d||1),d,scene.blocks)<d-1)continue;const k=(1-d/l.r)*l.power;c=c.map((v,i)=>clamp(v+l.col[i]*k,0,255));}
    const r=Math.max(.1,p.r),q=g.createRadialGradient(p.x-r*.2,p.y-r*.16,0,p.x,p.y,r);q.addColorStop(0,rgba(c.map(Math.round),p.a*t));q.addColorStop(.48,rgba(c.map(Math.round),p.a*t*.73));q.addColorStop(1,rgba(c.map(Math.round),0));g.fillStyle=q;g.beginPath();g.arc(p.x,p.y,r,0,Math.PI*2);g.fill();
  }
  return {body,collect,ground,smoke};
})();
