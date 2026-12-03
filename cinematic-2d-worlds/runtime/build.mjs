import { build } from "esbuild";
import { readFile, writeFile, readdir } from "node:fs/promises";
import { importLdtk } from "./scene-spec.mjs";
import { loadTerracePayload, wireTerracePreview } from "./terrace-wiring.mjs";

const read = path => readFile(new URL(path, import.meta.url), "utf8");
const scene = importLdtk(JSON.parse(await read("./street.ldtk.json")));
const skill = "../skills/cinematic-2d-worlds/";
const textures = Object.fromEntries(await Promise.all(
  ["tea-terrace", "relay-house", "night-market", "wet-paving"].map(async name => {
    const bytes = await readFile(new URL(`${skill}environment/assets/${name}.png`, import.meta.url));
    return [name, `data:image/png;base64,${bytes.toString("base64")}`];
  })
));
const fallback = await read("../skills/terrace-architecture/demo.html");
const terrace = await loadTerracePayload(scene);
// LOOK: every runtime/look/*.mjs is bundled automatically (sorted by name). Tasks add their own file, never edit a shared list.
const lookFiles = (await readdir(new URL("./look/", import.meta.url))).filter(f => /^[\w-]+\.mjs$/.test(f) && !f.endsWith(".test.mjs")).sort();
const lookModules = { name: "cinematic-look", setup(api) {
  api.onResolve({ filter: /^virtual:look$/ }, () => ({ path: "virtual:look", namespace: "look" }));
  api.onLoad({ filter: /.*/, namespace: "look" }, () => ({
    resolveDir: new URL("./look/", import.meta.url).pathname,
    loader: "js",
    contents: lookFiles.map((f, i) => `import m${i} from "./${f}";`).join("\n") + `\nexport default [${lookFiles.map((_, i) => "m" + i).join(",")}];`
  }));
} };
const result = await build({
  absWorkingDir: new URL(".", import.meta.url).pathname,
  entryPoints: ["preview.mjs"],
  bundle: true,
  minify: true,
  legalComments: "inline",
  platform: "browser",
  target: "es2022",
  format: "iife",
  plugins:[lookModules,{name:'meta-terrace-wiring',setup(api){api.onLoad({filter:/[\\/]runtime[\\/]preview\.mjs$/},async args=>({contents:wireTerracePreview(await readFile(args.path,'utf8')),loader:'js'}));}}],
  define: {
    CINEMATIC_SCENE: JSON.stringify(scene),
    CINEMATIC_TEXTURES: JSON.stringify(textures),
    CINEMATIC_TERRACE: JSON.stringify(terrace),
    CINEMATIC_FALLBACK: JSON.stringify(fallback)
  },
  write: false
});
const licenses = await Promise.all([
  ["Three.js", "../node_modules/three/LICENSE"],
  ["postprocessing", "../node_modules/postprocessing/LICENSE.md"],
  ["N8AO", "../node_modules/n8ao/LICENSE"]
].map(async ([name, path]) => `${name}\n${await read(path)}`));
const script = result.outputFiles[0].text.replace(/<\/script/gi, "<\\/script");
const html = (await read("./preview.template.html"))
  .replace("<!-- BUNDLE -->", () => `<script>${script}</script>`)
  .replace("<!-- LICENSES -->", () => `<!--\n${licenses.join("\n\n").replaceAll("-->", "-- >")}\n-->`);
for (const path of ["../cinematic.html", "../skills/cinematic-2d-worlds/demo.html"]) {
  await writeFile(new URL(path, import.meta.url), html);
}
