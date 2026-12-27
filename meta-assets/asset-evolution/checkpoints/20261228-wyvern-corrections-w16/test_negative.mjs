import fs from'node:fs';import zlib from'node:zlib';import{decompress}from'../w8/tools/esbuild-local/node_modules/fzstd/esm/index.mjs';import{decodeSail}from'../w13m/generate_sail.mjs';import{decodeMorph16}from'./morph16.mjs';import{hydrateMorphJSON}from'../w13m/hydrate_morph.mjs';let proof=[];
const fail=(name,f)=>{try{f()}catch(e){proof.push({name,rejected:e.message});return}throw Error('negative accepted '+name)};
const name='Ironback',r='../w13m/recipes/',s=JSON.parse(zlib.inflateSync(fs.readFileSync(r+name+'.sail.deflate'))),g=decodeSail(new Uint8Array(zlib.inflateSync(fs.readFileSync(r+name+'.sail-map.deflate'))),s),spec=JSON.parse(zlib.inflateSync(fs.readFileSync('recipes/'+name+'.morph16.deflate'))),raw=decompress(new Uint8Array(fs.readFileSync('recipes/'+name+'.morph16-map.zst'))),a=decodeMorph16(raw,spec,g.sourceMap),slot=(x,i)=>x.format.includes('panel')?x.predictors[i][0]:x.predictors[i];
fail('truncated low/high residual stream',()=>decodeMorph16(raw.slice(0,-1),spec,g.sourceMap));
let q=structuredClone(spec);q.format='invented solver';fail('foreign corrective codec format',()=>decodeMorph16(raw,q,g.sourceMap));
q=structuredClone(spec);q.count++;fail('invalid exported count',()=>decodeMorph16(raw,q,g.sourceMap));
q=structuredClone(spec);q.records[1].start=0;fail('overlapping native source grid',()=>decodeMorph16(raw,q,g.sourceMap));
q=structuredClone(spec);q.records[0].m-=1;fail('uncovered source grid',()=>decodeMorph16(raw,q,g.sourceMap));
q=structuredClone(spec);slot(q,0)[0]=1;fail('forward predictor dependency',()=>decodeMorph16(raw,q,g.sourceMap));
q=structuredClone(spec);slot(q,7)[0]=0;fail('foreign source component predictor',()=>decodeMorph16(raw,q,g.sourceMap));
q=structuredClone(spec);slot(q,0)[3]=99;fail('unknown spatial predictor',()=>decodeMorph16(raw,q,g.sourceMap));
q=structuredClone(spec);slot(q,0)[1]=99;fail('overflow predictor factor',()=>decodeMorph16(raw,q,g.sourceMap));
q=structuredClone(spec);q.fields[1].kind='POSITION';fail('foreign corrective NORMAL field',()=>decodeMorph16(raw,q,g.sourceMap));
q=structuredClone(spec);q.fields[0].ex[0]=1;fail('invalid original correction lattice',()=>decodeMorph16(raw,q,g.sourceMap));
let map=g.sourceMap.slice();map[0]=90000;fail('invalid source mapping',()=>decodeMorph16(raw,spec,map));
q=structuredClone(spec);q.fallbackCount++;fail('wrong fallback count',()=>decodeMorph16(raw,q,g.sourceMap));
let bin=new Uint8Array(fs.readFileSync('proc-models/'+JSON.parse(fs.readFileSync('proc-models/Ironback-Animated-Atlas.gltf')).buffers[0].uri)),j=JSON.parse(fs.readFileSync('proc-models/Ironback-Animated-Atlas.gltf'));fail('wrong correction POSITION byte extent',()=>hydrateMorphJSON(j,bin,[a[0].slice(0,-1),...a.slice(1)]));
fs.writeFileSync('negative.json',JSON.stringify(proof,null,2));console.log(proof.length,'negative gates')
