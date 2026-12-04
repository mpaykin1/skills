// T4: pinned source and models; candidate only until browser gates exist.
import {mkdir,writeFile,readFile,copyFile} from 'node:fs/promises';
import {join,dirname,resolve,relative,extname,isAbsolute} from 'node:path';
import {createServer} from 'node:http';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {build as trace} from 'esbuild';
const root=fileURLToPath(new URL('../',import.meta.url));
const revision='c9fcd646e7bd35fc02dba4d234345610aa2db87d';
const manifest={
  "audio.js": "9cc25e92294c03f887bf05cf2f0139b70a0c5390",
  "building-assets.js": "1eed988695ab64b351c7f5d5d09024756930e280",
  "combat-relations.js": "50d9dc30c8fec014ab8787f7bb45377867b08c83",
  "editor.js": "a804c886f32361a12a8bb63bbc53645e4ca2b9e3",
  "index.html": "91cf572254d5350987b0fa836e0315f58a36b3cc",
  "mobile-controls.css": "58ab05fd8a99232fc4cd6645c5bbfc14d94b4879",
  "mobile-controls.js": "c2ae7dbe480e659022db12c18e22facef8348277",
  "models/angel_statue.glb": "6c8d5788f92e5c8d06c0f5869f8c35dcca3a7495",
  "models/angler.glb": "94f3b18f02d85f6a51ec158c855c1e0babd38abb",
  "models/arch.glb": "d2b2b8b4ac0a9e99971cd83ca5331f77447f6e50",
  "models/bathyscaphe.glb": "f069bf247617ff89b13bbc275796beabd5efb90c",
  "models/cathedral_bell.glb": "2f09b6147f7e225e0ccaabb005b7ff80430584d2",
  "models/cathedral_tower.glb": "52d1438a85cead3783c6978fc51c57066ca27368",
  "models/coral_branch_orange.glb": "b05373f75dd8933dc09573c49b78c921a26927fd",
  "models/coral_branch_violet.glb": "2c1338a7fc39c1d1b52d3aaa336aae6a4351ec63",
  "models/diving_helmet.glb": "69e40cf0ddc1ecc1eacb342ebbaf69123edd980b",
  "models/glow_fish_teal.glb": "0b3332e4fdea818895f375cdf47136abc3e724cd",
  "models/glow_fish_violet.glb": "94adafa2c58c34e8e1fc0e12014c5fb6fe9f9459",
  "models/kelp_tall.glb": "31ed48ceb3744ef704cee81249c4498516cfde48",
  "models/manta.glb": "6593b8ce50a70cf03459faeefbca44853ff96fd2",
  "models/seagrass.glb": "c3a6dd177e83e167646fd716bcd65311a28e3b35",
  "models/seahorse.glb": "8db77f3da7c81e368e5b520637ab4f0e78c1a2c4",
  "models/ship_wheel.glb": "62e2f7ea23e2a510cd4a3b5f2395cf761f5b3cf8",
  "models/street_lamp.glb": "f93c012c0007180cb2a6e61ee4aafe8353585bd4",
  "models/submarine_wreck.glb": "03822f68d551904a4480bfab79c3e961c52912d3",
  "models/treasure_chest.glb": "29929342b7942e391d9b561a92b08c7a89f98c38",
  "npc-catalog.js": "a35521324649b736881427f7521f511edef40637",
  "story-system.js": "ad99722a173575915184cdc549f7e47d8beb03f6",
  "underwater-runtime.js": "8c594251efcb62563693f185d04dc3a8e59713e1"
};
const addons=['loaders/GLTFLoader.js','postprocessing/EffectComposer.js','postprocessing/RenderPass.js','postprocessing/UnrealBloomPass.js','postprocessing/ShaderPass.js','postprocessing/OutputPass.js'];
function blobHash(bytes){return createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');}
async function put(path,data){await mkdir(dirname(path),{recursive:true});await writeFile(path,data);}
function replaceOnce(s,a,b){if(s.split(a).length!==2)throw Error('Source anchor missing or duplicated: '+a);return s.replace(a,()=>b);}
async function vendorThree(target){
  const pkg=join(root,'node_modules','three');
  const pkgJson=JSON.parse(await readFile(join(pkg,'package.json'),'utf8'));
  if(pkgJson.version!=='0.160.0')throw Error('Original Three.js revision changed');
  const entries=['build/three.module.js',...addons.map(p=>'examples/jsm/'+p)];
  const graph=await trace({absWorkingDir:root,entryPoints:entries.map(p=>join(pkg,p)),bundle:true,platform:'browser',format:'esm',outdir:'trace-unused',metafile:true,write:false,logLevel:'silent'});
  for(const input of Object.keys(graph.metafile.inputs)){
    const source=resolve(root,input),name=relative(pkg,source);
    if(name.startsWith('..')||name.startsWith('/'))throw Error('Unexpected Three.js dependency '+input);
    const dest=join(target,'vendor','three',name);
    await mkdir(dirname(dest),{recursive:true});await copyFile(source,dest);
  }
}
export async function build({adapter,candidate,diagnostics}){
  await mkdir(candidate,{recursive:true});await mkdir(diagnostics,{recursive:true});
  const original=join(diagnostics,'original');await mkdir(original,{recursive:true});
  for(const [name,sha] of Object.entries(manifest)){
    const res=await fetch('https://raw.githubusercontent.com/mpaykin1/meta6/'+revision+'/underwater-world/'+name,{signal:AbortSignal.timeout(60000)});
    if(!res.ok)throw Error('Source HTTP '+res.status+': '+name);
    const data=Buffer.from(await res.arrayBuffer());
    if(blobHash(data)!==sha)throw Error('Source blob mismatch: '+name);
    await put(join(original,name),data);await put(join(candidate,name),data);
  }
  const fontFiles = ['cyrillic', 'latin-ext', 'latin'];
  const fontCss = await readFile(join(root, 'fonts/font.css'), 'utf8');
  let fontIndex = 0;
  const localFontCss = fontCss.replace(
    /url\(https:\/\/fonts\.gstatic\.com\/s\/pixelifysans\/[^)]+\)/g,
    () => `url(./${fontFiles[fontIndex++]}.woff2)`,
  );
  if (fontIndex !== fontFiles.length) throw Error('Pixelify Sans font sources changed');
  for (const target of [original, candidate]) {
    await vendorThree(target);
    await put(join(target, 'fonts/font.css'), localFontCss);
    for (const name of [...fontFiles.map(subset => `${subset}.woff2`), 'Pixelify-OFL.txt']) {
      await copyFile(join(root, 'fonts', name), join(target, 'fonts', name));
    }
  }
  const localize=s=>replaceOnce(replaceOnce(s,'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js','./vendor/three/build/three.module.js'),'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/','./vendor/three/examples/jsm/');
  let source = localize(await readFile(join(original, 'index.html'), 'utf8'));
  source = replaceOnce(source, '<link rel="preconnect" href="https://fonts.googleapis.com">\n', '');
  source = replaceOnce(source, '<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>\n', '');
  source = replaceOnce(source,
    '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Pixelify+Sans:wght@400..700&display=swap">',
    '<link rel="stylesheet" href="./fonts/font.css">');
  await writeFile(join(original,'index.html'),source);
  const {patchUnderwaterEntry,patchUnderwaterRuntime}=await import(pathToFileURL(adapter).href);
  for(const name of ['three-ascii.mjs','surface.mjs'])await put(join(candidate,'ra',name),await readFile(join(root,name)));
  await put(join(candidate,'ra/adapters/underwater-world.mjs'),await readFile(adapter));
  await writeFile(join(candidate,'index.html'),patchUnderwaterEntry(source,'./ra/adapters/underwater-world.mjs'));
  const runtime=await readFile(join(original,'underwater-runtime.js'),'utf8');
  await writeFile(join(candidate,'underwater-runtime.js'),patchUnderwaterRuntime(runtime));
}
export async function verify({ candidate, diagnostics }) {
  const types = {
    '.html': 'text/html; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.js': 'text/javascript; charset=utf-8',
    '.mjs': 'text/javascript; charset=utf-8',
    '.glb': 'model/gltf-binary',
    '.woff2': 'font/woff2',
  };
  const server = createServer(async (request, response) => {
    try {
      const url = new URL(request.url, 'http://127.0.0.1');
      const pathname = decodeURIComponent(url.pathname);
      const file = resolve(candidate, '.' + (pathname === '/' ? '/index.html' : pathname));
      const name = relative(candidate, file);
      const contentType = types[extname(file)];
      if (isAbsolute(name) || name.startsWith('..') || !contentType) {
        response.writeHead(404).end();
        return;
      }
      const body = await readFile(file);
      response.writeHead(200, { 'Content-Type': contentType }).end(body);
    } catch {
      response.writeHead(404).end();
    }
  });
  await new Promise((done, reject) => server.once('error', reject).listen(0, '127.0.0.1', done));

  const run = promisify(execFile);
  const address = `http://127.0.0.1:${server.address().port}/`;
  const smoke = join(root, 'diagnostics/check-underwater-smoke.mjs');
  try {
    for (const engine of ['chromium', 'webkit']) {
      const { stdout } = await run(process.execPath, [smoke, address, engine], { timeout: 90000 });
      await writeFile(join(diagnostics, `smoke-${engine}.json`), stdout);
    }
  } finally {
    await new Promise(done => server.close(done));
  }
  throw Error('T4 candidate only: matched visual, primitives, screen lock and performance gates pending');
}
