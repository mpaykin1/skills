// Бот жизни: насколько игра шевелится, повторяется и сколько это стоит.
//   node life_bot.mjs игра.html --out было
//   node life_bot.mjs новая.html --out стало --baseline было/report.json
// --start "#кнопка"  что нажать в меню · --scenario play.mjs  свой вход (export default {start(page),play(page)}) · --size 390x780
// --wait 8  подождать секунд, пока кончится заставка
// --eval "life.enabled=false"  выполнить перед замером (например, выключить жизнь в той же сборке)
import fs from 'node:fs';import path from 'node:path';import http from 'node:http';import {createRequire} from 'node:module';import {pathToFileURL} from 'node:url';import {execSync} from 'node:child_process';
const av=process.argv.slice(2),opt=(k,d)=>{const i=av.indexOf('--'+k);return i<0?d:av[i+1];},file=av.find((a,i)=>!a.startsWith('--')&&!av[i-1]?.startsWith('--'));
if(!file){console.log('Использование: node life_bot.mjs игра.html --out папка [--baseline было/report.json]');process.exit(2);}
const ARGS=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required'];
let br,why='';for(const base of [process.cwd(),(()=>{try{return execSync('npm root -g').toString().trim();}catch{return '.';}})()]){try{br=await createRequire(path.resolve(base,'x.js'))('playwright').chromium.launch({args:ARGS});break;}catch(e){why=e.message.split('\n')[0];}}
if(!br){console.log('Нет playwright с браузером ('+why+'): npm i -g playwright && npx playwright install chromium');process.exit(2);}
const out=opt('out','life-out'),[W,H]=opt('size','390x780').split('x').map(Number);fs.mkdirSync(out,{recursive:true});
const root=path.dirname(path.resolve(file)),MIME={'.html':'text/html; charset=utf-8','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.wasm':'application/wasm','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.mp3':'audio/mpeg','.ogg':'audio/ogg','.woff2':'font/woff2'};
const srv=http.createServer((q,s)=>{const f=path.join(root,decodeURIComponent(new URL(q.url,'http://x').pathname));if(!f.startsWith(root+path.sep)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){s.writeHead(404);return s.end();}s.writeHead(200,{'content-type':MIME[path.extname(f).toLowerCase()]??'application/octet-stream'});fs.createReadStream(f).pipe(s);});await new Promise(r=>srv.listen(0,'127.0.0.1',r));
const ctx=await br.newContext({viewport:{width:W,height:H},hasTouch:true,deviceScaleFactor:1}),page=await ctx.newPage(),errors=[];
page.on('pageerror',e=>errors.push(String(e.stack??e).slice(0,400)));page.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource/.test(m.text()))errors.push(m.text().slice(0,400));});
await page.addInitScript(()=>{const S=window.__lb={d:0,t:0,b:0,f:[],n:0};const tri=(m,c)=>m===4?c/3:m===5||m===6?Math.max(0,c-2):0;for(const C of [window.WebGLRenderingContext,window.WebGL2RenderingContext]){if(!C)continue;const P=C.prototype,w=(n,f)=>{const o=P[n];if(!o)return;P[n]=function(...a){f(a);return o.apply(this,a);};};
 w('drawArrays',a=>{S.d++;S.t+=tri(a[0],a[2]);});w('drawElements',a=>{S.d++;S.t+=tri(a[0],a[1]);});w('drawArraysInstanced',a=>{S.d++;S.t+=tri(a[0],a[2])*a[3];});w('drawElementsInstanced',a=>{S.d++;S.t+=tri(a[0],a[1])*a[4];});w('bufferData',a=>{S.b+=a[1]?.byteLength??0;});w('bufferSubData',a=>{S.b+=a[4]?a[4]*(a[2].BYTES_PER_ELEMENT??1):a[2]?.byteLength??0;});}
 const raf=window.requestAnimationFrame.bind(window);window.requestAnimationFrame=f=>raf(t=>{const d=S.d,q=S.t,b=S.b,n=performance.now();f(t);S.f.push([S.d-d,S.t-q,S.b-b,performance.now()-n]);if(S.f.length>400)S.f.shift();});});
