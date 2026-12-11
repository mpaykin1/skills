import fs from 'node:fs';import zlib from 'node:zlib';
const read=p=>fs.readFileSync(p,'utf8');let html=read('atlas-original.html');function req(s,a,b){if(!s.includes(a))throw Error('missing '+a.slice(0,80));return s.replace(a,b)}
let pack=zlib.gzipSync(read('atlas-assets.json'),{level:9}).toString('base64');
let runtime=read('atlas-sdf-runtime.js').replace('SDF_PACK',JSON.stringify(pack)).replace('SP_COMPILED',read('sp-compiled.json').replace(/<\/script/gi,'<\\/script'));
html=req(html,'<title>Real ASCII · Atlas of Living Worlds</title>','<title>Atlas · SDF Living Worlds v0.6.0</title>');
html=req(html,'function prog(v,f){let p=gl.createProgram();gl.attachShader(p,shader(gl.VERTEX_SHADER,v));gl.attachShader(p,shader(gl.FRAGMENT_SHADER,f));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));return {p,u:{}}}',read('precision.js')+'\nfunction prog(v,f){return {p:compileHybridProgram(gl,v,f),u:{}}}');
html=req(html,'function drawMesh(m){',runtime+'\nfunction drawMesh(m){');
html=req(html,' gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);for(let i=0;i<5;i++)',' drawSdf(E,F,Rt,Up,lens,visible);\n gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);for(let i=0;i<5;i++)');
html=req(html,'[[25,11,14],[25,0,0]],','[[12,8,14],[4.8,3,4.7]],[[17,8,14],[13,3,7]],[[14,8,5],[8.6,3,-4.6]],[[1,8,15],[-6.5,3,5.9]],[[25,11,14],[25,0,0]],');
html=req(html,'</script></html>','</script><!-- Shader Park MIT upstream source and ProcSDF MIT sample license: '+read('SP-LICENSE.txt').replaceAll('--','—')+'\n'+read('PROCSDF-LICENSE.txt').replaceAll('--','—')+' --></html>');
fs.writeFileSync('atlas-sdf-v060.html',html);console.log(JSON.stringify({bytes:Buffer.byteLength(html),packed:pack.length}));
