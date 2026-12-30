const fs=require('fs'),path=require('path'),url=require('url'),{chromium}=require('/opt/codex/cua_node/lib/node_modules/playwright'),crypto=require('crypto');
const contract=JSON.parse(fs.readFileSync('qa-contract.json')),guided=JSON.parse(fs.readFileSync('results/candidate-points.json')),out=path.join(__dirname,'results','frames');fs.mkdirSync(out,{recursive:true});
const sha=x=>crypto.createHash('sha256').update(x).digest('hex');
(async()=>{let b=await chromium.launch({executablePath:'/tmp/chromium',headless:true,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});let proof={contract,cold:[],errors:[],external:[],interaction:[],frames:{}};for(let [w,h] of contract.orientations){for(let mode of ['Source-Baseline','HQ','Compact']){
 let label=w===390?'portrait':'landscape',ctx=await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:1,hasTouch:true});await ctx.setOffline(true);let p=await ctx.newPage();p.on('pageerror',e=>proof.errors.push({mode,label,error:e.message}));p.on('console',m=>{if(m.type()==='error')proof.errors.push({mode,label,error:m.text()})});p.on('request',r=>{if(/^https?:/.test(r.url()))proof.external.push(r.url())});
 let started=Date.now();await p.goto(url.pathToFileURL(path.resolve('results/Wild-Spiral-'+mode+'.html')).href,{timeout:120000});await p.waitForFunction(()=>document.body.dataset.ready==='true'||document.body.dataset.error,{},{timeout:120000});let err=await p.evaluate(()=>document.body.dataset.error);if(err)throw Error(mode+' startup '+err);proof.cold.push({mode,label,w,h,ready:true,elapsedMs:Date.now()-started,networkOffline:true});console.log('ready',mode,label,flush());
 let lastView=[0,0,1],frames={};
 for(let shot of contract.frames){if(!lastView||JSON.stringify(lastView)!==JSON.stringify(shot.view)){await p.evaluate(a=>qa.view(...a),shot.view);lastView=shot.view;}let state=await p.evaluate(t=>{qa.setTime(t);return qa.state()},shot.time);
 let file=path.join(out,[mode,label,shot.name].join('-')+'.png'),img=await p.screenshot({path:file,timeout:120000});frames[shot.name]={sha:sha(img),state};proof.frames[mode+'-'+label]=frames;fs.writeFileSync('results/native-proof.json',JSON.stringify(proof,null,2));console.log('frame',mode,label,shot.name);}
 proof.frames[mode+'-'+label]=frames;
 if(mode==='Compact'){
  await p.evaluate(()=>{qa.view(0,0,1);qa.setTime(8.5)});let pre=await p.evaluate(()=>qa.state()),before=await p.screenshot({path:path.join(out,'inspect-'+label+'-before.png'),timeout:120000});
  let candidates=[...guided[label].map(x=>x.uv),[.36,.45],[.44,.4],[.57,.36],[.65,.45],[.62,.55],[.42,.58],[.33,.52],[.5,.55],[.5,.42],[.76,.5],[.25,.5],[.58,.48],[.43,.5],[.52,.62],[.62,.38],[.35,.61]],selected=null,tries=[];
  for(let c of candidates){let xy=[Math.round(c[0]*w),Math.round(c[1]*h)],uv=[xy[0]/w,xy[1]/h],hit=await p.evaluate(a=>qa.pick(...a),uv);tries.push({uv,xy,hit});if(hit&&['LEAF','BLOOM','STALK','PETAL'].includes(hit.type)){selected={uv,xy,hit};break}}
  if(!selected)throw Error('no real garden instance selected '+label);
  await p.touchscreen.tap(...selected.xy);let tapped=await p.evaluate(()=>qa.state());if(!tapped.selection)throw Error('real touchscreen tap did not enter inspection');
  await p.screenshot({path:path.join(out,'inspect-'+label+'-near.png'),timeout:120000});
  let client=await ctx.newCDPSession(p),f=(x,y,id)=>({x,y,id});
  await client.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[f(w/2,h/2,1)]});
  await client.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[f(w/2+55,h/2-32,1)]});
  await client.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});let orbit=await p.evaluate(()=>qa.state());
  await client.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[f(w/2-24,h/2,1),f(w/2+24,h/2,2)]});
  await client.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[f(w/2-45,h/2,1),f(w/2+45,h/2,2)]});
  await client.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});let zoom=await p.evaluate(()=>qa.state());
  await p.screenshot({path:path.join(out,'inspect-'+label+'-orbit-zoom.png'),timeout:120000});
  await p.touchscreen.tap(w/2,h/2);let returned=await p.evaluate(()=>qa.state()),back=await p.screenshot({path:path.join(out,'inspect-'+label+'-return.png'),timeout:120000});
  let negative=await p.evaluate(()=>({outside:qa.pick(-.1,1.2),background:qa.pick(.01,.01)}));await p.evaluate(()=>qa.play());await p.waitForTimeout(350);let playing=await p.evaluate(()=>qa.pause());
  proof.interaction.push({label,pre,selected,tries,tapped,orbit,zoom,returned,negative,playing,autoplayAdvanced:playing.elapsed!==returned.elapsed,beforeSHA:sha(before),returnSHA:sha(back),phaseFrozen:pre.elapsed===tapped.elapsed&&pre.elapsed===orbit.elapsed&&pre.elapsed===zoom.elapsed&&pre.elapsed===returned.elapsed,returnedView:JSON.stringify(pre.view)===JSON.stringify(returned.view),realTapMatches:JSON.stringify(tapped.selection)===JSON.stringify(selected.hit),orbitMoved:Math.abs(orbit.view.x-tapped.view.x)>.1&&Math.abs(orbit.view.y-tapped.view.y)>.1,pinchMoved:zoom.view.zoom>orbit.view.zoom*1.3});
  await client.detach();console.log('interaction',label,proof.interaction.at(-1).phaseFrozen);
 }
 await ctx.close();fs.writeFileSync('results/native-proof.json',JSON.stringify(proof,null,2));
}}
await b.close();if(proof.errors.length||proof.external.length)process.exit(2)
})().catch(e=>{console.error(e);process.exit(1)})
function flush(){return ''}
