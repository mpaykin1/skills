#!/usr/bin/env node
import {createRequire} from 'node:module';
import {resolve, join} from 'node:path';
import {readFile, writeFile, mkdir, rename} from 'node:fs/promises';
import {dirname} from 'node:path';
import {parseArgs} from 'node:util';
const usage='node axe-audit.mjs --root https://example.com/site/ --urls urls.json --deps /path/to/locked-deps --output /tmp/axe.json [--chromium /usr/bin/chromium]';
let browser;
try {
  const {values:a}=parseArgs({options:{root:{type:'string'},urls:{type:'string'},deps:{type:'string'},output:{type:'string'},chromium:{type:'string'},help:{type:'boolean'}}});
  if(a.help){console.log(usage);process.exit(0)}
  if(!a.root||!a.urls||!a.deps||!a.output)throw new Error(usage);
  const root=new URL(a.root);
  if(!['https:','http:'].includes(root.protocol)||root.username||root.password||root.search||root.hash||!root.pathname.endsWith('/'))throw new Error('Invalid root');
  const inScope=u=>u.origin===root.origin&&u.pathname.startsWith(root.pathname)&&!u.username&&!u.password&&!u.search&&!u.hash;
  const inputs=JSON.parse(await readFile(a.urls,'utf8'));
  if(!Array.isArray(inputs)||!inputs.length||inputs.length>30||inputs.some(x=>typeof x!=='string'))throw new Error('Expected 1–30 explicitly approved URLs');
  const urls=[...new Set(inputs.map(x=>new URL(x).href))];
  if(urls.some(x=>!inScope(new URL(x))))throw new Error('URL outside authorized root');
  const req=createRequire(join(resolve(a.deps),'package.json'));
  const {chromium}=req('playwright');
  const axeModule=req('@axe-core/playwright');
  const AxeBuilder=axeModule.default??axeModule.AxeBuilder??axeModule;
  browser=await chromium.launch({headless:true,...(a.chromium?{executablePath:a.chromium}:{})});
  const rows=[];
  for(const url of urls)for(const [device,viewport] of [['mobile',{width:390,height:844}],['desktop',{width:1440,height:900}]]){
    const context=await browser.newContext({viewport,deviceScaleFactor:1,isMobile:device==='mobile',hasTouch:device==='mobile',serviceWorkers:'block',acceptDownloads:false});
    const page=await context.newPage();
    const failed=[];
    page.on('requestfailed',r=>{if(['document','stylesheet','script','font','image'].includes(r.resourceType()))failed.push(r.resourceType());});
    page.on('response',r=>{if(r.status()>=400&&['document','stylesheet','script','font','image'].includes(r.request().resourceType()))failed.push(`${r.request().resourceType()}:${r.status()}`);});
    await context.route('**/*',async route=>{
      const r=route.request();
      if(r.isNavigationRequest()&&r.frame()===page.mainFrame()&&!inScope(new URL(r.url())))return route.abort();
      if(!['GET','HEAD'].includes(r.method()))return route.abort();
      return route.continue();
    });
    try {
      const res=await page.goto(url,{waitUntil:'load',timeout:30000});
      if(!res||!res.ok()||!inScope(new URL(page.url())))throw new Error('Navigation unavailable or outside scope');
      await page.evaluate(()=>document.fonts.ready);
      const result=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']).analyze();
      if(!Array.isArray(result.violations)||!Array.isArray(result.incomplete)||!result.passes?.length)throw new Error('Incomplete axe output');
      const summarize=arr=>arr.map(x=>({id:x.id,impact:x.impact??null,affected:x.nodes.length,targets:x.nodes.slice(0,10).map(n=>n.target)}));
      rows.push({url,device,http:res.status(),status:failed.length?'BLOCKED':result.violations.length?'ISSUES':result.incomplete.length?'MANUAL_REVIEW':'AUTOMATED_CLEAR',resourceFailures:[...new Set(failed)],violations:summarize(result.violations),manualReview:summarize(result.incomplete),passedRules:result.passes.length,axeVersion:result.testEngine?.version??null});
    }catch(e){rows.push({url,device,status:'BLOCKED',error:String(e.message).slice(0,300)});}finally{await context.close();}
  }
  const out=resolve(a.output);await mkdir(dirname(out),{recursive:true});const temp=out+'.tmp';await writeFile(temp,JSON.stringify({root:root.href,rows},null,2)+'\n',{mode:0o600});await rename(temp,out);
  process.exitCode=rows.some(r=>r.status==='BLOCKED')?2:rows.some(r=>r.status!=='AUTOMATED_CLEAR')?1:0;
}catch(e){console.error('BLOCKED:',e.message);process.exitCode=2;}finally{if(browser)await browser.close();}
