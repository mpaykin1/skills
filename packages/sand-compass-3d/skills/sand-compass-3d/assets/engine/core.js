'use strict';
// ===== Песчаный компас · ядро: математика, ввод, звук, цикл. Весь код в своей области видимости (iPhone: чужие t, P, g не мешают) =====
const QA=/[?&]qa/.test(location.search);
const $=id=>document.getElementById(id);
const cl=(v,a,b)=>v<a?a:v>b?b:v, mix=(a,b,t)=>a+(b-a)*t, ss=t=>{t=t<0?0:t>1?1:t;return t*t*(3-2*t)};
const damp=(a,b,k,dt)=>b+(a-b)*Math.exp(-k*dt);                       // инерция: тянется к цели, без рывков
const TAU=Math.PI*2;
let SEED=(Date.now()%100000)|0;                                       // каждый заход — свои раскладки (БЕЗ ПОВТОРОВ)
function rng(s){let x=s>>>0||1;return()=>{x^=x<<13;x>>>=0;x^=x>>17;x^=x<<5;x>>>=0;return x/4294967296}}
const hash=(a,b=0)=>{let h=Math.sin(a*127.1+b*311.7)*43758.5453;return h-Math.floor(h)};
// ---------- матрицы 4x4 (столбцы, как в GLSL) ----------
const M4={
 persp(f,a,n,fa){const t=1/Math.tan(f/2),r=1/(n-fa);return new Float32Array([t/a,0,0,0,0,t,0,0,0,0,(fa+n)*r,-1,0,0,2*fa*n*r,0])},
 look(e,c,u){let z=[e[0]-c[0],e[1]-c[1],e[2]-c[2]];let l=Math.hypot(...z);z=z.map(v=>v/l);let x=[u[1]*z[2]-u[2]*z[1],u[2]*z[0]-u[0]*z[2],u[0]*z[1]-u[1]*z[0]];l=Math.hypot(...x);x=x.map(v=>v/l);const y=[z[1]*x[2]-z[2]*x[1],z[2]*x[0]-z[0]*x[2],z[0]*x[1]-z[1]*x[0]];
  return new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-(x[0]*e[0]+x[1]*e[1]+x[2]*e[2]),-(y[0]*e[0]+y[1]*e[1]+y[2]*e[2]),-(z[0]*e[0]+z[1]*e[1]+z[2]*e[2]),1])},
 mul(a,b){const o=new Float32Array(16);for(let i=0;i<4;i++)for(let j=0;j<4;j++){let s=0;for(let k=0;k<4;k++)s+=a[k*4+j]*b[i*4+k];o[i*4+j]=s}return o},
 trs(p,ry=0,s=1,rz=0,rx=0){const cy=Math.cos(ry),sy=Math.sin(ry),cz=Math.cos(rz),sz=Math.sin(rz),cx=Math.cos(rx),sx=Math.sin(rx);
  // R = Ry*Rz*Rx
  const r=[cy*cz, sz, -sy*cz,  cy*-sz*cx+sy*sx, cz*cx, -sy*-sz*cx+cy*sx,  cy*-sz*-sx+sy*cx, cz*-sx, -sy*-sz*-sx+cy*cx];
  const S=Array.isArray(s)?s:[s,s,s];
  return new Float32Array([r[0]*S[0],r[1]*S[0],r[2]*S[0],0,r[3]*S[1],r[4]*S[1],r[5]*S[1],0,r[6]*S[2],r[7]*S[2],r[8]*S[2],0,p[0],p[1],p[2],1])},
 inv(m){const a=m,o=new Float32Array(16);const b00=a[0]*a[5]-a[1]*a[4],b01=a[0]*a[6]-a[2]*a[4],b02=a[0]*a[7]-a[3]*a[4],b03=a[1]*a[6]-a[2]*a[5],b04=a[1]*a[7]-a[3]*a[5],b05=a[2]*a[7]-a[3]*a[6],b06=a[8]*a[13]-a[9]*a[12],b07=a[8]*a[14]-a[10]*a[12],b08=a[8]*a[15]-a[11]*a[12],b09=a[9]*a[14]-a[10]*a[13],b10=a[9]*a[15]-a[11]*a[13],b11=a[10]*a[15]-a[11]*a[14];
  let d=b00*b11-b01*b10+b02*b09+b03*b08-b04*b07+b05*b06;if(!d)return o;d=1/d;
  o[0]=(a[5]*b11-a[6]*b10+a[7]*b09)*d;o[1]=(a[2]*b10-a[1]*b11-a[3]*b09)*d;o[2]=(a[13]*b05-a[14]*b04+a[15]*b03)*d;o[3]=(a[10]*b04-a[9]*b05-a[11]*b03)*d;
  o[4]=(a[6]*b08-a[4]*b11-a[7]*b07)*d;o[5]=(a[0]*b11-a[2]*b08+a[3]*b07)*d;o[6]=(a[14]*b02-a[12]*b05-a[15]*b01)*d;o[7]=(a[8]*b05-a[10]*b02+a[11]*b01)*d;
  o[8]=(a[4]*b10-a[5]*b08+a[7]*b06)*d;o[9]=(a[1]*b08-a[0]*b10-a[3]*b06)*d;o[10]=(a[12]*b04-a[13]*b02+a[15]*b00)*d;o[11]=(a[9]*b02-a[8]*b04-a[11]*b00)*d;
  o[12]=(a[5]*b07-a[4]*b09-a[6]*b06)*d;o[13]=(a[0]*b09-a[1]*b07+a[2]*b06)*d;o[14]=(a[13]*b01-a[12]*b03-a[14]*b00)*d;o[15]=(a[8]*b03-a[9]*b01+a[10]*b00)*d;return o}
};
// ---------- ввод: джойстик слева, кнопки справа, клавиатура ----------
const IN={x:0,y:0,hit:0,jump:0,dash:0,ring:0,any:0,keys:{},tapX:-1,tapY:-1,held:{}};
const angD=(a,b)=>{let d=a-b;while(d>Math.PI)d-=TAU;while(d<-Math.PI)d+=TAU;return d};
const press=(k)=>{IN[k]=1;IN.any=1;AUD.unlock()};
{const joy=$('joy'),knob=$('knob');let jid=null,jx=0,jy=0;
 const fx=$('fx');
 addEventListener('pointerdown',e=>{AUD.unlock();IN.any=1;if(e.target.closest('button,#menu'))return;
  IN.tapX=e.clientX;IN.tapY=e.clientY;
  if(e.clientX<innerWidth*.5&&jid===null){jid=e.pointerId;jx=e.clientX;jy=e.clientY;joy.style.left=jx+'px';joy.style.top=jy+'px';joy.classList.add('on');knob.style.transform='';}
 },{passive:true});
 addEventListener('pointermove',e=>{if(e.pointerId!==jid)return;let dx=e.clientX-jx,dy=e.clientY-jy;const l=Math.hypot(dx,dy),m=46;if(l>m){dx*=m/l;dy*=m/l}knob.style.transform=`translate(${dx}px,${dy}px)`;IN.x=dx/m;IN.y=dy/m},{passive:true});
 const up=e=>{if(e.pointerId!==jid)return;jid=null;IN.x=0;IN.y=0;joy.classList.remove('on')};
 addEventListener('pointerup',up);addEventListener('pointercancel',up);
 for(const[id,k]of[['bHit','hit'],['bJump','jump'],['bDash','dash'],['bRing','ring']]){const b=$(id);
  b.addEventListener('pointerdown',e=>{e.preventDefault();b.classList.add('dn');IN.held[k]=1;try{b.setPointerCapture(e.pointerId)}catch(_){}press(k)});
  for(const ev of['pointerup','pointercancel','lostpointercapture'])b.addEventListener(ev,()=>{b.classList.remove('dn');IN.held[k]=0})}
 const KM={KeyJ:'hit',KeyF:'hit',Enter:'hit',Space:'jump',KeyW:'jump',ArrowUp:'jump',KeyK:'dash',ShiftLeft:'dash',ShiftRight:'dash',KeyL:'dash',KeyE:'ring',KeyQ:'ring'};
 addEventListener('keydown',e=>{if(e.repeat)return;IN.keys[e.code]=1;AUD.unlock();IN.any=1;if(KM[e.code]){IN.held[KM[e.code]]=1;press(KM[e.code])}if(e.code==='Space')e.preventDefault()});
 addEventListener('keyup',e=>{IN.keys[e.code]=0;if(KM[e.code])IN.held[KM[e.code]]=0});
 addEventListener('blur',()=>{IN.keys={};IN.held={};IN.x=0;IN.y=0});                         // незалипающие клавиши
}
function inputX(){const k=IN.keys;let x=IN.x;if(k.KeyA||k.ArrowLeft)x-=1;if(k.KeyD||k.ArrowRight)x+=1;return cl(x,-1,1)}
function inputY(){const k=IN.keys;let y=IN.y;if(k.KeyS||k.ArrowDown)y+=1;if(k.KeyW||k.ArrowUp)y-=1;return cl(y,-1,1)}
// ---------- звук: только низкие и средние, без высоких; гармоничные громче, диссонанс тише ----------
const AUD={ctx:null,on:true,master:null,lp:null,mus:null,unlocked:false,
 unlock(){if(this.unlocked&&this.ctx&&this.ctx.state==='running')return;try{
   if(!this.ctx){const C=window.AudioContext||window.webkitAudioContext;if(!C)return;this.ctx=new C();const c=this.ctx;
    this.master=c.createGain();this.master.gain.value=this.on?.9:0;
    this.lp=c.createBiquadFilter();this.lp.type='lowpass';this.lp.frequency.value=2200;this.lp.Q.value=.3;   // крышка: ничего выше 2,2 кГц
    const comp=c.createDynamicsCompressor();comp.threshold.value=-14;comp.ratio.value=4;
    this.master.connect(this.lp);this.lp.connect(comp);comp.connect(c.destination);
    const b=c.createBuffer(1,c.sampleRate*1.5,c.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;this.noise=b;
    this.musicStart()}
   if(this.ctx.state!=='running')this.ctx.resume();
   const o=this.ctx.createBufferSource();o.buffer=this.ctx.createBuffer(1,1,22050);o.connect(this.ctx.destination);o.start(0);   // iPhone: пустой звук в касании
   this.unlocked=true}catch(e){}},
 toggle(){this.on=!this.on;if(this.master)this.master.gain.setTargetAtTime(this.on?.9:0,this.ctx.currentTime,.05)},
 env(g,t,a,peak,dec){g.gain.setValueAtTime(0.0001,t);g.gain.linearRampToValueAtTime(peak,t+a);g.gain.exponentialRampToValueAtTime(0.0001,t+a+dec)},
 thump(f0=110,f1=38,dur=.35,vol=.8){const c=this.ctx;if(!c)return;const t=c.currentTime,o=c.createOscillator(),g=c.createGain();o.type='sine';o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(f1,t+dur);this.env(g,t,.005,vol,dur);o.connect(g);g.connect(this.master);o.start(t);o.stop(t+dur+.05)},
 noiseHit(cut=600,dur=.25,vol=.5,q=.7,sweep=0){const c=this.ctx;if(!c)return;const t=c.currentTime,s=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();s.buffer=this.noise;s.playbackRate.value=.6+Math.random()*.5;
  f.type='lowpass';f.frequency.setValueAtTime(cut,t);if(sweep)f.frequency.exponentialRampToValueAtTime(Math.max(60,cut*sweep),t+dur);f.Q.value=q;this.env(g,t,.004,vol,dur);s.connect(f);f.connect(g);g.connect(this.master);s.start(t,Math.random());s.stop(t+dur+.05)},
 // набор: каждый удар звучит по-своему (фоли: стук, скрип, шорох + низ)
 punch(){const v=Math.random();this.thump(140+v*60,45,.18,.7);this.noiseHit(380+v*300,.09,.55,1.6)},
 heavy(){this.thump(90,30,.5,1);this.noiseHit(260,.35,.6,.8,.4)},
 whoosh(){this.noiseHit(900,.22,.28,.5,.25)},
 rock(){this.thump(70+Math.random()*30,28,.7,.9);this.noiseHit(320,.5,.5,.6,.3);setTimeout(()=>this.noiseHit(500,.12,.25,2),90)},
 creak(){const c=this.ctx;if(!c)return;const t=c.currentTime,o=c.createOscillator(),f=c.createBiquadFilter(),g=c.createGain();o.type='sawtooth';o.frequency.setValueAtTime(70+Math.random()*30,t);o.frequency.linearRampToValueAtTime(55,t+.6);f.type='lowpass';f.frequency.value=500;this.env(g,t,.05,.16,.6);o.connect(f);f.connect(g);g.connect(this.master);o.start(t);o.stop(t+.7)},
 tapeStop(){const c=this.ctx;if(!c)return;const t=c.currentTime,o=c.createOscillator(),g=c.createGain();o.type='triangle';o.frequency.setValueAtTime(220,t);o.frequency.exponentialRampToValueAtTime(30,t+.6);this.env(g,t,.01,.35,.6);o.connect(g);g.connect(this.master);o.start(t);o.stop(t+.7)},
 chime(){const c=this.ctx;if(!c)return;const t=c.currentTime;[196,247,294,392].forEach((f,i)=>{const o=c.createOscillator(),g=c.createGain();o.type='sine';o.frequency.value=f;this.env(g,t+i*.07,.02,.16,1.6);o.connect(g);g.connect(this.master);o.start(t+i*.07);o.stop(t+i*.07+1.8)})},
 hurt(){this.thump(60,25,.45,.8);this.noiseHit(200,.3,.4,.6)},
 // музыка: низкий хорал, аккорды меняются, напряжение растёт по фазам боя
 musicStart(){const c=this.ctx;this.mus=c.createGain();this.mus.gain.value=.0;this.mus.connect(this.master);const f=c.createBiquadFilter();f.type='lowpass';f.frequency.value=700;f.connect(this.mus);this.musF=f;
  this.vo=[];for(let i=0;i<4;i++){const o=c.createOscillator(),g=c.createGain();o.type=i<2?'sawtooth':'triangle';o.detune.value=(i-1.5)*6;g.gain.value=i<2?.05:.09;o.connect(g);g.connect(f);o.start();this.vo.push(o)}
  this.bass=c.createOscillator();const bg=c.createGain();this.bass.type='sine';bg.gain.value=.22;this.bass.connect(bg);bg.connect(this.mus);this.bass.start();this.bassG=bg;
  this.mus.gain.setTargetAtTime(.5,c.currentTime,2);this.chord=0;this.nextChord=c.currentTime},
 // Ре-минор-дорийский ход, по тяжести фазы
 CH:[[50,57,62,65],[46,53,58,62],[48,55,60,64],[45,52,57,61],[43,50,55,59],[41,48,53,57]],
 musicTick(tension){const c=this.ctx;if(!c||!this.vo)return;const t=c.currentTime;
  if(t>=this.nextChord){const seq=tension>1.5?[0,3,1,4,0,5]:tension>.5?[0,1,2,1]:[0,2,1,2];this.chord=(this.chord+1)%seq.length;const ch=this.CH[seq[this.chord]];
   this.vo.forEach((o,i)=>o.frequency.setTargetAtTime(440*Math.pow(2,(ch[i]-69)/12)/(i<2?2:1),t,.25));this.bass.frequency.setTargetAtTime(440*Math.pow(2,(ch[0]-12-69)/12),t,.1);
   this.nextChord=t+(tension>1.5?2:tension>.5?3:4.5)}
  this.musF.frequency.setTargetAtTime(500+tension*300,t,.5);
  const pulse=tension>.5?(.16+.12*Math.max(0,Math.sin(t*Math.PI*(1+tension)))):.18;this.bassG.gain.setTargetAtTime(pulse,t,.05)}
};
