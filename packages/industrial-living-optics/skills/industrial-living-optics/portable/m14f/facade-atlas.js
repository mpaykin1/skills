/* M14f: shared low-frequency facade palette atlas; high-frequency metric relief is analytic GLSL. */
const M14F_TW=128,M14F_TH=192,M14F_W=512,M14F_H=384,M14F_PAD=2;
const m14fClamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
function m14fHash(x,y,s){let n=Math.imul(x|0,374761393)+Math.imul(y|0,668265263)+Math.imul(s|0,1442695041)|0;n=Math.imul(n^(n>>>13),1274126177);return((n^(n>>>16))>>>0)/4294967296;}
function m14fNoise(x,y,s){let X=Math.floor(x),Y=Math.floor(y),u=x-X,v=y-Y;u=u*u*(3-2*u);v=v*v*(3-2*v);let a=m14fHash(X,Y,s),b=m14fHash(X+1,Y,s),c=m14fHash(X,Y+1,s),d=m14fHash(X+1,Y+1,s);return(a+(b-a)*u)*(1-v)+(c+(d-c)*u)*v;}
function m14fPalette(tf,k){
 if(!tf||typeof tf.params!=='function'||typeof tf.paintIndex!=='function'||!Number.isInteger(k)||k<0||k>7)throw Error('invalid facade recipe');
 let n=k===7?0:k,kind=['brick','plaster','wood','stone'][tf.paintIndex(n,0,5)%4],seed=971+n*137,par=tf.params(kind,seed),C0=par.C0.map(v=>m14fClamp(v)),C1=par.C1.map(v=>m14fClamp(v)),C2=par.C2.map(v=>m14fClamp(v));
 if(![...C0,...C1,...C2].every(Number.isFinite))throw Error('invalid Texture Forge palette');
 return{k,kind,seed,paint:tf.paintIndex(n,0,17),C0,C1,C2};
}
function m14fAtlas(tf){
 let data=new Uint8ClampedArray(M14F_W*M14F_H*4),houses=[];
 for(let k=0;k<8;k++){let recipe=m14fPalette(tf,k),{kind,seed,C0,C1,C2}=recipe,dx=(k%4)*M14F_TW,dy=Math.floor(k/4)*M14F_TH,min=255,max=0,sum=[0,0,0],wetSum=0,highSum=0;
  for(let y=0;y<M14F_TH;y++)for(let x=0;x<M14F_TW;x++){
   let u=m14fClamp((x-M14F_PAD)/(M14F_TW-2*M14F_PAD-1)),v=m14fClamp((y-M14F_PAD)/(M14F_TH-2*M14F_PAD-1)),n0=m14fNoise(u*4.2,v*3.1,seed),n1=m14fNoise(u*13+n0*.8,v*11,seed+17),n2=m14fNoise(u*41,v*35,seed+29);
   let runoff=m14fNoise(u*19,v*1.7,seed+61),patch=m14fNoise(u*6.1,v*4.3,seed+9),wet=(v**3)*(.055+.17*runoff),streak=m14fClamp((runoff-.62)*2.4)*(.15+.38*v),erosion=m14fClamp((patch*.68+n1*.32-.57)*1.8),blend=m14fClamp(.43+.27*n0+.16*(n1-.5)),shade=1-wet-.10*streak+.12*(n2-.5)+.065*(n0-.5);
   let col=C0.map((c,i)=>{let b=c*(1-blend)+C1[i]*blend;if(kind==='plaster')b=b*(1-erosion*.38)+C2[i]*erosion*.38;else b=b*(1-erosion*.19)+C1[i]*erosion*.19;return Math.round(m14fClamp(b*shade,.045,.89)*255);});
   let idx=((dy+y)*M14F_W+dx+x)*4;data.set([...col,255],idx);min=Math.min(min,...col);max=Math.max(max,...col);for(let i=0;i<3;i++)sum[i]+=col[i];if(v>.8)wetSum+=(col[0]+col[1]+col[2])/3;if(v<.2)highSum+=(col[0]+col[1]+col[2])/3;
  }
  houses.push({...recipe,min,max,mean:sum.map(v=>v/(M14F_TW*M14F_TH)),wetSum,highSum});
 }
 return{data,width:M14F_W,height:M14F_H,tile:[M14F_TW,M14F_TH],houses};
}
function m14fUV(k,u,v){
 if(!Number.isInteger(k)||k<0||k>7||![u,v].every(Number.isFinite)||u<-1e-5||u>1.00001||v<-1e-5||v>1.00001)throw Error('invalid source metric facade UV');
 let x=(k%4)*M14F_TW+M14F_PAD+m14fClamp(u)*(M14F_TW-2*M14F_PAD-1),y=Math.floor(k/4)*M14F_TH+M14F_PAD+(1-m14fClamp(v))*(M14F_TH-2*M14F_PAD-1);
 return[x/M14F_W,1-y/M14F_H];
}
function m14fUVInverse(u,v){let x=u*M14F_W,y=(1-v)*M14F_H,col=Math.floor(x/M14F_TW),row=Math.floor(y/M14F_TH);return{k:col+row*4,u:(x-col*M14F_TW-M14F_PAD)/(M14F_TW-2*M14F_PAD-1),v:1-(y-row*M14F_TH-M14F_PAD)/(M14F_TH-2*M14F_PAD-1)};}
if(typeof module!=='undefined'&&module.exports)module.exports={m14fAtlas,m14fUV,m14fUVInverse,m14fNoise};
