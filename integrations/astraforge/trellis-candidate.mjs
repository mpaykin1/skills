import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {resolve,basename,join,dirname} from 'node:path';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {inspectGLB} from './inspect-glb.mjs';
import {optimizeGLB} from './optimize-glb.mjs';

const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
const TRELLIS_COMMIT='193e0502b5cb3eb5997ec457d5340e95d09b158e', WEIGHTS='25e0d31ffbebe4b5a97464dd851910efc3002d96';
// This callback is a real subprocess handoff; it never fabricates successful GPU evidence.
export async function generateAsset(input) {
 const {python,trellisCheckout,script,image,inputSha,dinov2,out,seed}=input;
 if(!/^[0-9a-f]{64}$/.test(inputSha)||digest(await readFile(image))!==inputSha)throw Error('Input provenance mismatch');
 const proc=spawnSync(python,[resolve(script),'--image',resolve(image),'--sha',inputSha,'--dinov2',resolve(dinov2),'--out',resolve(out),'--seed',String(seed)],{cwd:resolve(trellisCheckout),stdio:'inherit',timeout:2*60*60*1000});
 if(proc.error||proc.status!==0)throw Error('TRELLIS GPU stage failed: '+String(proc.error??proc.status));
 return admitGPUReceipt(join(out,'generation-receipt.json'));
}
export async function admitGPUReceipt(receiptPath){
 const report=JSON.parse(await readFile(receiptPath,'utf8'));
 if(report.status!=='gpu_generated_static_candidate'||report.code_revision!==TRELLIS_COMMIT||report.weight_revision!==WEIGHTS||!report.gpu||!report.raw_faces||!report.raw_vertices)throw Error('Missing real generation receipt');
 const p=join(dirname(receiptPath),'master-textured.glb');
 if(digest(await readFile(p))!==report.files?.['master-textured.glb']?.sha256)throw Error('Master hash mismatch');
 return {ok:true,artifact:{path:p,receipt:receiptPath,generationStatus:'candidate_only'}};
}
// Calls the exact existing AstraForge inspect/optimizer functions;
// structural checks do not constitute independent visual/motion/collision approval.
export async function stageCandidate(source,destination) {
 await mkdir(destination,{recursive:true});
 const sourceBytes=await readFile(source),sourceSHA=digest(sourceBytes);
 const original=await inspectGLB(source,join(destination,'originals'));
 let candidate;
 try{candidate=await optimizeGLB(source,join(destination,'candidate.glb'))}
 catch(error){candidate={ok:false,reason:String(error)}}
 if(digest(await readFile(source))!==sourceSHA||digest(await readFile(original.original))!==sourceSHA)throw Error('Immutable source changed');
 const report={status:'candidate_only',sourceSHA,original,candidate,reviewGate:'HOLD',rigStatus:'HOLD',optimizedAccepted:false,publication:false,pending:['independent surface/PBR/6-side comparison','rig and licensed motion','collision','Atlas Lithium quality and size gate','integration in Violet']};
 await writeFile(join(destination,'astra-receipt.json'),JSON.stringify(report,null,2),{flag:'wx'});
 return report;
}
if(process.argv[1]&&resolve(process.argv[1])===resolve(new URL(import.meta.url).pathname)){
 const [mode,input,output]=process.argv.slice(2);
 if(!input||!output)throw Error('Use receipt|source-test <file> <output-folder>');
 if(mode==='receipt'){const x=await admitGPUReceipt(input);console.log(JSON.stringify(await stageCandidate(x.artifact.path,output),null,2))}
 else if(mode==='source-test'){console.log(JSON.stringify(await stageCandidate(input,output),null,2))}
 else throw Error('Unknown mode');
}
