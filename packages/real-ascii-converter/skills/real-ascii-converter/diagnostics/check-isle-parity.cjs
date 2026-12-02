const assert = require('node:assert/strict');
const { chromium } = require('playwright-core');
const origin = 'http://127.0.0.1:4193';
(async () => {
 const browser = await chromium.launch({executablePath:'/usr/bin/chromium',args:['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']});
 try {
  for (const file of ['original.html','converted.html']) {
   const page = await browser.newPage({viewport:{width:844,height:390}});
   const issues=[];
   await page.route(/^https?:/,r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort());
   page.on('pageerror', e=>issues.push(e.message));
   page.on('console',m=>{if(m.type()==='error')issues.push(m.text());});
   await page.goto(origin+'/'+file);
   await page.waitForFunction(()=>window.__isle?.G.state==='title'&&!document.getElementById('scrTitle').hidden,{},{timeout:60000});
   await page.keyboard.press('Enter');
   await page.getByRole('button',{name:'Пропустить заставку'}).click({timeout:30000});
   await page.getByRole('button',{name:'Меню',exact:true}).waitFor({timeout:60000});
   await page.waitForFunction(()=>__isle.player.onGround,{},{timeout:30000});
   const ground=await page.evaluate(()=>__isle.player.pos.y);
   await page.keyboard.down('Space');
   await page.waitForFunction(y=>__isle.player.pos.y>y+0.15,ground,{timeout:12000});
   await page.keyboard.up('Space');
   await page.waitForFunction(()=>__isle.player.onGround,{},{timeout:30000});
   const save=await page.evaluate(()=>JSON.parse(localStorage.getItem('ashtree.v1')));
   assert.equal(save.planted,false);
   await page.reload();
   await page.waitForFunction(()=>window.__isle?.G.state==='title'&&!document.getElementById('scrTitle').hidden,{},{timeout:60000});
   const persisted=await page.evaluate(()=>JSON.parse(localStorage.getItem('ashtree.v1')));
   assert.deepEqual(persisted,save);
   await page.evaluate(()=>{const key='ashtree.v1';const save=JSON.parse(localStorage.getItem(key));localStorage.setItem(key,JSON.stringify({...save,parrots:2}));});
   await page.keyboard.press('Enter');
   await page.getByRole('button',{name:'Пропустить заставку'}).click({timeout:30000});
   await page.getByRole('button',{name:'Меню',exact:true}).waitFor({timeout:60000});
   assert.equal(await page.evaluate(()=>__isle.TREE.Q.parrots),2);
   assert.deepEqual(issues,[]);
   console.log(JSON.stringify({file,jumpAndLanding:true,savePersisted:true,questStateRestored:true,issues}));
   await page.close();
  }
 } finally { await browser.close(); }
})().catch(error=>{console.error(error);process.exit(1);});
