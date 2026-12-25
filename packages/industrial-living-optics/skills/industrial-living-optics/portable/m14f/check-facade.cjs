const assert=require('assert'),crypto=require('crypto'),{m14fAtlas,m14fUV,m14fUVInverse,m14fNoise}=require('./facade-atlas.js'),fixture=require('./tf-fixture.json');
const tf={params:(kind,seed)=>{let q=fixture.houses.find(a=>a.kind===kind&&a.seed===seed);assert(q);return q.params},paintIndex:(x,y,s)=>{s=(s|0)%12;return ((((x+5*y+s)%12+12)%12)*11+s*7)%12}};
let checks=0,unique=new Set(),maxInverse=0,maxSeam=0;
const ok=v=>{assert(v);checks++;},cl=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),sm=(a,b,x)=>{let t=cl((x-a)/(b-a));return t*t*(3-2*t)},fract=x=>x-Math.floor(x);
let tex=m14fAtlas(tf);assert.deepStrictEqual(tex,m14fAtlas(tf));checks++;
ok(tex.width===512&&tex.height===384&&tex.tile[0]===128&&tex.tile[1]===192);ok(7*192*192*4-tex.data.length===245760);
for(let k=0;k<8;k++){let q=tex.houses[k],px=(k%4)*tex.tile[0],py=Math.floor(k/4)*tex.tile[1],rows=[];ok(q.max-q.min>25);
 for(let y=0;y<tex.tile[1];y++)for(let x=0;x<tex.tile[0];x++){let i=((py+y)*tex.width+px+x)*4;if(x===2&&y===2)rows.push(...tex.data.slice(i,i+4));if(x<2||x>tex.tile[0]-3||y<2||y>tex.tile[1]-3){let xx=cl(x,2,tex.tile[0]-3),yy=cl(y,2,tex.tile[1]-3),j=((py+yy)*tex.width+px+xx)*4;ok(tex.data.slice(i,i+4).every((v,n)=>v===tex.data[j+n]));}}
 for(let y=0;y<=32;y++)for(let x=0;x<=32;x++){let u=x/32,v=y/32,p=m14fUV(k,u,v),r=m14fUVInverse(...p);ok(r.k===k);maxInverse=Math.max(maxInverse,Math.abs(r.u-u),Math.abs(r.v-v));ok(Math.abs(r.u-u)<1e-10&&Math.abs(r.v-v)<1e-10);if(x>0&&y>0){let a=m14fUV(k,(x-1)/32,v),b=m14fUV(k,u,(y-1)/32);ok(Math.abs((p[0]-a[0])*(p[1]-b[1]))>1e-8);}}
 if(k<7){ok(q.kind===fixture.houses[k].kind);unique.add(JSON.stringify(q.mean));ok(q.wetSum<q.highSum*1.12);}
}
ok(unique.size===7);
// Independent analytic CPU metric-course arithmetic, no claim GPU equivalence; actual GLSL native frames are separately required.
function hash(x,y){let a=[fract(x*.1031),fract(y*.1031),fract(x*.1031)],dot=a[0]*(a[1]+33.33)+a[1]*(a[2]+33.33)+a[2]*(a[0]+33.33);a=a.map(v=>v+dot);return fract((a[0]+a[1])*a[2]);}
function nse(x,y){let ix=Math.floor(x),iy=Math.floor(y),u=fract(x),v=fract(y);u=u*u*(3-2*u);v=v*v*(3-2*v);return(hash(ix,iy)*(1-u)+hash(ix+1,iy)*u)*(1-v)+(hash(ix,iy+1)*(1-u)+hash(ix+1,iy+1)*u)*v;}
function brick(x,y,k,foot){let sx=k*73.17,sy=k*41.5+29.1,bh=.137+.018*hash(sx,sy),bw=.33+.07*hash(sx+9,sy+9),qx=x+(nse(x*5+sx,y*5+sy)-.5)*.030+(nse(x*18+sx,y*18+sy)-.5)*.006,qy=y+(nse(x*4+sx+12,y*4+sy+12)-.5)*.018+(nse(x*17+sx+27,y*17+sy+27)-.5)*.005,row=Math.floor(qy/bh),ry=fract(qy/bh),r=hash(row,sx),wd=bw*(.86+.28*r),u=qx/wd+((row%2+2)%2)*.5+.30*r,rx=fract(u),edge=Math.min(Math.min(rx,1-rx)*wd,Math.min(ry,1-ry)*bh),aa=Math.max(.0013,foot*.58),m=.008+.003*hash(row,sy),mask=sm(m-aa,m+aa,edge),fade=1-sm(.045,.15,foot);return{mask:.91*(1-fade)+mask*fade,row,wd,id:Math.floor(u),bh};}
let metricSamples=0,farExact=0,nearMortar=0,nearSolid=0,rowWidths=new Set(),rowIds=new Set(),maxDerivative=0;
for(let k of [2,6])for(let i=0;i<180;i++)for(let j=0;j<120;j++){let x=-23.1+i*.041,y=.03+j*.033,a=brick(x,y,k,.002),b=brick(x,y,k,.2);metricSamples+=2;ok(a.mask>=0&&a.mask<=1&&Number.isFinite(a.wd));ok(Math.abs(b.mask-.91)<1e-12);farExact++;if(a.mask<.1)nearMortar++;if(a.mask>.98)nearSolid++;rowWidths.add(a.wd.toFixed(5));rowIds.add(a.row);let c=brick(x+1e-7,y,k,.002);maxDerivative=Math.max(maxDerivative,Math.abs(c.mask-a.mask));}
ok(rowWidths.size>20&&rowIds.size>20&&nearMortar>100&&nearSolid>1000&&maxDerivative<.01);
// Exact common coordinates on neighboring tiles produce identical continuous weather noise.
for(let i=0;i<1000;i++){let x=i*.017,y=i*.003,n=m14fNoise(x,y,971);let b=m14fNoise(x+1e-7,y,971);maxSeam=Math.max(maxSeam,Math.abs(n-b));ok(Number.isFinite(n)&&n>=0&&n<=1);}
ok(maxSeam<1e-6);
for(let f of [()=>m14fUV(-1,0,0),()=>m14fUV(0,NaN,0),()=>m14fUV(0,1.4,0),()=>m14fAtlas(null),()=>m14fUV(8,0,0)]){assert.throws(f);checks++}
console.log(JSON.stringify({checks,negative:5,sourceVersion:fixture.version,embeddedParameterSHA:fixture.sourceSHA,atlas:[tex.width,tex.height],tile:tex.tile,rawBytes:tex.data.length,previousBytes:7*192*192*4,bytesSaved:7*192*192*4-tex.data.length,hash:crypto.createHash('sha256').update(tex.data).digest('hex'),uniqueHousePalettes:unique.size,maxInverse,maxSeam,metricSamples,farExact,nearMortar,nearSolid,rowWidths:rowWidths.size,rowIds:rowIds.size,maxDerivative}));
