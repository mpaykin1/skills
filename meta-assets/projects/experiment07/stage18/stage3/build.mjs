import {readFile,mkdir,cp,writeFile,rename,rm,mkdtemp} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {join,dirname} from 'node:path';
import {createHash} from 'node:crypto';
import {adaptSource} from './adapt-source.mjs';
import {adaptAtmosphere} from '../stage6/adapt-atmosphere.mjs';
import {adaptActors} from '../stage7/adapt-actors.mjs';
import {adaptMotion} from '../stage8/adapt-motion.mjs';
import {adaptMobile} from '../stage9/adapt-mobile.mjs';
import {adaptExperiments} from '../stage10/adapt-experiments.mjs';
import {adaptAffect} from '../stage13/adapt-affect.mjs';
import {adaptNpc} from '../stage16/adapt-npc.mjs';
import {adaptCombat} from '../stage17/adapt-combat.mjs';
import {adaptTree} from '../stage18/adapt-tree.mjs';
const dir=dirname(fileURLToPath(import.meta.url)),project=dirname(dir);
const source=await readFile(join(project,'source-original.html'));
const originalBlob=createHash('sha1').update('blob '+source.length+'\0').update(source).digest('hex');
if(originalBlob!=='24ede20477a1b8fce9b3120449ad7c458f72dd3f')throw Error('Protected source changed; review adaptation anchors first');
const three=join(dir,'node_modules','three');
const pkg=JSON.parse(await readFile(join(three,'package.json'),'utf8'));
if(pkg.version!=='0.160.0')throw Error('Wrong Three.js version');
const html=adaptTree(adaptCombat(adaptNpc(adaptAffect(adaptExperiments(adaptMobile(adaptMotion(adaptActors(adaptAtmosphere(adaptSource(source.toString('utf8')))))))))));
const tmp=await mkdtemp(join(dir,'.build-'));
try{
 await mkdir(join(tmp,'vendor','three'),{recursive:true});
 for(const part of ['build','examples/jsm','LICENSE']){
   const dest=join(tmp,'vendor','three',part);
   await mkdir(dirname(dest),{recursive:true});await cp(join(three,part),dest,{recursive:true});
 }
 await cp(join(dir,'world-bridge.mjs'),join(tmp,'world-bridge.mjs'));
 for(const file of ['asset-plan.mjs','scene-resolver.mjs']) await cp(join(project,'stage5',file),join(tmp,file));
 await cp(join(project,'stage6','atmosphere.mjs'),join(tmp,'atmosphere.mjs'));
 await cp(join(project,'stage7','actor-directory.mjs'),join(tmp,'actor-directory.mjs'));
 await cp(join(project,'stage8','motion-clock.mjs'),join(tmp,'motion-clock.mjs'));
 await cp(join(project,'stage9','mobile.css'),join(tmp,'mobile.css'));
 for(const folder of ['core','stage10','stage11','stage12','stage13','stage14','stage15','stage16','stage17','stage18'])await mkdir(join(tmp,folder),{recursive:true});
 await cp(join(project,'core','consciousness.mjs'),join(tmp,'core','consciousness.mjs'));
 for(const file of ['campaign.mjs','experiment-coordinator.mjs','catalog-ui.mjs'])await cp(join(project,'stage10',file),join(tmp,'stage10',file));
 for(const file of ['order-monitor.mjs','order-rules.mjs'])await cp(join(project,'stage11',file),join(tmp,'stage11',file));
 for(const file of ['consequence-monitor.mjs','dilemmas.mjs'])await cp(join(project,'stage12',file),join(tmp,'stage12',file));
 for(const file of ['affect-store.mjs','profiles.mjs','world-affect.mjs'])await cp(join(project,'stage13',file),join(tmp,'stage13',file));
 for(const file of ['memory-ledger.mjs','campaign-identity.mjs','memory-collector.mjs'])await cp(join(project,'stage14',file),join(tmp,'stage14',file));
 for(const file of ['claim-ledger.mjs','claim-collector.mjs'])await cp(join(project,'stage15',file),join(tmp,'stage15',file));
 for(const file of ['goal-selector.mjs','npc-controller.mjs','world-npc.mjs'])await cp(join(project,'stage16',file),join(tmp,'stage16',file));
 await cp(join(project,'stage17','combat-evidence.mjs'),join(tmp,'stage17','combat-evidence.mjs'));
 for(const file of ['progression-observer.mjs','tree-progress.mjs','tree-handlers.mjs'])await cp(join(project,'stage18',file),join(tmp,'stage18',file));
 await writeFile(join(tmp,'index.html'),html);
 // Explicitly a development directory, not an offline single-file release.
 const out=join(dir,'dev');await rm(out,{recursive:true,force:true});await rename(tmp,out);
 console.log('Local dev build: '+out+' (serve over HTTP; original remote font remains)');
}catch(e){await rm(tmp,{recursive:true,force:true});throw e;}
