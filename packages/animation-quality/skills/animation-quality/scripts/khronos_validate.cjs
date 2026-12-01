// Official Khronos API, self-contained GLB only; no remote resource reads.
const fs = require('node:fs');
const crypto = require('node:crypto');
const expected = '2.0.0-dev.3.10';
(async () => {
  const [file] = process.argv.slice(2);
  if (!file || process.argv.length !== 3) throw Error('usage: node khronos_validate.cjs file.glb');
  const v = require('gltf-validator');
  if (v.version() !== expected) throw Error('Unexpected validator version: '+v.version());
  const stat = fs.statSync(file);
  if (!stat.isFile() || stat.size > 256*1024*1024) throw Error('GLB file limit: 256 MiB');
  const bytes = fs.readFileSync(file);
  if (bytes.length < 20 || bytes.toString('ascii',0,4)!=='glTF') throw Error('Only GLB accepted');
  const report = await v.validateBytes(new Uint8Array(bytes), {format:'glb',maxIssues:0,writeTimestamp:false,externalResourceFunction: async () => {throw Error('External resource not allowed');}});
  const issues = report.issues;
  if (!issues || !Number.isInteger(issues.numErrors) || !Array.isArray(issues.messages)) throw Error('Invalid validation result');
  const unsupported = issues.messages.filter(x=>x.code==='UNSUPPORTED_EXTENSION'||x.code==='IO_ERROR');
  const ok=issues.numErrors===0 && !issues.truncated && unsupported.length===0;
  process.stdout.write(JSON.stringify({ok,sha256:crypto.createHash('sha256').update(bytes).digest('hex'),validator:v.version(),issues}));
  if(!ok) process.exitCode=2;
})().catch(e=>{console.error(String(e));process.exitCode=1;});
