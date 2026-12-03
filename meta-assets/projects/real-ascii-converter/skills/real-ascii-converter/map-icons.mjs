// Rewrites only the two map marker renderers, never gameplay or terrain.
export function patchMapIcons(game){
 const a=game.indexOf('function drawMinimap() {');
 const b=game.indexOf('\n}\n\n/* -----------------------------------------------------------------------------\n   14 · Input',a);
 if(a<0||b<0)throw Error('Base minimap anchor missing');
 const base=String.raw`
const raMapCache=new Map(), raMapMarks=[];
let raMapFrame=0;
function raMapSprite(key,img,x,y,w,h){
 if(raMapCache.has(key))return raMapCache.get(key);
 if(!img||!w||!h)return null;
 const c=document.createElement('canvas');c.width=32;c.height=32;const g=c.getContext('2d');g.imageSmoothingEnabled=false;
 const s=30/Math.max(w,h);g.drawImage(img,x,y,w,h,(32-w*s)/2,(32-h*s)/2,w*s,h*s);
 raMapCache.set(key,c);return c;
}
function raMapModel(id){
 if(!id)return null;const key='model:'+id;if(raMapCache.has(key))return raMapCache.get(key);
 const def=ASHM(id);if(!def)return null;
 const p=[];for(const part of def.parts)part.grid.each((x,y,z,c)=>{if(c)p.push([x-z*.45,y+z*.24]);});if(!p.length)return null;
 let x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity;for(const [x,y] of p){x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y);}
 const c=document.createElement('canvas');c.width=c.height=32;const g=c.getContext('2d');g.fillStyle='white';const scale=28/Math.max(x1-x0+1,y1-y0+1);
 for(const [x,y] of p)g.fillRect(2+(x-x0)*scale,30-(y-y0+1)*scale,Math.max(1,scale),Math.max(1,scale));
 raMapCache.set(key,c);return c;
}
function raMapAtlasIcon(id){
 const key='icon:'+id;if(raMapCache.has(key))return raMapCache.get(key);const rows=AG.ICONS[id];if(!rows)return null;
 const c=document.createElement('canvas');c.width=c.height=32;const g=c.getContext('2d');g.fillStyle='white';rows.forEach((row,y)=>[...row].forEach((v,x)=>{if(v!==' '&&v!=='.'&&v!=='0')g.fillRect(2+x*3.5,2+y*3.5,3.5,3.5);}));raMapCache.set(key,c);return c;
}
const raMapShapes=new WeakMap();
function raMapShape(c){if(raMapShapes.has(c))return raMapShapes.get(c);const d=c.getContext('2d').getImageData(0,0,32,32).data;let x0=32,y0=32,x1=-1,y1=-1,n=0;const colors=new Set();for(let y=0;y<32;y++)for(let x=0;x<32;x++){const i=(y*32+x)*4;if(d[i+3]<128)continue;n++;x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);colors.add(d[i]+','+d[i+1]+','+d[i+2]);}const coverage=n/Math.max(1,(x1-x0+1)*(y1-y0+1));const result={pixels:n,coverage,colors:colors.size,rectangle:coverage>.97&&colors.size===1};raMapShapes.set(c,result);return result;}
function raMapMark(type,x,z,icon,size=4,color=null){
 const shape=icon?raMapShape(icon):null;raMapMarks.push({type,x,z,shape});if(!shape||!shape.pixels||shape.rectangle)return;
 const asciiMode=document.querySelector('[aria-label="Графика ASCII"]')?.getAttribute('aria-pressed')!=='false';
 mmCtx.save();mmCtx.imageSmoothingEnabled=false;mmCtx.shadowColor='#080a12';mmCtx.shadowBlur=2;
 const tint=asciiMode?'#f2f4ee':color;if(tint){const key='tint:'+type+':'+tint;let c=raMapCache.get(key);if(!c||c._source!==icon){c=document.createElement('canvas');c.width=c.height=32;const g=c.getContext('2d');g.drawImage(icon,0,0);g.globalCompositeOperation='source-in';g.fillStyle=tint;g.fillRect(0,0,32,32);c._source=icon;raMapCache.set(key,c);}icon=c;}
 mmCtx.drawImage(icon,x-size/2,z-size/2,size,size);mmCtx.restore();
}
function raMapHero(){const im=heroTex.image,w=im.width/6;raMapMark('hero',player.pos.x,player.pos.z,raMapSprite('hero:'+heroTex.uuid,im,w*4,0,w,im.height),5.5,'#fff');}
function raMapFoe(f){raMapMark('foe:'+f.type,f.segs[0].x,f.segs[0].z,raMapModel(f.type)||raMapModel(f.def.ashKind)||raMapAtlasIcon('skull'),f.def.boss?6:4,f.def.boss?'#df7aff':'#ff766b');}
function raMapQuest(name,x,z,frame){const im=sprU.uMap.value.image,w=im.width/8,h=im.height/4;raMapMark(name,x,z,raMapSprite('quest:'+frame,im,(frame%8)*w,Math.floor(frame/8)*h,w,h),5);}
function drawMinimap(){
 const c=hud.mm;if(c.width!==W*4||c.height!==D*4){c.width=W*4;c.height=D*4;}
 mmCtx.setTransform(4,0,0,4,0,0);mmCtx.imageSmoothingEnabled=false;mmCtx.drawImage(mmBase,0,0);raMapMarks.length=0;raMapFrame++;
 for(const L of loot){if(!L.alive)continue;const r=WEAPONS[L.id]?.meta?.cell;const icon=r?raMapSprite('weapon:'+L.id,weaponsTex.image,...r):null;raMapMark('weapon:'+L.id,L.x,L.z,icon,4.5,RAR[WEAPONS[L.id].rar].css);}
 for(const v of coins)if(v.alive){const im=coinTex.image;raMapMark('coin',v.x,v.z,raMapSprite('coin',im,0,0,im.width/4,im.height),3.5,'#ffd246');}
 for(const v of heartsP)if(v.alive){const im=heartTex.image;raMapMark('heart',v.x,v.z,raMapSprite('heart',im,0,0,im.width/3,im.height),4,'#ff6e5c');}
 if(G.all&&G.wardenDown)raMapMark('portal',world.ring.x,world.ring.z,raMapAtlasIcon('compass'),6,'#aaff9a');
 for(const f of foes)if(foeAlive(f)&&(f.def.boss||Math.hypot(f.segs[0].x-player.pos.x,f.segs[0].z-player.pos.z)<=16))raMapFoe(f);
 raMapHero();
 if(!c.dataset.raIcons){c.dataset.raIcons='true';c.tabIndex=0;c.removeAttribute('aria-hidden');c.setAttribute('role','button');c.setAttribute('aria-label','Карта');c.setAttribute('aria-expanded','false');c.style.pointerEvents='auto';const toggle=()=>{const open=c.getAttribute('aria-expanded')!=='true';c.setAttribute('aria-expanded',String(open));Object.assign(c.style,open?{position:'fixed',width:'min(76vw,76vh,480px)',height:'min(76vw,76vh,480px)',left:'50%',top:'50%',right:'auto',transform:'translate(-50%,-50%)',zIndex:'100'}:{position:'',width:'',height:'',left:'',top:'',right:'',transform:'',zIndex:''});};c.addEventListener('click',toggle);c.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();toggle();}else if(e.key==='Escape'&&c.getAttribute('aria-expanded')==='true')toggle();});}
 window.__raMapIcons=()=>({frame:raMapFrame,marks:raMapMarks.map(m=>({...m})),expanded:c.getAttribute('aria-expanded')==='true'});
}
`;
 // Quest sprite helper must live in the quest closure, where sprU is declared.
 const qhelper=base.match(/function raMapQuest\([^\n]+\n/)[0];
 game=game.slice(0,a)+base.replace(qhelper,'')+game.slice(b+2);
 const qa=game.indexOf('  // ---- smart map: once the tower is open, the corner map marks what matters');
 const qb=game.indexOf('  function progTick(dt) {',qa);
 if(qa<0||qb<0)throw Error('Quest map anchor missing');
 const quest=String.raw`
  const _mm = drawMinimap;
  drawMinimap = function () {
    _mm();
    if (!questOn() || !isOpen('o:pylon')) return;
    for(const s of STR)if(s.shown)raMapMark('structure:'+s.st.id,s.st.x,s.st.z,raMapModel(s.st.id),4.5);
    if(Q.planted)raMapMark('tree',T.A.x,T.A.z,raMapModel('dead_tree_a'),6,'#84e092');
    else if(Q.phase==='plant')raMapQuest('plant',T.A.x,T.A.z,5);
    if(Q.phase==='seed'&&Q.seed)raMapQuest('seed',Q.seed.x,Q.seed.z,5);
    if(Q.phase==='can'&&Q.can)raMapQuest('can',Q.can.x,Q.can.z,4);
    for(const g of Q.gifts)raMapQuest('gift:'+g.kind,g.x,g.z,g.kind==='flower'?24:31);
    const fp=freshPos();if(fp)raMapMark('objective',fp.x,fp.z,raMapModel(PG.fresh==='beacon'?'pylon':PG.fresh),6,'#ffe59a');
    for(const f of foes)if(foeAlive(f)&&!raMapMarks.some(m=>m.type==='foe:'+f.type&&m.x===f.segs[0].x&&m.z===f.segs[0].z))raMapFoe(f);
    raMapHero();
  };
`;
 return game.slice(0,qa)+qhelper+quest+game.slice(qb);
}