await page.goto(`http://127.0.0.1:${srv.address().port}/${encodeURIComponent(path.basename(file))}`,{waitUntil:'load',timeout:90000});await page.waitForTimeout(3000);
const sc=opt('scenario')?(await import(pathToFileURL(path.resolve(opt('scenario'))).href)).default:null;
if(sc?.start)await sc.start(page);else if(opt('start')){await page.click(opt('start'),{timeout:15000});await page.waitForTimeout(3500);}
else{const b=await page.evaluateHandle(()=>[...document.querySelectorAll('button,[role=button],a')].find(e=>/^(играть|начать|старт|play|start|new game|новая игра|▶)/i.test((e.innerText||e.getAttribute('aria-label')||'').trim())&&e.offsetParent)??null);if(b.asElement()){await b.asElement().click().catch(()=>{});await page.waitForTimeout(3500);}}
await page.waitForTimeout(+opt('wait',0)*1000);if(opt('eval')){await page.evaluate(opt('eval'));await page.waitForTimeout(1500);}
await page.evaluate(()=>{__lb.f.length=0;});
/* Кадры: вплотную, через секунду и позже — так видно быструю и медленную жизнь. Игрок в это время не трогает игру. */
const shots=[],T0=Date.now();for(const at of [0,150,300,450,1200,2400,4200,7000,10000]){const w=at-(Date.now()-T0);if(w>0)await page.waitForTimeout(w);shots.push({t:(Date.now()-T0)/1000,b:(await page.screenshot({type:'png'})).toString('base64')});}
fs.writeFileSync(path.join(out,'kadr-1.png'),Buffer.from(shots[0].b,'base64'));fs.writeFileSync(path.join(out,'kadr-2.png'),Buffer.from(shots.at(-1).b,'base64'));
const frames=await page.evaluate(()=>__lb.f);
if(sc?.play){await sc.play(page);await page.waitForTimeout(500);fs.writeFileSync(path.join(out,'kadr-igra.png'),await page.screenshot());}
const lab=await ctx.newPage();await lab.goto('about:blank');
const M=await lab.evaluate(async shots=>{const G=[];let w,h;for(const s of shots){const i=new Image();i.src='data:image/png;base64,'+s.b;await i.decode();w=i.width;h=i.height;const c=new OffscreenCanvas(w,h),g=c.getContext('2d');g.drawImage(i,0,0);const d=g.getImageData(0,0,w,h).data,a=new Float32Array(w*h);for(let k=0;k<a.length;k++)a[k]=d[k*4]*.3+d[k*4+1]*.59+d[k*4+2]*.11;G.push(a);}
 const S=20,tx=Math.floor(w/S),ty=Math.floor(h/S),N=tx*ty,diff=(a,b)=>{const o=new Float32Array(N);for(let y=0;y<ty*S;y++)for(let x=0;x<tx*S;x++)if(Math.abs(a[y*w+x]-b[y*w+x])>9)o[(y/S|0)*tx+(x/S|0)]++;return o.map(v=>v/(S*S));};
 const near=[diff(G[0],G[1]),diff(G[1],G[2]),diff(G[2],G[3])],mid=[diff(G[3],G[4]),diff(G[4],G[5])],far=[diff(G[0],G[6]),diff(G[4],G[8]),diff(G[6],G[8])];let fast=0,any=0,slow=0,strobe=0;for(let i=0;i<N;i++){const f=near.some(d=>d[i]>.02),m=mid.some(d=>d[i]>.02),l=far.some(d=>d[i]>.02);if(f)fast++;if(f||m||l)any++;if(!f&&(m||l))slow++;if(near.every(d=>d[i]>.6))strobe++;}
 /* близнецы: куски с деталями, у которых где-то на экране есть почти точная копия */
 const a=G.at(-1),P=[],Q=16;for(let y=0;y+Q<=h;y+=10)for(let x=0;x+Q<=w;x+=10){const v=new Float32Array(64);let m=0;for(let j=0;j<8;j++)for(let i=0;i<8;i++){const k=(y+j*2)*w+x+i*2;m+=v[j*8+i]=(a[k]+a[k+1]+a[k+w]+a[k+w+1])/4;}m/=64;let s=0;for(let i=0;i<64;i++){v[i]-=m;s+=v[i]*v[i];}s=Math.sqrt(s);if(s<40)continue;for(let i=0;i<64;i++)v[i]/=s;P.push({x,y,v});}
 let twin=0;for(const p of P){let best=0;for(const q of P){if(Math.abs(p.x-q.x)<24&&Math.abs(p.y-q.y)<24)continue;let s=0;for(let i=0;i<64;i++)s+=p.v[i]*q.v[i];if(s>best){best=s;if(best>.975)break;}}if(best>.975)twin++;}
 /* ровные края: длинные отрезки, будто по линейке */
 const E=[],W2=w>>1,H2=h>>1,b=new Float32Array(W2*H2);for(let y=0;y<H2;y++)for(let x=0;x<W2;x++){const k=y*2*w+x*2;b[y*W2+x]=(a[k]+a[k+1]+a[k+w]+a[k+w+1])/4;}for(let y=1;y<H2-1;y++)for(let x=1;x<W2-1;x++){const k=y*W2+x,gx=b[k+1]-b[k-1],gy=b[k+W2]-b[k-W2],m=Math.hypot(gx,gy);if(m>14)E.push([x,y,Math.atan2(gy,gx)]);}
 const A=45,R=Math.ceil(Math.hypot(W2,H2)),acc=Array.from({length:A*(2*R)},()=>null);for(const [x,y,g] of E){const c=Math.round(((g+Math.PI)%Math.PI)/Math.PI*A)%A;const th=c/A*Math.PI,r=Math.round((x*Math.cos(th)+y*Math.sin(th))/3)+R;(acc[c*2*R+r]??=[]).push(-x*Math.sin(th)+y*Math.cos(th));}
 let straight=0;const min=Math.min(W2,H2)*.09;for(const l of acc){if(!l||l.length<min)continue;l.sort((p,q)=>p-q);let s=l[0],n=1;for(let i=1;i<=l.length;i++){if(i<l.length&&l[i]-l[i-1]<=2.5){n++;continue;}if(l[i-1]-s>=min)straight+=n;s=l[i];n=1;}}
 return {alive:any/N,fast:fast/N,slow:slow/N,strobe:strobe/N,twins:P.length?twin/P.length:0,detail:P.length,straight:E.length?Math.min(1,straight/E.length):0};},shots);
