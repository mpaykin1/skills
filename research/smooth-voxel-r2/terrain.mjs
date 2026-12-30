import {surfaceNets} from './vendor/surfacenets-owned.mjs';
import * as T from 'three';
import {MeshBVH} from 'three-mesh-bvh';
export const STEP=.6, SIZE=16, MIN=[-32,-16,-32], MAX=[32,32,32];
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)), mix=(a,b,t)=>a+(b-a)*t;
const smooth=(a,b,t)=>{const x=clamp((t-a)/(b-a));return x*x*(3-2*x)};
function smoothMin(a,b,k){const h=clamp(.5+.5*(b-a)/k); return mix(b,a,h)-k*h*(1-h);}
const smoothMax=(a,b,k)=>-smoothMin(-a,-b,k);
function rnoise(x,z){return Math.sin(x*.41+Math.sin(z*.29)*1.5)*.72+Math.sin(z*.61+x*.17)*.36+Math.cos(x*.91-z*.73)*.16;}
export function terrainDensity(gx,gy,gz){
  const x=gx*STEP,y=gy*STEP,z=gz*STEP;
  const radial=Math.sqrt((x/17.25)**2+(z/16.2)**2);
  const top=5.3-2.5*radial+1.9*rnoise(x*.65,z*.65)
    +3.8*Math.exp(-((x+6)**2+(z-3)**2)/58)
    +3.2*Math.exp(-((x-8)**2+(z+5)**2)/43);
  const t=top/1.52, f=Math.floor(t), terrace=1.52*(f+smooth(.32,.68,t-f));
  const surface=mix(top,terrace,.58)+.09*rnoise(x*1.8,z*1.6);
  let d=smoothMax(y-surface, (radial-1)*6.8+.08*rnoise(x,z),.9);
  d=smoothMax(d,-y-5.2+.07*rnoise(x,z),.85);
  // Cave runs across the near hillside, with a second offset, connected gallery.
  const cave=Math.sqrt(((x+3.0+.9*Math.sin(z*.22))/3.15)**2+((y-.75-.45*Math.sin(z*.30))/2.55)**2)-1;
  d=smoothMax(d,-cave*2.6,.8);
  const gallery=Math.sqrt(((z+1.1+.65*Math.sin(x*.31))/2.5)**2+((y+.1-.38*Math.cos(x*.25))/2.0)**2)-1;
  d=smoothMax(d,-gallery*2.0,.8);
  return d;
}
export class Terrain {
  constructor(){this.edits=[];this.chunks=new Map();this.cache=new Map();}
  sample(gx,gy,gz){
    const key=`${gx},${gy},${gz}`;if(this.cache.has(key))return this.cache.get(key);
    let d=terrainDensity(gx,gy,gz);
    // Local support, with hard exact zero at brush boundary: no infinite smooth-min tails.
    for(const e of this.edits){
      const dist=Math.hypot(gx-e.center[0],gy-e.center[1],gz-e.center[2]);
      if(dist<e.radius){const q=1-dist/e.radius;d+=e.strength*q*q*(3-2*q);}
    }
    if(Math.abs(d)<1e-5)d=d<0?-1e-5:1e-5;
    this.cache.set(key,d);return d;
  }
  value(x,y,z){const a=Math.floor(x),b=Math.floor(y),c=Math.floor(z),u=x-a,v=y-b,w=z-c;
    return mix(mix(mix(this.sample(a,b,c),this.sample(a+1,b,c),u),mix(this.sample(a,b+1,c),this.sample(a+1,b+1,c),u),v),
      mix(mix(this.sample(a,b,c+1),this.sample(a+1,b,c+1),u),mix(this.sample(a,b+1,c+1),this.sample(a+1,b+1,c+1),u),v),w);}
  normal(p){const [x,y,z]=p,h=.42;
    return new T.Vector3(this.value(x+h,y,z)-this.value(x-h,y,z),this.value(x,y+h,z)-this.value(x,y-h,z),this.value(x,y,z+h)-this.value(x,y,z-h)).normalize();}
  color(p,n){const [x,y,z]=p.map(v=>v*STEP);
    const grain=rnoise(x*2.1,z*1.7)+Math.sin(y*5.1+x*.5+Math.sin(z))*0.28;
    const soil=smooth(.21,.76,n.y), grass=soil*smooth(1,3.7,y)*smooth(-.5,.7,rnoise(x*.54,z*.54));
    const wet=smooth(2,-1,y); // reversed transition handled by smooth
    const a=new T.Color().setRGB(.22+grain*.035,.19+grain*.026,.158+grain*.022);
    a.lerp(new T.Color().setRGB(.37,.264,.173),soil*.66);
    a.lerp(new T.Color().setRGB(.16,.27,.115),grass*.86);
    a.lerp(new T.Color().setRGB(.075,.103,.091),wet*.28);
    return a;
  }
  build(start){
    const lo=start.map(v=>v-1), hi=start.map(v=>v+SIZE+1);
    const raw=surfaceNets([SIZE+2,SIZE+2,SIZE+2],this.sample.bind(this),[lo,hi]);
    const pos=[],norm=[],col=[],ind=[],global=[],map=new Map();
    function isOwned(p){return p.every(v=>v>=1&&v<=SIZE);}
    for(let k=0;k<raw.cells.length;k++){
      if(!isOwned(raw.owners[k]))continue;
      for(const v of raw.cells[k]){
        if(!map.has(v)){const p=raw.positions[v],n=this.normal(p),c=this.color(p,n);
          map.set(v,pos.length/3);global.push(p);pos.push(...p.map(a=>a*STEP));norm.push(...n.toArray());col.push(c.r,c.g,c.b);}
        ind.push(map.get(v));
      }
    }
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(norm,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.setIndex(ind);
    // indirect preserves exact mesh triangle index order; collision references render geometry itself.
    const bvh=ind.length?new MeshBVH(g,{indirect:true}):null;
    return {start:[...start],g,bvh,global};
  }
  init(){for(let z=MIN[2];z<MAX[2];z+=SIZE)for(let y=MIN[1];y<MAX[1];y+=SIZE)for(let x=MIN[0];x<MAX[0];x+=SIZE){const s=[x,y,z];this.chunks.set(s.join(','),this.build(s));}return this;}
  brush(center,radius,strength){
    if(!Array.isArray(center)||center.length!==3||!center.every(Number.isFinite)||!Number.isFinite(radius)||radius<=0||radius>12||!Number.isFinite(strength)||Math.abs(strength)>10||!strength||!center.every((v,i)=>v-radius>MIN[i]+2&&v+radius<MAX[i]-2))throw Error('invalid or out-of-bounds voxel brush');
    this.edits.push({center:[...center],radius,strength});this.invalidateBrush(center,radius);
    // Surface Nets can form a non-manifold dual edge at checkerboard lattice faces.
    // Reject that topology rather than quietly deploying a broken collider.
    if(this.hasAmbiguousFace(center,radius)){this.edits.pop();this.invalidateBrush(center,radius);throw Error('brush would create ambiguous surface topology');}
    return this.rebuildBrush(center,radius);
  }
  undo(){const e=this.edits.pop();return e?this.rebuildBrush(e.center,e.radius):[];}
  invalidateBrush(center,radius){
    for(let z=Math.floor(center[2]-radius);z<=Math.ceil(center[2]+radius);z++)for(let y=Math.floor(center[1]-radius);y<=Math.ceil(center[1]+radius);y++)for(let x=Math.floor(center[0]-radius);x<=Math.ceil(center[0]+radius);x++)this.cache.delete([x,y,z].join(','));
  }
  hasAmbiguousFace(center,radius){
    for(let z=Math.floor(center[2]-radius-1);z<=Math.ceil(center[2]+radius+1);z++)for(let y=Math.floor(center[1]-radius-1);y<=Math.ceil(center[1]+radius+1);y++)for(let x=Math.floor(center[0]-radius-1);x<=Math.ceil(center[0]+radius+1);x++){
      for(let a=0;a<3;a++){const p=[x,y,z],b=p.slice(),c=p.slice(),d=p.slice(),u=(a+1)%3,v=(a+2)%3;
        b[u]++;c[v]++;d[u]++;d[v]++;const f=[p,b,c,d].map(q=>this.sample(...q)<0);
        if(f[0]===f[3]&&f[1]===f[2]&&f[0]!==f[1])return true;
      }
    }return false;
  }
  rebuildBrush(center,radius){
    this.invalidateBrush(center,radius);
    const changed=[];
    // Mesh ownership uses one negative-cell halo; gradients use another lattice layer.
    for(const [key,c] of this.chunks){if(c.start.every((v,i)=>v-3<=center[i]+radius&&v+SIZE+3>=center[i]-radius)){const next=this.build(c.start);this.chunks.set(key,next);changed.push(key);}}
    return changed;
  }
  ray(ray){let best=null;for(const c of this.chunks.values()){if(!c.bvh)continue;const h=c.bvh.raycastFirst(ray,T.DoubleSide);if(h&&(!best||h.distance<best.distance))best={...h,chunk:c.start};}return best;}
}
