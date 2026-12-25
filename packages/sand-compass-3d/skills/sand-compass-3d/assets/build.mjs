// сборка: один HTML, код в своей области видимости (асинхронная функция-обёртка), данные героя — текстом внутри
import fs from 'fs';
const d=new URL(process.env.SRC||'./engine/',import.meta.url).pathname,dd=new URL(process.env.DATA||'./data/',import.meta.url).pathname;
const F=['core.js','gl.js','fine.js','hero3d.js','beast3d.js','props3d.js','draw2d.js','world.js','game.js','main.js'];
const js=F.map(f=>`// ---- ${f} ----\n`+fs.readFileSync(d+f,'utf8')).join('\n');
const head=fs.readFileSync(d+'head.html','utf8').replace('@@HERO@@',fs.readFileSync(dd+'hero.json','utf8').trim()).replace('@@ANIM@@',fs.readFileSync(dd+'anim.json','utf8').trim());
const html=head+"(async()=>{'use strict';\n"+js+"\n})().catch(e=>{console.error(e);window.__err=(window.__err||0)+1});\n</script>\n</body></html>\n";
const out=process.argv[2]||'index.html';fs.writeFileSync(out,html);
const parts={};for(const f of ['head.html',...F])parts[f]=(fs.statSync(d+f).size/1024).toFixed(1);parts['data']=((fs.statSync(dd+'hero.json').size+fs.statSync(dd+'anim.json').size)/1024).toFixed(1);
console.log(out,(html.length/1024).toFixed(1)+' КБ',JSON.stringify(parts));
