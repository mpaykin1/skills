import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const referenceSha256 = '0fbe7dafab4df74eae51e0317a9e0afdf6826704b3a0a02b94a6d50d04bc8d5e';
const diagnostic = fileURLToPath(new URL(
  '../../meta-assets/projects/real-ascii-converter/skills/real-ascii-converter/diagnostics/check-ascii-look.cjs',
  import.meta.url,
));

async function main() {
  const [input, output] = process.argv.slice(2);
  if (!input || !output || process.argv.length !== 4) {
    throw new Error('Usage: node conveyor/bots/look-reference.mjs <reference.html> <output-directory>');
  }

  const html = await readFile(input);
  const actual = createHash('sha256').update(html).digest('hex');
  if (actual !== referenceSha256) {
    throw new Error(`Unexpected «Сумерки и пепел II» SHA-256: ${actual}`);
  }

  const scratch = await mkdtemp(join(tmpdir(), 'conveyor-look-'));
  try {
    const verified = join(scratch, 'ascii.html');
    // The published build omits the graphics toggle. Expose it only in the
    // temporary diagnostic copy so both renders use the same frozen scene.
    const source = html.toString('utf8');
    const toggle = 'var _P=!0,Zv=';
    if (source.split(toggle).length !== 2) throw new Error('Reference graphics toggle hook changed');
    await writeFile(verified, source.replace(toggle, 'var _P=!1,Zv='));
    const result = spawnSync(process.execPath, [diagnostic, verified, output], { stdio: 'inherit' });
    if (result.error) throw result.error;
    if (result.status !== 0) {
      throw new Error(`Reference diagnostic failed: ${result.signal ?? result.status}`);
    }
    await writeFile(join(output, 'reference-sha256.txt'), referenceSha256 + '\n');
  } finally {
    await rm(scratch, { recursive: true, force: true });
  }
}

main().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
