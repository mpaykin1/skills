#!/usr/bin/env node
'use strict';
/** CPU-only bridge to the OFFICIAL Khronos gltf-validator npm package.
 * No substitute for Khronos validation, and no remote calls are made.
 * Never writes to or modifies the input asset.
 * Source: https://github.com/KhronosGroup/glTF-Validator (Apache-2.0).
 */
const fs = require('node:fs');
const path = require('node:path');
const packageVersion = '2.0.0-dev.3.10';
const args = process.argv.slice(2);
function option(key, fallback = '') {
  const index = args.indexOf(key);
  return index === -1 ? fallback : args[index + 1];
}
function fail(message, code=2) { console.error('[Khronos glTF-Validator]', message); process.exit(code); }
const input = option('--input');
if (!input || !fs.existsSync(input) || path.extname(input).toLowerCase() !== '.glb') {
  fail('An existing .glb input is required');
}
const file = path.resolve(input);
let packageDir = option('--package-dir') || process.env.GLTF_VALIDATOR_PACKAGE ||
  path.join(__dirname, '..', 'vendor', 'gltf-validator-node', 'node_modules', 'gltf-validator');
packageDir = path.resolve(packageDir);
const manifestPath = path.join(packageDir, 'package.json');
if (!fs.existsSync(manifestPath)) {
  fail('Official gltf-validator is missing. Run: python scripts/install_gltf_validator.py --install');
}
let validator;
try {
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  if (manifest.name !== 'gltf-validator' || manifest.version !== packageVersion) {
    fail(`Expected official gltf-validator ${packageVersion}; found ${manifest.name}@${manifest.version}`);
  }
  validator = require(packageDir);
  if (typeof validator.validateBytes !== 'function' ||
      typeof validator.supportedExtensions !== 'function') {
    fail('Package does not expose official validator APIs');
  }
} catch (e) { fail('Failed to load official gltf-validator package: ' + e.message); }
let bytes;
try {
  const stat = fs.statSync(file);
  if (stat.size < 20 || stat.size > 512 * 1024 * 1024) fail('GLB must be between 20 bytes and 512 MiB');
  bytes = fs.readFileSync(file);
  if (bytes.toString('ascii',0,4) !== 'glTF' || bytes.readUInt32LE(4) !== 2 ||
      bytes.readUInt32LE(8) !== bytes.length || bytes.readUInt32LE(16) !== 0x4e4f534a) {
    fail('Malformed GLB header / JSON chunk');
  }
} catch(e) { fail('Cannot read GLB: ' + e.message); }
async function main() {
  const report = await validator.validateBytes(new Uint8Array(bytes), {
    uri: path.basename(file), format: 'glb', writeTimestamp: false, maxIssues: 0,
  });
  if (!report || !report.issues) fail('Official validator returned no issue summary');
  const i = report.issues;
  const counts = ['numErrors','numWarnings','numInfos','numHints'];
  for (const key of counts) if (!Number.isInteger(i[key]) || i[key] < 0) {
    fail('Official validator returned malformed issue count: ' + key);
  }
  const jsonOffset = 20;
  const jsonSize = bytes.readUInt32LE(12);
  if (jsonSize > bytes.length - jsonOffset || jsonSize > 32 * 1024 * 1024) {
    fail('Malformed or oversized GLB JSON chunk');
  }
  const gltf = JSON.parse(bytes.subarray(jsonOffset, jsonOffset+jsonSize).toString('utf8'));
  // This game pipeline emits self-contained GLB, never a GLB that silently
  // references external images, buffers, remote URLs, or companion files.
  const externalResources = [
    ...(gltf.buffers || []).map(b => b.uri).filter(u => u && !u.startsWith('data:')),
    ...(gltf.images || []).map(im => im.uri).filter(u => u && !u.startsWith('data:')),
  ];
  const supports = new Set(validator.supportedExtensions());
  const unsupportedRequired = (gltf.extensionsRequired || []).filter(x => !supports.has(x));
  const messages = Array.isArray(i.messages) ? i.messages : [];
  const firstErrors = messages.filter(m => m.severity === 0).slice(0, 6)
    .map(m => ({code: m.code, message: m.message, pointer: m.pointer}));
  const strictWarnings = args.includes('--strict-warnings');
  const valid = i.numErrors === 0 && (!strictWarnings || i.numWarnings === 0)
    && unsupportedRequired.length === 0 && externalResources.length === 0;
  console.log(JSON.stringify({
    official: true, validator: String(validator.version()), valid,
    errors:i.numErrors, warnings:i.numWarnings, infos:i.numInfos, hints:i.numHints,
    unsupportedRequired, externalResources, firstErrors, asset: path.basename(file),
  }));
  if (!valid) process.exitCode = 3;
}
main().catch(e => fail('Official validation failed: ' + e.message));
