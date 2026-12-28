// Directed roof loops reuse the game's 4 ladders, 4 roofs and 3 actual sloped walks.
// In v17 exiting/acquiring a roof ladder can move 1.23m in one physics tick.
// Keep original authored climb/land poses; advance the root continuously instead.
const DCL={blend:null,loop:null,lastMode:'',passed:0};
function dcStart(R,to,mode,done){
 const from=H.p.slice(),length=dist6(from,to);DCL.blend={R,to:to.slice(),from,t:0,duration:Math.max(.12,length/2.1),done};
 PK.rope=R;PK.mode='districtMount';H.air=true;H.vx=H.vy=H.vz=0;PK.assist=null;PK.inh=[0,0,0];go('climb',.12);
}
MODES.districtMount=function(dt){const v=DCL.blend;if(!v)return;v.t+=dt;const t=Math.min(1,v.t/v.duration),k=t*t*(3-2*t);
 for(let n=0;n<3;n++)H.p[n]=mix(v.from[n],v.to[n],k);
 if(t>=1){DCL.blend=null;v.done()}
};
{const init=grabRope;grabRope=function(R,u){if(!SC.active||!R.streamTop)return init(R,u);
 ropeW(R);const q=ropeAt(R,u),face=R.face||0,to=[q[0]-Math.sin(face)*R.off,q[1]-2.02,q[2]-Math.cos(face)*R.off];
 // Do not manufacture a long-distance grab. Top mounts may span the supporting roof lip, never an entire gap.
 if(dist6(H.p,to)>(u>.93?1.48:1.08))return;
 dcStart(R,to,'approach',()=>{init(R,u);if(u<.35&&!DCL.loop)DCL.loop={first:R,bridge:false,t:DP.clock}})
}}
{const old=climbMove;climbMove=function(dt,up,J){const R=PK.rope;if(!SC.active||!R?.streamTop)return old(dt,up,J);
 const ex=R.exit;R.exit=null;try{old(dt,up,J)}finally{R.exit=ex}
 if(PK.mode==='climb'&&PK.u>=.999&&up>0&&ex){const target=ex();dcStart(R,target.p,'crest',()=>{PK.mode='run';H.air=false;PK.rope=null;PK.sup=target.s||null;PK.ropeCool=.35;R.done=true;if(R.districtId)DRT.cellMark(...R.districtId,'ladders',R.districtKey);go('land',.12)})}
 }}
{const h=heroTick;heroTick=function(dt){const v=h(dt);if(!SC.active||PK.rsp>=0){DCL.blend=null;DCL.loop=null;return v}
 if(DCL.loop){if(PK.mode==='run'&&PK.sup?.tag==='streamWalk')DCL.loop.bridge=true;
 if(DCL.lastMode==='climb'&&PK.mode==='run'&&H.p[1]<.1){
 const r=DCL.loop;const n=SC.tiles.get(scKey(...scCell(H.p[0],H.p[2])))?.ropes.find(R=>R.streamBottom&&dist6(R.streamBottom,H.p)<.30);
 const ok=!!(n&&n!==r.first&&r.bridge);
 DRT.note('R',ok,Math.max(.01,DP.clock-r.t));if(ok){DCL.passed++;if(n?.districtId)DRT.cellMark(...n.districtId,'roofs')}dpEvt(ok?'roof-loop':'roof-aborted',{reason:ok?'separate-ladders-and-bridge':'no-bridge-or-same-ladder'});DCL.loop=null
 }else if(DP.clock-DCL.loop.t>110){DRT.note('R',false,DP.clock-DCL.loop.t);DCL.loop=null}}
 DCL.lastMode=PK.mode;return v}}

