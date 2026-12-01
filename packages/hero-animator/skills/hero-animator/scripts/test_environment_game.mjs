// Current rich-world release gate, with the retained tree-only gate for historical files.
import fs from 'node:fs/promises';
const source=await fs.readFile(process.argv[2],'utf8');
if(source.includes('window.HERO_RICH_PACK='))await import('./test_populated_game.mjs');
else await import('./test_tree_only_environment.mjs');
