# Адаптер «Лучник в тумане». ADS = False — рекламы в игре нет по решению владельца.
READY = "()=>!!(window.__A&&__A.dragon&&document.getElementById('bPlay').onclick)"
START = "()=>{const m=document.getElementById('menu');if(!m.classList.contains('hide'))document.getElementById('bPlay').click()}"
STATE = """()=>{const{G,SAVE,dragon}=__A,h=dragon.head.matrixWorld.elements,s={...SAVE};return{progress:SAVE.coins*3+(G.hits||0)+(G.shotDown||0)+G.depth,lives:G.lives,dead:G.phase==='over',frozenKey:[h[12],h[13],h[14],G.rage,G.phase].map(x=>typeof x==='number'?+x.toFixed(3):x),save:JSON.stringify(s)}}"""
TUTORIAL = "()=>['lvl','hint','cap'].some(i=>{const e=document.getElementById(i);return e&&e.textContent.trim()&&e.checkVisibility({opacityProperty:true})})"
BOT_ON = """()=>{clearInterval(window.__bot);const c=document.getElementById('c'),ev=(t,x,y)=>c.dispatchEvent(new PointerEvent(t,{clientX:x,clientY:y,pointerId:1,bubbles:true,isPrimary:true,button:0,buttons:1}));let d=0;window.__bot=setInterval(()=>{const{dragon,camera,G}=__A;if(G.phase==='over')return;const v=dragon.head.position.clone();dragon.head.getWorldPosition(v);v.project(camera);if(v.z>1)return;const x=(v.x+1)/2*innerWidth,y=(1-v.y)/2*innerHeight;ev(d++%12?'pointermove':'pointerdown',x,y)},120)}"""
BOT_OFF = "()=>{clearInterval(window.__bot);const c=document.getElementById('c');c.dispatchEvent(new PointerEvent('pointerup',{pointerId:1,bubbles:true}))}"
DIE = "()=>__A.gameOver()"
ADS = False
REWARD_BTN, AGAIN_BTN, MENU_BTN, RESUME_BTN = '#bRevive', '#bRetry', '#bShop', '#shClose'
SENSITIVE, SENSITIVE_WHY, AUTH = False, 'Дракон ломает башни, крови и людей нет.', False
async def toggle_sound(q, click): await click('#bSnd')
