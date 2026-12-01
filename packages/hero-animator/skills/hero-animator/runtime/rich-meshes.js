/* Actual textured volumetric ruins; no camera-facing architectural billboards. */
(function(root){'use strict';
 function create(pack,buffer){const cache=new Map();
  function make(kind){if(cache.has(kind))return cache.get(kind);const base=kind==='pillar'?'arch':kind,building=pack.buildings[base],groups={},dims=HeroRichWorld.dimensions[kind];
   const uv=(p,face)=>{const a=pack.assets[building.views[face]],b=a.bbox;let u,v;
    if(face==='front'){u=p[0]/dims[0]+.5;v=p[1]/dims[1];}else if(face==='rear'){u=.5-p[0]/dims[0];v=p[1]/dims[1];}else if(face==='right'){u=.5-p[2]/dims[2];v=p[1]/dims[1];}else if(face==='left'){u=p[2]/dims[2]+.5;v=p[1]/dims[1];}else{u=p[0]/dims[0]+.5;v=p[2]/dims[2]+.5;}
    if(kind==='pillar'&&['front','rear'].includes(face)){u*=.22;v=p[1]/7;}
    return [(b[0]+u*(b[2]-b[0]))/a.width,1-(b[1]+(1-v)*(b[3]-b[1]))/a.height];};
   function tri(a,b,c,face){const v=groups[face]||(groups[face]=[]),ab=b.map((n,i)=>n-a[i]),ac=c.map((n,i)=>n-a[i]);let n=[ab[1]*ac[2]-ab[2]*ac[1],ab[2]*ac[0]-ab[0]*ac[2],ab[0]*ac[1]-ab[1]*ac[0]],l=Math.hypot(...n)||1;n=n.map(x=>x/l);for(const p of[a,b,c])v.push(...p,...uv(p,face),...n);}
   const quad=(a,b,c,d,f)=>{tri(a,b,c,f);tri(a,c,d,f);};
   if(kind==='arch'||kind==='wall'||kind==='pillar'){
    let profile=building.frontProfile;if(kind==='pillar')profile=Array.from({length:9},(_,i)=>[i/8,.88+.1*Math.sin(i*2.7),0]);
    for(let i=0;i<profile.length-1;i++){
     const p=profile[i],q=profile[i+1],x0=(p[0]-.5)*dims[0],x1=(q[0]-.5)*dims[0],lo0=(kind==='arch'?p[2]:0)*dims[1],lo1=(kind==='arch'?q[2]:0)*dims[1],hi0=p[1]*dims[1],hi1=q[1]*dims[1],z=dims[2]/2;
     quad([x0,lo0,z],[x1,lo1,z],[x1,hi1,z],[x0,hi0,z],'front');quad([x1,lo1,-z],[x0,lo0,-z],[x0,hi0,-z],[x1,hi1,-z],'rear');
     const upperFace=Math.abs(hi1-hi0)>2*Math.abs(x1-x0)?(hi1>hi0?'left':'right'):'roof',lowerFace=Math.abs(lo1-lo0)>2*Math.abs(x1-x0)?(lo1>lo0?'right':'left'):'roof';
     quad([x0,hi0,z],[x1,hi1,z],[x1,hi1,-z],[x0,hi0,-z],upperFace);quad([x0,lo0,-z],[x1,lo1,-z],[x1,lo1,z],[x0,lo0,z],lowerFace);
     if(i===0)quad([x0,lo0,-z],[x0,lo0,z],[x0,hi0,z],[x0,hi0,-z],'left');if(i===profile.length-2)quad([x1,lo1,z],[x1,lo1,-z],[x1,hi1,-z],[x1,hi1,z],'right');
    }
   }else if(kind==='tower'){
    const n=20,r=3,inner=2.3;for(let i=0;i<n;i++){
     const a=i/n*Math.PI*2,b=(i+1)/n*Math.PI*2,mid=(a+b)/2,x0=Math.sin(a)*r,z0=Math.cos(a)*r,x1=Math.sin(b)*r,z1=Math.cos(b)*r;
     const front=Math.cos(mid)>.92,h0=9.2+.65*Math.sin(i*2.4),h1=9.2+.65*Math.sin((i+1)*2.4),base0=front?4.1:0,base1=front?4.1:0;
     const face=Math.cos(mid)>.707?'front':Math.cos(mid)<-.707?'rear':Math.sin(mid)>0?'right':'left';
     quad([x0,base0,z0],[x1,base1,z1],[x1,h1,z1],[x0,h0,z0],face);
     const ix0=x0/r*inner,iz0=z0/r*inner,ix1=x1/r*inner,iz1=z1/r*inner;
     quad([ix1,base1,iz1],[ix0,base0,iz0],[ix0,h0,iz0],[ix1,h1,iz1],face);
     quad([x0,h0,z0],[x1,h1,z1],[ix1,h1,iz1],[ix0,h0,iz0],'roof');
    }
   }
   const result=Object.entries(groups).map(([face,v])=>({face,texture:building.views[face],mesh:buffer(new Float32Array(v))}));cache.set(kind,result);return result;
  }
  const floor=buffer(new Float32Array([-.5,0,-.5,0,0,0,1,0,.5,0,-.5,1,0,0,1,0,.5,0,.5,1,1,0,1,0,-.5,0,-.5,0,0,0,1,0,.5,0,.5,1,1,0,1,0,-.5,0,.5,0,1,0,1,0]));
  return {make,floor};
 }
 root.HeroRichMeshes=Object.freeze({create});
})(globalThis);
