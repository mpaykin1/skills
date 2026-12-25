/* M14d: actual dimensioned aperture shell, no facade-plane wallpaper substitute. */
const m14dE=1e-7,m14dFinite=a=>a.every(Number.isFinite);
function m14dPartition(span,height,holes){
 if(!m14dFinite([span,height])||span<=0||height<=0||!Array.isArray(holes))throw Error('residence bounds');
 for(let i=0;i<holes.length;i++){let a=holes[i];if(!m14dFinite([a.u0,a.u1,a.y0,a.y1])||a.u0<-span/2+m14dE||a.u1>span/2-m14dE||a.u1-a.u0<.05||a.y0<0||a.y1>height-m14dE||a.y1-a.y0<.05)throw Error('opening outside wall');for(let b of holes.slice(0,i))if(Math.min(a.u1,b.u1)-Math.max(a.u0,b.u0)>m14dE&&Math.min(a.y1,b.y1)-Math.max(a.y0,b.y0)>m14dE)throw Error('opening overlap')}
 let ys=[...new Set([0,height,...holes.flatMap(a=>[a.y0,a.y1])])].sort((a,b)=>a-b),tiles=[];
 for(let i=1;i<ys.length;i++){let y0=ys[i-1],y1=ys[i],v=(y0+y1)/2,active=holes.filter(a=>v>a.y0&&v<a.y1).sort((a,b)=>a.u0-b.u0),u=-span/2;for(let a of active){if(a.u0-u>m14dE)tiles.push({u0:u,u1:a.u0,y0,y1});u=a.u1}if(span/2-u>m14dE)tiles.push({u0:u,u1:span/2,y0,y1})}
 let area=a=>(a.u1-a.u0)*(a.y1-a.y0),solid=tiles.reduce((s,a)=>s+area(a),0),removed=holes.reduce((s,a)=>s+area(a),0);if(Math.abs(solid+removed-span*height)>1e-8)throw Error('aperture area conservation');return {span,height,holes,tiles,solid,removed};
}
function m14dHouse(w,d,h,k){
 if(!m14dFinite([w,d,h,k])||w<4.9||w>6.1||d<4||h<3||!Number.isInteger(k)||k<0||k>6)throw Error('house dimensions');let t=.24,faces=[];
 for(let sign of [-1,1]){let holes=[],windows=[];for(let row=0;row<2;row++)for(let j=0;j<3;j++){if(sign===1&&row===0&&j===1)continue;let x=(j-1)*w*.29+.055*Math.sin(k+j*7+row),y=row?h-.8:1.23,ww=.82+.10*Math.sin(j*3+k),hh=1.13+.09*Math.cos(k*2+j);
 windows.push({u:x,y,w:ww,h:hh,row,j,key:k});holes.push({u0:x-(ww-.04)/2,u1:x+(ww-.04)/2,y0:y-(hh-.04)/2,y1:y+(hh-.04)/2,kind:'window'})}
 if(sign===1)holes.push({u0:.3-.82/2,u1:.3+.82/2,y0:0,y1:1.80,kind:'door'});
 faces.push({...m14dPartition(w,h,holes),axis:'z',sign,extent:d/2,windows})}
 for(let sign of [-1,1]){let holes=[],windows=[];for(let row=0;row<2;row++){let z=.25*Math.sin(k+row),y=row?h-.93:1.3,ww=.83,hh=1.1;windows.push({u:z,y,w:ww,h:hh,row,j:0,key:k+sign+8});holes.push({u0:z-(ww-.04)/2,u1:z+(ww-.04)/2,y0:y-(hh-.04)/2,y1:y+(hh-.04)/2,kind:'window'})}faces.push({...m14dPartition(d-2*t,h,holes),axis:'x',sign,extent:w/2,windows})}
 return{w,d,h,k,t,faces,windowCount:faces.reduce((n,a)=>n+a.windows.length,0),doorCount:1};
}
function m14dGrille(w,h,k,row,col,style,state){
 if(!m14dFinite([w,h,k,row,col,style,state])||w<.5||h<.75||!Number.isInteger(row)||row<0||row>1)throw Error('grille dimensions');if(row!==0||state===0&&style===2||((k*5+col*7+style)%4===0))return [];
 let mode=((k+style+col)%3+3)%3,segments=[],x=w*.5-.019,y=h*.5-.019,z=.071,r=.013;
 function add(a,b,radius=r){if(!m14dFinite([...a,...b,radius])||radius<=0||Math.hypot(...a.map((v,i)=>v-b[i]))<.045)throw Error('invalid grille line');segments.push({a,b,r:radius})}
 for(let f of [-.58,0,.58]){let xx=f*x;add([xx,-y,z],[xx,y,z]);}
 for(let f of [-.52,.52])add([-x,f*y,z],[x,f*y,z],.015);
 if(mode===1){for(let v of [-.6,.6]){let xx=v*x;add([xx,-y*.21,z],[xx+.12*x,0,z],.011);add([xx+.12*x,0,z],[xx,y*.21,z],.011);}}
 if(mode===2){add([-x,-y*.52,z],[0,y*.52,z],.011);add([0,y*.52,z],[x,-y*.52,z],.011);}
 return segments;
}
if(typeof module!=='undefined'&&module.exports)module.exports={m14dPartition,m14dHouse,m14dGrille};