await br.close();srv.close();
const q=(i,p)=>{const v=frames.map(f=>f[i]).sort((a,b)=>a-b);return v.length?v[Math.min(v.length-1,Math.floor(v.length*p))]:0;};
const R={file:path.basename(file),alive:M.alive,fast:M.fast,slow:M.slow,strobe:M.strobe,twins:M.twins,detail:M.detail,straight:M.straight,draws:q(0,.5),triangles:Math.round(q(1,.5)),uploadKB:q(2,.9)/1024,jsMs:q(3,.5),frames:frames.length,sizeKB:fs.statSync(file).size/1024,errors:[...new Set(errors)]};
const B=opt('baseline')?JSON.parse(fs.readFileSync(opt('baseline'),'utf8')):null,pc=v=>(v*100).toFixed(0)+'%',row=(n,k,f)=>console.log(n.padEnd(30),(B?f(B[k]).padStart(9)+' → ':'')+f(R[k]).padStart(9));
row('Живое сразу (быстрое)','fast',pc);row('Меняется за 10 секунд','alive',pc);row('  из них только медленно','slow',pc);row('Близнецы (повторы)','twins',pc);row('Ровные края','straight',pc);row('Кусков с деталями','detail',v=>String(v));row('Мерцание','strobe',pc);row('Отрисовок за кадр','draws',v=>String(v));row('Треугольников за кадр','triangles',v=>String(v));row('В видеокарту за кадр, КБ','uploadKB',v=>v.toFixed(1));row('Код игры за кадр, мс','jsMs',v=>v.toFixed(1));row('Размер файла, КБ','sizeKB',v=>v.toFixed(0));
const bad=[];if(R.errors.length)bad.push('ошибки: '+R.errors.slice(0,3).join(' | '));if(!R.frames)bad.push('игра не рисует кадры');if(R.strobe>(B?.strobe??0)+.02)bad.push('появилось мерцание');if(R.draws>150&&R.draws>(B?.draws??0)+2)bad.push('больше 150 отрисовок');if(R.triangles>150000&&R.triangles>(B?.triangles??0)*1.02)bad.push('больше 150 000 треугольников');if(R.uploadKB>64&&R.uploadKB>(B?.uploadKB??0)*1.05)bad.push('больше 64 КБ за кадр');
if(B){if(R.fast<=B.fast+.02&&R.alive<=B.alive+.02&&B.fast<.6)bad.push('живее не стало');if(R.twins>B.twins+.03)bad.push('повторов стало больше');}
fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(R,null,1));console.log(bad.length?'ИТОГ: FAIL — '+bad.join('; '):'ИТОГ: PASS',`(кадры: ${out}/kadr-1.png — открыть и посмотреть глазами)`);process.exit(bad.length?1:0);
