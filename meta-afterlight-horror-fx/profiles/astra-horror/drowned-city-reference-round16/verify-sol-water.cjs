const {chromium} = require('playwright');
const {createHash} = require('node:crypto');
const {readFileSync, writeFileSync, mkdirSync} = require('node:fs');
const {resolve} = require('node:path');
const contract = JSON.parse(readFileSync(resolve(__dirname,'frozen-art-contract-r16.json')));
const mode = process.env.WATER_MODE || 'hq';
const orientation = process.env.WATER_ORIENTATION || 'landscape';
const suite = process.env.WATER_SUITE || 'sources';
const file = process.env.WATER_FILE || resolve(__dirname,'SOL-A02-Water-'+mode+'.html');
const output = process.env.WATER_PROOF || resolve(__dirname,'../water-verification');
const base = contract.camera[orientation];
const phase=base.time??contract.camera.landscape.time;
const caseHero={position:base.position,angles:base.angles};
const close={position:[.1,1.13,2.55],angles:[.02,-.70]};
const near={position:[.2,1.2,4.5],angles:[.08,-.46]};
const front={position:[.2,1.48,8.45],angles:[-.055,-.08]};
const digest = bytes => createHash('sha256').update(bytes).digest('hex');

(async()=>{
  const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  const proof={mode,orientation,suite,artifact:digest(readFileSync(file)),frames:{},errors:[],network:[]};
  mkdirSync(output,{recursive:true});
  const write=()=>writeFileSync(resolve(output,'water.json'),JSON.stringify(proof,null,2));
  try {
    const page=await browser.newPage({viewport:{width:base.viewport[0],height:base.viewport[1]},hasTouch:orientation==='portrait'});
    await page.addInitScript(()=>{window.requestAnimationFrame=()=>0;});
    const url='http://localhost:3822/sol-water';
    page.on('pageerror',error=>proof.errors.push(error.message));
    page.on('console',event=>{if(event.type()==='error')proof.errors.push(event.text());});
    page.on('request',request=>{if(/^https?:/.test(request.url())&&request.url()!==url)proof.network.push(request.url());});
    await page.route(url,route=>route.fulfill({path:file,contentType:'text/html'}));
    await page.goto(url);
    await page.waitForFunction(()=>window.testState?.ready || window.testState?.error,null,{timeout:180000,polling:250});
    const error=await page.evaluate(()=>window.testState?.error);
    if(error)throw Error(error);
    proof.geometry=await page.evaluate(()=>{
      const state=waterProbe().state;
      return {
        contacts:state.contact.slices.map(s=>({level:s.level,segments:s.segments,openRows:s.openRows,occupied:s.occupied,
          groups:Object.fromEntries(Object.entries(s.owners.reduce((all,m)=>{
            all[m.owner]=(all[m.owner]??0)+m.covered;
            return all;
          },{})).sort((a,b)=>b[1]-a[1]).slice(0,28))})),
        dimensions:state.contact.bounds,spacingM:state.contact.cellM,contactBytes:state.contact.bytes,
        visibility:state.visibility,transmittedLamp:state.transmittedLamp,reflectors:solWaterSources(),
        windowRooms:cityWindowProbe().rooms,waterLevel:waterProbe().level,
        probePositions:[[-3.68,1.10],[-4.1,3.5],[6.10,-6.60],[-.10,1.0],[.2,-22],[2.8,3.2]]
          .map(([x,z])=>({x,z,sectionSignedM:solWaterAt(x,z)}))
      };
    });
    write();
    async function frame(name,view=caseHero,t=phase){
      let timeout;
      // Match the frozen camera/receiver state for both codecs and all paired negatives.
      const settle=suite!=='motion'||(t!==.60&&t!==1.70);
      const call=page.evaluate(([view,t,settle])=>{
        const info=pose(t,view.position,view.angles,settle);
        return {...info,image:document.querySelector('canvas').toDataURL('image/png').split(',')[1]};
      },[view,t,settle]);
      const deadline=new Promise((_,reject)=>{timeout=setTimeout(()=>reject(new Error('Frame timed out: '+name)),135000);});
      const {image,...info}=await Promise.race([call,deadline]).finally(()=>clearTimeout(timeout));
      const bytes=Buffer.from(image,'base64');
      const hash=digest(bytes);
      writeFileSync(resolve(output,name+'.png'),bytes);
      proof.frames[name]={sha256:hash,time:t,position:view.position,angles:view.angles,settledTwoDraws:settle,...info};
      write();
      return hash;
    }
    async function control(fn,name,on){await page.evaluate(([f,n,v])=>window[f](n,v),[fn,name,on]);}

    if (suite==='sources'||suite==='switch'){
      await page.evaluate(()=>solWater(false));
      const off=await frame('off');
      await page.evaluate(()=>solWater(true));
      const on=await frame('on');
      await page.evaluate(()=>solWater(false));
      const reoff=await frame('reoff');
      await page.evaluate(()=>solWater(true));
      const reon=await frame('reon');
      proof.switch={offExact:off===reoff,reonExact:on===reon,changed:on!==off};
    }
    if(suite==='sources'){
      for(const source of ['lamp','moon','arches','city','tram']){
        try{
          await control('solReflectionSource',source,false);
          await frame('reflection-'+source+'-off');
        }finally{await control('solReflectionSource',source,true);}
      }
      proof.reflectionRestored=(await frame('reflection-restored'))===proof.frames.on.sha256;
      const frozen=[
        ...contract.source_pairs.map(v=>[v.source_id,'semanticSource']),
        ...contract.optics_pairs.map(v=>[v.source_id,'waterOptics']),
        [contract.wet_bounce_pair.source_id,'semanticSource']
      ];
      for(const [name,fn] of frozen){
        try{await control(fn,name,false);await frame('mask-'+name+'-off');}
        finally{await control(fn,name,true);}
      }
      proof.masksRestored=(await frame('masks-restored'))===proof.frames.on.sha256;
    }
    if(suite==='motion'){
      await page.evaluate(()=>solWater(false));
      await frame('near-base',near);
      await frame('close-base',close);
      await page.evaluate(()=>solWater(true));
      for(const [name,view] of Object.entries({near,close,front})){
        for(const t of (name==='front'?[1.15]:[.60,1.15,1.70]))await frame(name+'-'+t,view,t);
      }
      for(const [debug,view] of [['debug-normal',close],['debug-reflection',near],['debug-contact',near],['debug-glints',front]]){
        try{
          await control('waterOptics',debug,true);
          await frame(debug,view);
          if(debug==='debug-normal')await frame(debug+'-open',front);
        } finally {await control('waterOptics',debug,false);}
      }
      for(const [feature,name] of [['depthFilter','w05-depth-filter'],['useIncident','w05-incident-shadows']]){
        try{await control('solWaterFeature',feature,false);await frame(name+'-off',near);}
        finally{await control('solWaterFeature',feature,true);}
      }
      if(mode==='hq')proof.plants=await page.evaluate(()=>solCollisionAudit([0,1.15,1.375,1.825,2.275,2.95,4.5,5.4]));
    }
    if(suite==='codec'){
      for(const [name,view] of Object.entries({near,close,front}))await frame(name+'-1.15',view,1.15);
      for(const [debug,view] of [['debug-normal',close],['debug-reflection',near]]){
        try{await control('waterOptics',debug,true);await frame(debug,view);}
        finally{await control('waterOptics',debug,false);}
      }
    }
    if(suite==='hero')await frame('on');
    if(suite==='switch'){
      const initial=await page.evaluate(()=>({view:cameraState(),time:waterProbe().time}));
      const selection=await page.evaluate(()=>pickPropTest('flooded ticket kiosk'));
      if(!selection)throw Error('kiosk not selected');
      await page.evaluate(()=>{const v=cameraState();inspectPose(1.1,.22,v.dist*.68);});
      const returned=await page.evaluate(()=>({view:exitInspectTest(),time:waterProbe().time}));
      proof.inspectReturn={pose:JSON.stringify(initial)===JSON.stringify(returned),pixels:
        (await frame('inspect-restored'))===proof.frames.on.sha256};
    }
    proof.render=await page.evaluate(()=>({
      reflection:waterProbe().state.reflectionTarget,transmission:waterProbe().state.depthTarget,
      sampleCount:waterProbe().state.reflectionSamples.length
    }));
  }catch(error){
    proof.errors.push(error.message);
  }finally{
    write();
    await browser.close();
  }
  console.log(JSON.stringify({frames:Object.keys(proof.frames).length,errors:proof.errors,network:proof.network,
    switch:proof.switch,reflectionRestored:proof.reflectionRestored,masksRestored:proof.masksRestored,inspect:proof.inspectReturn}));
  if(proof.errors.length||proof.network.length||Object.values(proof.switch??{}).includes(false)||
     proof.reflectionRestored===false||proof.masksRestored===false||Object.values(proof.inspectReturn??{}).includes(false))process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=1;});
