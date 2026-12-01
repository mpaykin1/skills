// Stage 9: source-preserving responsive layout and input lifecycle.
function once(s,a,b){const i=s.indexOf(a);if(i<0||s.indexOf(a,i+a.length)!==-1)throw Error('Stage 9 anchor changed: '+a.slice(0,100));return s.slice(0,i)+b+s.slice(i+a.length);}
export function adaptMobile(source){
 let s=source;
 s=once(s,'</style>\n\n<canvas id="c"','</style>\n<link rel="stylesheet" href="./mobile.css">\n\n<canvas id="c"');
 s=once(s,"  const hudBox = document.createElement('div');","  const hudBox = document.createElement('div'); hudBox.id='androidTreeHud';");
 s=once(s,"  const msgEl = document.createElement('div');","  const msgEl = document.createElement('div'); msgEl.id='androidTreeMsg';");
 s=once(s,"    const el = document.createElement('div');\n    el.setAttribute('role', 'status');","    const el = document.createElement('div'); el.id='androidTreeSay';\n    el.setAttribute('role', 'status');");
 s=once(s,"  const w = Math.max(1, innerWidth), h = Math.max(1, innerHeight);","  const w = Math.max(1, canvas.clientWidth || innerWidth), h = Math.max(1, canvas.clientHeight || innerHeight);");
 s=once(s,"if (e.clientX < innerWidth * 0.5 && touch.stickId === null)","if (e.clientX < canvas.clientWidth * 0.5 && touch.stickId === null)");
 s=once(s,"_ndc.set(aim.cx / innerWidth * 2 - 1, -(aim.cy / innerHeight) * 2 + 1);","_ndc.set(aim.cx / Math.max(1,canvas.clientWidth) * 2 - 1, -(aim.cy / Math.max(1,canvas.clientHeight)) * 2 + 1);");
 s=once(s,"return tmpE.z < 1 ? [(tmpE.x * 0.5 + 0.5) * innerWidth, (-tmpE.y * 0.5 + 0.5) * innerHeight] : null;","return tmpE.z < 1 ? [(tmpE.x * 0.5 + 0.5) * canvas.clientWidth, (-tmpE.y * 0.5 + 0.5) * canvas.clientHeight] : null;");
 s=once(s,"addEventListener('blur', () => { keys.clear(); onJumpRelease(); releaseAll(); mouseMask = 0; drag.active = false; });","addEventListener('blur', () => cancelMobileInput());");
 s=once(s,"canvas.addEventListener('pointercancel', endPointer);","canvas.addEventListener('pointercancel', endPointer);\ncanvas.addEventListener('lostpointercapture', e=>{if(e.pointerId===touch.stickId||e.pointerId===touch.camId)endPointer(e);else if(e.pointerType!=='touch'&&mouseMask!==0){mouseMask=0;drag.active=false;setAttack('mouse',false);if(!input.atk)cancelChargeInput();}});");
 s=once(s,"else if (e.pointerId === touch.camId) { touch.camId = null; rig.spin = clamp(drag.vy, -3, 3); rig.pspin = clamp(drag.vp, -1.5, 1.5); }","else if (e.pointerId === touch.camId) { touch.camId = null; rig.spin = e.type==='pointerup'?clamp(drag.vy,-3,3):0; rig.pspin = e.type==='pointerup'?clamp(drag.vp,-1.5,1.5):0; }");
 s=once(s,"else if (e.pointerType !== 'touch') mouseButtons(e.type === 'pointercancel' ? { buttons: 0, pointerId: e.pointerId } : e);","else if (e.pointerType !== 'touch') { mouseButtons(e.type === 'pointercancel' ? { buttons: 0, pointerId: e.pointerId } : e); if(e.type==='pointercancel'&&!input.atk)cancelChargeInput(); }");
 s=once(s,"jumpBtn.addEventListener('pointerdown', (e) => { e.preventDefault(); onJumpPress(); });\njumpBtn.addEventListener('pointerup', onJumpRelease);\njumpBtn.addEventListener('pointercancel', onJumpRelease);\njumpBtn.addEventListener('pointerleave', onJumpRelease);","let jumpPointer=null;\njumpBtn.addEventListener('pointerdown',e=>{e.preventDefault();if(G.state!=='play'||jumpPointer!==null)return;jumpPointer=e.pointerId;try{jumpBtn.setPointerCapture(e.pointerId)}catch{}onJumpPress();});\nfor(const ev of ['pointerup','pointercancel','lostpointercapture'])jumpBtn.addEventListener(ev,e=>{if(e.pointerId!==jumpPointer)return;jumpPointer=null;onJumpRelease();if(ev!=='pointerup')player.jumpBuf=0;});");
 s=once(s,"atkBtn.addEventListener('pointerdown', (e) => { e.preventDefault(); try { atkBtn.setPointerCapture(e.pointerId); } catch (err) { /* capture is optional */ } if (G.state === 'play') setAttack('touch', true); });\nfor (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) atkBtn.addEventListener(ev, () => setAttack('touch', false));","let attackPointer=null;\natkBtn.addEventListener('pointerdown',e=>{e.preventDefault();if(G.state!=='play'||attackPointer!==null)return;attackPointer=e.pointerId;try{atkBtn.setPointerCapture(e.pointerId)}catch{}setAttack('touch',true);});\nfor(const ev of ['pointerup','pointercancel','lostpointercapture'])atkBtn.addEventListener(ev,e=>{if(e.pointerId!==attackPointer)return;attackPointer=null;setAttack('touch',false);if(ev!=='pointerup'&&!input.atk)cancelChargeInput();});");
 s=once(s,"let padOk = !!navigator.getGamepads;",CANCEL+"\nlet padOk = !!navigator.getGamepads;");
 s=once(s,"G.state = 'paused'; releaseAll(); stopBeam(); renderArsenal();","G.state = 'paused'; cancelMobileInput(); renderArsenal();");
 s=once(s,"if (document.hidden) { if (G.state === 'play') setPaused(true);","if (document.hidden) { cancelMobileInput(); if (G.state === 'play') setPaused(true);");
 s=once(s,"  updateHUD(raw);\n  updateCombatHud(raw);","  if (IS_TOUCH) { const nextHidden=G.state!=='play'||TREE.on; if ($('touch').hidden!==nextHidden) { if(nextHidden)cancelMobileInput(); $('touch').hidden=nextHidden; } }\n  updateHUD(raw);\n  updateCombatHud(raw);");
 return s;
}
const CANCEL = [
"// Normal pointerup releases a charged shot; loss of input must not fire it.",
"function cancelChargeInput(){input.pressed=input.released=false;combat.buf=0;combat.charging=false;combat.charge=0;combat.flail.on=false;combat.flail.spin=0;stopBeam();}",
"function cancelMobileInput(){const captures=[[canvas,touch.stickId],[canvas,touch.camId],[jumpBtn,jumpPointer],[atkBtn,attackPointer]];touch.stickId=touch.camId=jumpPointer=attackPointer=null;touch.vx=touch.vy=0;$('stick').classList.remove('on');keys.clear();onJumpRelease();player.jumpBuf=0;releaseAll();cancelChargeInput();mouseMask=0;drag.active=false;drag.id=null;drag.vy=drag.vp=0;rig.spin=rig.pspin=0;for(const [el,id] of captures){if(id!==null)try{if(el.hasPointerCapture(id))el.releasePointerCapture(id)}catch{}}}",
"let androidPortrait=innerHeight>=innerWidth;",
"function androidViewportChanged(){const portrait=innerHeight>=innerWidth;if(portrait!==androidPortrait){androidPortrait=portrait;cancelMobileInput();}resize();}",
"addEventListener('orientationchange',()=>{cancelMobileInput();requestAnimationFrame(androidViewportChanged);});",
"addEventListener('resize',()=>{if((innerHeight>=innerWidth)!==androidPortrait){androidPortrait=innerHeight>=innerWidth;cancelMobileInput();}});",
"if(window.visualViewport)window.visualViewport.addEventListener('resize',()=>requestAnimationFrame(androidViewportChanged));"
].join('\n');
