// Explicit branch-based Pages rebuild. Does not change Pages settings or claim live publication.
import {pathToFileURL} from 'node:url';
import {setTimeout as delay} from 'node:timers/promises';

export async function requestBranchPagesBuild({repository,expectedSha,token,fetchImpl=fetch,sleep=delay,attempts=24,intervalMs=5000}) {
  if (!/^[\w.-]+\/[\w.-]+$/.test(repository??'') || !/^[a-f0-9]{40}$/.test(expectedSha??'')) throw Error('Invalid repository or expected gh-pages SHA');
  if (!token) throw Error('GITHUB_TOKEN required (pages: write)');
  if (!Number.isSafeInteger(attempts)||attempts<1||attempts>60) throw Error('Invalid poll attempts');
  const api='https://api.github.com/repos/'+repository+'/pages';
  const headers={Accept:'application/vnd.github+json',Authorization:'Bearer '+token,'X-GitHub-Api-Version':'2022-11-28'};
  async function request(path,method,status){
    const res=await fetchImpl(api+path,{method,headers,redirect:'error',signal:AbortSignal.timeout(10000)});
    if(res.status!==status)throw Error(method+' '+path+' returned HTTP '+res.status+'; expected '+status);
    return await res.json();
  }
  const site=await request('','GET',200);
  if(site.build_type!=='legacy'||site.source?.branch!=='gh-pages'||site.source?.path!=='/') throw Error('Unexpected Pages source; no settings changed');
  const queued=await request('/builds','POST',201);
  if(!['queued','building','built'].includes(queued.status))throw Error('Unexpected build request status');
  for(let i=0;i<attempts;i++){
    if(i)await sleep(intervalMs);
    const latest=await request('/builds/latest','GET',200);
    if(latest.status==='built'&&latest.commit===expectedSha)return {status:'built',commit:expectedSha};
  }
  throw Error('No built Pages revision matches expected gh-pages SHA '+expectedSha);
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const result=await requestBranchPagesBuild({repository:process.env.GITHUB_REPOSITORY,expectedSha:process.argv[2],token:process.env.GITHUB_TOKEN});
  console.log('Pages build matched gh-pages commit '+result.commit+'; live HTML verification still required.');
}
