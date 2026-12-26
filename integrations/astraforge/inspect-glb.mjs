import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {resolve,basename,join} from 'node:path';
import {createHash} from 'node:crypto';
import {validateGeneratedMesh} from './upstream/3d/server/mesh-validation.mjs';
export async function inspectGLB(source,destination){
 const bytes=await readFile(source);
 const metrics=validateGeneratedMesh(bytes);
 const doc=JSON.parse(bytes.toString('utf8',20,20+bytes.readUInt32LE(12)));
 const sha256=createHash('sha256').update(bytes).digest('hex');
 const dir=resolve(destination,sha256);
 await mkdir(dir,{recursive:true});
 const original=join(dir,basename(source));
 try{await writeFile(original,bytes,{flag:'wx'})}catch(e){if(e.code!=='EEXIST')throw e;if(!(await readFile(original)).equals(bytes))throw Error('Original collision')}
 return {...metrics,sha256,original,skins:doc.skins?.length??0,animations:doc.animations?.length??0,materials:doc.materials?.length??0};
}
if(process.argv[1]&&resolve(process.argv[1])===resolve(new URL(import.meta.url).pathname)){
 if(process.argv.length!==4)throw Error('Usage: node inspect-glb.mjs model.glb library');
 console.log(JSON.stringify(await inspectGLB(process.argv[2],process.argv[3]),null,2));
}
