// Загрузка скила в Node: те же файлы, что в браузере, в общий контекст.
import fs from 'node:fs'; import path from 'node:path'; import vm from 'node:vm'; import { fileURLToPath } from 'node:url';
const A = path.join(path.dirname(fileURLToPath(import.meta.url)), '../assets');
export const FILES = ['archsys.js', 'arch-core.js', 'arch-types.js', 'arch-mesh.js'];
export async function load(zmPath) { const ctx = { console, Math, module: undefined, self: undefined }; ctx.globalThis = ctx; vm.createContext(ctx);
  for (const f of FILES) vm.runInContext(fs.readFileSync(path.join(A, f), 'utf8').replace(/if \(typeof module[^\n]*/g, '') + `\n;globalThis.${{ 'archsys.js': 'ArchSys', 'arch-core.js': 'ArchForge', 'arch-mesh.js': 'ArchMesh', 'arch-types.js': '__t' }[f]} = typeof ${{ 'archsys.js': 'ArchSys', 'arch-core.js': 'ArchForge', 'arch-mesh.js': 'ArchMesh', 'arch-types.js': 'ArchForge' }[f]} !== 'undefined' ? ${{ 'archsys.js': 'ArchSys', 'arch-core.js': 'ArchForge', 'arch-mesh.js': 'ArchMesh', 'arch-types.js': 'ArchForge' }[f]} : undefined;`, ctx, { filename: f });
  if (zmPath) ctx.ArchMesh.zm = await import(zmPath); return ctx; }
