'use strict';
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const {createHash} = require('node:crypto');
const {gzipSync} = require('node:zlib');

const read = name => fs.readFileSync(path.join(__dirname, name), 'utf8');
const original = read('source/Violet5-Atlas-Slim.html');
const hash = createHash('sha256').update(original).digest('hex');
if (hash !== '923fd4a9c92065529da927d20200dbf85cf90444d13b71d9fc7c5cfae3258a4b') {
  throw Error('The exact Violet5 Atlas Slim source is required');
}

const lines = original.split('\n');
const scripts = [];
const sandbox = vm.createContext({
  TextDecoder,
  document: {
    createElement: () => ({}),
    head: {appendChild: script => scripts.push(script.text)}
  }
});
vm.runInContext(lines[0].split('<script>')[1] + '\n' + lines[1], sandbox);
for (const line of lines.filter(line => line.startsWith('globalScript('))) {
  vm.runInContext(line, sandbox);
}
const forestSource = scripts.find(script => script.startsWith('const DATA=X_BAG.DATA;'));
const originalCodec = forestSource.match(/^function (?:XPath|unpackPaths)\(.*$/gm).join('\n');
const dataLine = lines.find(line => line.startsWith('const X_BAG='));
const data = JSON.parse(dataLine.slice('const X_BAG={"DATA":'.length, dataLine.indexOf('],"CFG"') + 1));
sandbox.entries = data.filter(e => /^Gnarled tree \d+$/.test(e.name));
const profiles = vm.runInContext(originalCodec + '\n' +
  'entries.map(e=>unpackPaths(XPath(e)).find(record=>record[0]==="generic"))', sandbox);
if (profiles.length < 5 || profiles.some(p => p[1].length !== 15)) throw Error('Unexpected donor profiles');
const payload = scripts[0] + '\n;const DONORS=' + JSON.stringify(profiles) + ';\n' +
  read('forest.js') + '\n' + read('scene.js');

const head = '<!doctype html><html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Violet · Переплетённый лес</title><style>html,body{margin:0;width:100%;height:100%;overflow:hidden;background:#100d21}canvas{display:block;width:100%;height:100%;touch-action:none;cursor:grab}canvas:active{cursor:grabbing}output{position:absolute;inset:2em;color:#eee;font:16px system-ui;pointer-events:none}</style><canvas aria-label="Переплетённый лес. Перетаскивание вращает камеру, прокрутка или жест щипка приближает, двойное нажатие выбирает точку осмотра."></canvas><output hidden></output>';
const safeScript = s => s.replace(/<\/script/gi, '<\\/script');
const packed = gzipSync(payload, {level:9}).toString('base64');
const compact = `(async()=>{const compressed=Uint8Array.from(atob('${packed}'),c=>c.charCodeAt(0));const stream=new Blob([compressed]).stream().pipeThrough(new DecompressionStream('gzip'));const script=document.createElement('script');window.VIOLET_COMPACT=true;script.text=await new Response(stream).text();document.head.append(script)})().catch(error=>{const output=document.querySelector('output');output.hidden=false;output.textContent=String(error);console.error(error)})`;
for (const [name, script] of [['HQ', payload], ['Compact', compact]]) {
  const html = head + '<script>' + safeScript(script) + '</script></html>\n';
  fs.writeFileSync(path.join(__dirname, 'Violet-Forest-' + name + '.html'), html);
  console.log(name, Buffer.byteLength(html));
}
