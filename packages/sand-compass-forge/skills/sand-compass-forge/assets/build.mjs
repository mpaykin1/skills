// сборка: один HTML, код в своей области видимости (функция-обёртка)
import fs from 'fs';
const d=new URL(process.env.SRC||'./engine/',import.meta.url).pathname;
const js=['core.js','gl.js','draw2d.js','world.js','game.js','main.js'].map(f=>`// ---- ${f} ----\n`+fs.readFileSync(d+f,'utf8')).join('\n');
const html=fs.readFileSync(d+'head.html','utf8')+'(()=>{\n'+js+'\n})();\n</script>\n</body></html>\n';
const out=process.argv[2]||'index.html';fs.writeFileSync(out,html);
const parts={};for(const f of ['head.html','core.js','gl.js','draw2d.js','world.js','game.js','main.js'])parts[f]=(fs.statSync(d+f).size/1024).toFixed(1)+' КБ';
console.log(out,(html.length/1024).toFixed(1)+' КБ',JSON.stringify(parts));
