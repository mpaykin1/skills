import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';

export function validateTarget(raw, port, device) {
  const url = new URL(raw);
  assert(['http:', 'https:'].includes(url.protocol) && ['127.0.0.1','localhost','[::1]'].includes(url.hostname), 'Use an authorized loopback game server');
  assert(!url.username && !url.password, 'Credentials forbidden');
  assert(Number.isInteger(port) && port >= 1024 && port <= 65535, 'Dedicated local CDP port required');
  assert(['mobile','desktop'].includes(device), 'Unknown device');
  return url.href;
}
const ROUTES = {
  'unused-javascript':'esbuild + Dependency Cruiser + ts-morph',
  'unminified-javascript':'esbuild',
  'bootup-time':'esbuild + Tree-sitter + ts-morph',
  'mainthread-work-breakdown':'Game Development Studio + Playwright',
  'long-tasks':'Playwright gameplay trace + Tree-sitter',
  'total-byte-weight':'esbuild + glTF-Transform + meshoptimizer + KTX2',
  'uses-optimized-images':'approved asset compression + ScanCode',
  'uses-responsive-images':'approved assets + responsive layout',
  'modern-image-formats':'approved asset compression',
  'render-blocking-resources':'Dependency Cruiser + esbuild',
  'network-dependency-tree':'Dependency Cruiser + esbuild',
  'duplicated-javascript':'Dependency Cruiser + esbuild',
  'viewport':'Hero Animator + Playwright',
};
export function summarize(lhr) {
  assert(lhr && lhr.lighthouseVersion === '12.8.2', 'Unexpected Lighthouse version');
  assert(!lhr.runtimeError, `Lighthouse runtime error: ${lhr.runtimeError?.message}`);
  const final = new URL(lhr.finalDisplayedUrl ?? lhr.finalUrl);
  assert(['http:', 'https:'].includes(final.protocol) && ['127.0.0.1','localhost','[::1]'].includes(final.hostname), 'Unexpected navigation target');
  const audit = lhr.audits;
  assert(audit && typeof audit === 'object', 'Missing audits');
  const metrics = {};
  for (const id of ['first-contentful-paint','largest-contentful-paint','speed-index','total-blocking-time','cumulative-layout-shift','interactive','total-byte-weight','bootup-time','mainthread-work-breakdown']) {
    const a=audit[id]; metrics[id]=Number.isFinite(a?.numericValue)?{value:a.numericValue,unit:a.numericUnit??null}:null;
  }
  const findings=[];
  for(const [id,route] of Object.entries(ROUTES)){
    const a=audit[id]; if(!a || !Number.isFinite(a.score) || a.score>=0.9 || a.scoreDisplayMode==='notApplicable')continue;
    findings.push({id,score:a.score,numericValue:a.numericValue??null,numericUnit:a.numericUnit??null,route});
  }
  return {lighthouseVersion:lhr.lighthouseVersion,requestedUrl:lhr.requestedUrl,finalUrl:final.href,fetchTime:lhr.fetchTime,settings:lhr.configSettings,score:lhr.categories?.performance?.score??null,metrics,findings,warnings:lhr.runWarnings??[],scope:'navigation only; not gameplay FPS or readiness'};
}
export async function auditPage({url,port,device='mobile'}){
  const target=validateTarget(url,port,device);
  // Use an isolated browser provided by the authorized local executor. No shared
  // profile, no production URLs, and no browser launch or configuration changes.
  const {default:lighthouse}=await import('lighthouse');
  const config=device==='desktop'?{extends:'lighthouse:default',settings:{formFactor:'desktop',screenEmulation:{mobile:false,width:1350,height:940,deviceScaleFactor:1,disabled:false},throttling:{rttMs:40,throughputKbps:10240,cpuSlowdownMultiplier:1},emulatedUserAgent:'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'}}:undefined;
  const result=await lighthouse(target,{hostname:'127.0.0.1',port,output:'json',logLevel:'error',onlyCategories:['performance'],maxWaitForLoad:45000},config);
  return summarize(result?.lhr);
}
export function compare(baseline,candidate){
  assert(baseline?.lighthouseVersion===candidate?.lighthouseVersion && baseline.lighthouseVersion==='12.8.2','Version mismatch');
  for(const key of ['formFactor','throttlingMethod','throttling','screenEmulation','emulatedUserAgent']){
    assert.deepEqual(baseline.settings?.[key],candidate.settings?.[key],`Different ${key}`);
  }
  assert(baseline.settings?.formFactor && baseline.settings?.throttlingMethod,'Missing settings');
  const deltas={};
  for(const [id,a] of Object.entries(baseline.metrics??{})){
    const b=candidate.metrics?.[id]; if(a&&b&&a.unit===b.unit&&Number.isFinite(a.value)&&Number.isFinite(b.value))deltas[id]={before:a.value,after:b.value,delta:b.value-a.value,unit:a.unit};
  }
  return {deltas,scope:'navigation only; compare repeated runs on same host/browser/scene; verify gameplay separately'};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
  const [mode,a,b,c]=process.argv.slice(2);
  if(mode==='audit')console.log(JSON.stringify(await auditPage({url:a,port:Number(b),device:c??'mobile'})));
  else if(mode==='compare')console.log(JSON.stringify(compare(JSON.parse(await readFile(a,'utf8')),JSON.parse(await readFile(b,'utf8')))));
  else throw Error('Usage: audit <loopback-url> <dedicated-CDP-port> [mobile|desktop] | compare <baseline.json> <candidate.json>');
}
