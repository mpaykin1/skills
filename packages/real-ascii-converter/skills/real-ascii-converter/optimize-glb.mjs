import { readFile, writeFile } from 'node:fs/promises';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { reorder } from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';

const [, , input, output] = process.argv;
if (!input || !output || !input.endsWith('.glb') || !output.endsWith('.glb')) {
  throw new Error('Usage: node optimize-glb.mjs INPUT.glb NEW_OUTPUT.glb');
}
await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
  'meshopt.decoder': MeshoptDecoder,
  'meshopt.encoder': MeshoptEncoder,
});
const bytes = await readFile(input);
const document = await io.readBinary(bytes);
await document.transform(reorder({ encoder: MeshoptEncoder, cleanup: false }));
// Reindex only. The output needs no new runtime decoder or quantization.
const candidate = await io.writeBinary(document);
await writeFile(output, candidate.byteLength <= bytes.byteLength ? candidate : bytes, { flag: 'wx' });
