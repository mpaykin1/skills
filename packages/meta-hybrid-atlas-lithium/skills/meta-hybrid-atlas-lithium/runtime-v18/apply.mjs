import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const [input='Atlas17.html',output='Atlas18.html']=process.argv.slice(2),root=new URL('./',import.meta.url);
const hash=s=>createHash('sha256').update(s).digest('hex');
let html=readFileSync(input,'utf8');
if(hash(html)!=='8d2da64b2ce9e4ee5ff5b7408e3a9468642445b81da4a0e190ef6564472555e0')throw Error('Expected exact Atlas17.html baseline; original preserved');
function replace(a,b){if(html.split(a).length!==2)throw Error('Expected unique source anchor: '+a);html=html.replace(a,()=>b);}
const a=html.indexOf('// Atlas 17: deterministic contact-driven'),end='const iceSand=createIceSand();',b=html.indexOf(end,a)+end.length;
if(a<0||b<a)throw Error('Vortex source anchors missing');
html=html.slice(0,a)+readFileSync(new URL('vortex-physics.part',root),'utf8')+readFileSync(new URL('ice-sand.part',root),'utf8').trimEnd()+html.slice(b);
replace('Atlas × Lithium 17 ·','Atlas × Lithium 18 ·');
replace('last=now;if(++frameCount%120===0)','last=now;iceSand.advance(time);if(++frameCount%120===0)');
replace('upscaledFrames:upscale16.frames','upscaledFrames:upscale16.frames,vortex:iceSand.physicsStats()');
replace('E:[-40,cy+12,4],target:[cx,cy+8,cz]','E:[-44,cy+9,-4],target:[cx,cy+5.8,cz]');
if(hash(html)!=='67a5b692eeca1576ab54165b37cbf6888be93a665ebce358e52b173800ae3731')throw Error('Output parity failed; no output written');
writeFileSync(output,html);console.log(output,Buffer.byteLength(html));
