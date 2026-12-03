// T5: daily bot contract. Candidate stays outside green until all gates pass.
import {mkdir,writeFile,readFile} from 'node:fs/promises';
import {spawn} from 'node:child_process';
import {createServer} from 'node:http';
import {join,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
const root=fileURLToPath(new URL('../',import.meta.url));
const sourceURL='https://raw.githubusercontent.com/mpaykin1/meta6/main/ashen-sumerek/index.html';
const pinnedBlob='00e6876e77167e06ed383b052e6a74331fba918f';
function run(args){return new Promise((resolve,reject)=>{const p=spawn(process.execPath,args,{cwd:root,stdio:'inherit'});p.once('error',reject);p.once('exit',(code,signal)=>code===0?resolve():reject(Error('Gate failed: '+args.join(' ')+' ('+(signal||code)+')')));});}
export async function build({adapter,candidate,diagnostics}){
  await mkdir(candidate,{recursive:true});await mkdir(diagnostics,{recursive:true});
  const res=await fetch(sourceURL,{signal:AbortSignal.timeout(60000)});
  if(!res.ok)throw Error('Original source HTTP '+res.status);
  const source=Buffer.from(await res.arrayBuffer());
  const actual=createHash('sha1').update('blob '+source.length+'\0').update(source).digest('hex');
  if(actual!==pinnedBlob)throw Error('Source drift: '+actual+' expected '+pinnedBlob);
  const file=join(diagnostics,'source-original.html');await writeFile(file,source);
  await run([adapter,file,join(diagnostics,'original.html'),'baseline']);
  await run([adapter,file,join(candidate,'index.html'),'ascii']);
}
export async function verify({candidate,diagnostics}){
  const html=join(candidate,'index.html');
  await run([join(root,'diagnostics/check-ascii-look.cjs'),html,join(diagnostics,'look'),'--combat']);
  await run([join(root,'diagnostics/check-map-icons.cjs'),html,join(diagnostics,'map')]);
  await run([join(root,'diagnostics/check-primitives.cjs'),html,join(diagnostics,'primitives')]);
  await run([join(root,'diagnostics/check-isle.cjs'),html]);
  // Existing shared parity gate exercises actual jump/landing and quest save restore.
  const originals=await readFile(join(diagnostics,'original.html'));
  const converted=await readFile(html);
  const server=createServer((req,res)=>{
    if(req.url==='/original.html'||req.url==='/converted.html'){res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});res.end(req.url==='/original.html'?originals:converted);}
    else{res.writeHead(404);res.end();}
  });
  await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(4193,'127.0.0.1',resolve);});
  try{await run([join(root,'diagnostics/check-isle-parity.cjs')]);}
  finally{await new Promise(resolve=>server.close(resolve));}
  // Fail closed: T7 performance + native WebKit/Chromium screen-lock gates
  // have not yet been integrated into this adapter. Do not allow a partial
  // green result to be published. Replace this explicit stop only with real
  // game-specific measured gates, never a status flag.
  throw Error('T5 not publishable: integrate T7 <=15% performance comparison, native 20s screen-lock input, visual reference review and full gameplay/map coverage');
}
