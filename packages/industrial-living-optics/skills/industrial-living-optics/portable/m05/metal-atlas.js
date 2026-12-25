// M05: periodic, deterministic three-family microtexture on existing accent geometry.
// Two shared atlas sources; color is sRGB, roughness G / metalness B are linear.
const M05_PROFILES=[
 {name:'copper',seed:25051,metal:[185,110,66],oxide:[48,115,103],dark:[80,48,35],rough:[.25,.88],metalness:[.94,.13],threshold:.51},
 {name:'brass',seed:25079,metal:[192,163,84],oxide:[92,88,46],dark:[74,57,31],rough:[.22,.82],metalness:[.95,.24],threshold:.54},
 {name:'aluminium',seed:25111,metal:[173,187,195],oxide:[121,137,149],dark:[78,87,92],rough:[.23,.78],metalness:[.93,.31],threshold:.50}
];
const m05Clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const m05Lerp=(a,b,t)=>a+(b-a)*t;
function m05Hash(x,y,seed){let h=Math.imul(x+1,374761393)^Math.imul(y+1,668265263)^Math.imul(seed,1274126177);h=Math.imul(h^(h>>>13),1274126177);return ((h^(h>>>16))>>>0)/4294967295;}
function m05Noise(u,v,nx,ny,seed){u=(u-Math.floor(u))*nx;v=(v-Math.floor(v))*ny;let x=Math.floor(u),y=Math.floor(v),a=u-x,b=v-y; a=a*a*(3-2*a);b=b*b*(3-2*b);return m05Lerp(m05Lerp(m05Hash(x%nx,y%ny,seed),m05Hash((x+1)%nx,y%ny,seed),a),m05Lerp(m05Hash(x%nx,(y+1)%ny,seed),m05Hash((x+1)%nx,(y+1)%ny,seed),a),b);}
function m05Sample(k,u,v){if(!Number.isInteger(k)||!M05_PROFILES[k]||![u,v].every(Number.isFinite))throw Error('invalid metal sample');const p=M05_PROFILES[k],n=(x,y,s)=>m05Noise(u,v,x,y,p.seed+s),cloud=.63*n(5,7,0)+.37*n(13,17,21),fine=n(31,37,47),streak=n(27,5,73);let oxide=m05Clamp((cloud-p.threshold)*4.4+.15*(fine-.5)),polish=m05Clamp((streak-.66)*4.5)*(1-oxide),soot=m05Clamp((n(9,13,89)-.70)*2.9)*(1-polish)*(.55+.45*oxide),pit=m05Clamp((fine-.77)*4.0)*oxide;
 let color=p.metal.map((x,j)=>m05Clamp(m05Lerp(x,p.oxide[j],oxide)*(1+.12*(fine-.5))+polish*[28,31,35][j]-soot*(x-p.dark[j])*.72-pit*20,0,255));
 let rough=m05Clamp(m05Lerp(...p.rough,oxide)-polish*.09+soot*.11+pit*.08,.13,.95),metal=m05Clamp(m05Lerp(...p.metalness,oxide)+polish*.045-soot*.15,.08,.99);
 return{color,rough,metal,oxide,polish};}
const M05_EDGE=64,M05_SIZE=128,M05_PAD=2,M05_INNER=60;
function m05Atlas(){let color=new Uint8Array(M05_SIZE*M05_SIZE*4),orm=new Uint8Array(color.length),stats=[];for(let k=0;k<3;k++){let st={name:M05_PROFILES[k].name,oxidized:0,polished:0,pixels:0,roughMin:1,roughMax:0,metalMin:1,metalMax:0};for(let y=0;y<M05_EDGE;y++)for(let x=0;x<M05_EDGE;x++){const u=m05Clamp((x-M05_PAD)/(M05_INNER-1)),v=m05Clamp((y-M05_PAD)/(M05_INNER-1)),q=m05Sample(k,u,v),i=(((k>>1)*M05_EDGE+y)*M05_SIZE+(k%2)*M05_EDGE+x)*4;color.set([...q.color.map(Math.round),255],i);orm.set([255,Math.round(q.rough*255),Math.round(q.metal*255),255],i);if(x>=M05_PAD&&x<M05_EDGE-M05_PAD&&y>=M05_PAD&&y<M05_EDGE-M05_PAD){st.pixels++;st.oxidized+=q.oxide>.55;st.polished+=q.polish>.35;st.roughMin=Math.min(st.roughMin,q.rough);st.roughMax=Math.max(st.roughMax,q.rough);st.metalMin=Math.min(st.metalMin,q.metal);st.metalMax=Math.max(st.metalMax,q.metal);}}stats.push(st);}return{color,orm,stats};}
function m05UV(k){if(!Number.isInteger(k)||k<0||k>2)throw Error('invalid material tile');return{offset:[((k%2)*64+2.5)/128,((k>>1)*64+2.5)/128],repeat:[59/128,59/128]};}
