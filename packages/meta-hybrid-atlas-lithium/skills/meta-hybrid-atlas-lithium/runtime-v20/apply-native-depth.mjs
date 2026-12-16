import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
const [input='Atlas20.html',output='Atlas20-Native-Depth-Sky-Fix.html']=process.argv.slice(2);
if(resolve(input)===resolve(output))throw Error('Choose a separate output path');
const sha=x=>createHash('sha256').update(x).digest('hex');
const source=readFileSync(input,'utf8');
if(sha(source)!=='5686717364be1551692a971b95e353c3079156e70f8302407577edbc155087bf')
 throw Error('Expected the pinned Atlas20 runtime from apply.mjs');
const startMark='// Atlas 20: spatial resolve', endMark='// Atlas 16: world-space dust vortex';
const start=source.indexOf(startMark),end=source.indexOf(endMark,start+1);
if(start<0||end<0||source.indexOf(startMark,start+1)>=0)throw Error('Resolver boundary mismatch');
const part=readFileSync(new URL('./native-depth-resolve.part',import.meta.url),'utf8');
if(sha(part)!=='a3c9d22c6639f1ab63f03440b71a79c52b985ed9d7599de730cc03dfe9f404cb')
 throw Error('Unexpected resolver source');
const old='upscale16.present(E,F,Rt,Up,lens,karstView,time);';
const fixed='sceneFramebuffer=upscale16.present(E,F,Rt,Up,lens,karstView,time)??sceneFramebuffer;';
const staged=source.slice(0,start)+part+source.slice(end);
if(staged.split(old).length!==2)throw Error('Present call mismatch');
const result=staged.replace(old,fixed);
const hash=sha(result);
if(hash!=='d14423aeb6309b3e52ea132ad242d1f53fbc8c18cf2ea9fc9ab0a7c6f23c65f6')throw Error('Output hash mismatch');
writeFileSync(output,result,{flag:'wx'});
console.log(hash);
