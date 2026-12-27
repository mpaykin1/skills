import fs from'node:fs';import zlib from'node:zlib';import{decodeFullMapping}from'./generate_horn.mjs';import{hydrateHornJSON}from'./hydrate_horn.mjs';
fs.mkdirSync('hydrated/geometry',{recursive:true});
for(const name of ['Ironback','Needlewing','Crownback','Reedclaw']){let file=name+'-Animated-Atlas.gltf',j=JSON.parse(fs.readFileSync('proc-models/'+file)),b=new Uint8Array(fs.readFileSync('proc-models/'+j.buffers[0].uri)),s=JSON.parse(zlib.inflateSync(fs.readFileSync('recipes-q13/'+name+'.recipe.deflate'))),m=new Uint8Array(zlib.inflateSync(fs.readFileSync('recipes-q13/'+name+'.map.deflate'))),a=decodeFullMapping(m,s),h=hydrateHornJSON(j,b,a);
fs.writeFileSync('hydrated/'+j.buffers[0].uri,h.bin);fs.writeFileSync('hydrated/'+file,JSON.stringify(h.j));}
