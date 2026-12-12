import {readFileSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
const root=new URL('./',import.meta.url), manifest=JSON.parse(readFileSync(new URL('modules.json',root),'utf8'));
const args=process.argv.slice(2),dest=args[0]||'Atlas.html',view=args[1]||'deer';
if(!Object.hasOwn(manifest.views,view))throw Error('Unknown view: '+view);
let html=manifest.order.map(p=>readFileSync(new URL('modules/'+p,root),'utf8')).join('');
html=html.replace('const __ATLAS_START_VIEW__=26;',`const __ATLAS_START_VIEW__=${manifest.views[view]};`);
writeFileSync(dest,html);console.log(dest,Buffer.byteLength(html),'bytes');
