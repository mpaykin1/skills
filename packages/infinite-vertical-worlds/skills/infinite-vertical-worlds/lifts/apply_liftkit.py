import sys,re
from pathlib import Path
src=open(sys.argv[1]).read(); out=sys.argv[2]
def rep(old,new,count=1):
    global src
    n=src.count(old)
    assert n==count, (old[:80],n)
    src=src.replace(old,new)
rep("<title>Real ASCII 3D — Cascades / Moonlit Kingdom</title>","<title>Real ASCII 3D — Cascades + Lifts (IVW lift kit)</title>")
rep("Корабль спускается по водопадам.","Корабль спускается по водопадам, судоподъёмник поднимает его наверх, акведук и шлюз возвращают в начало.")
rep("front=i=>i===levels-1?lip(i)-8:lip(i),","front=i=>i===levels-1?lip(i)-14:lip(i),")
rep("const river=[],falls=[],rocks=[],spray=[],lanterns=[];",
"const river=[],falls=[],rocks=[],spray=[],lanterns=[];\n// IVW LIFT KIT corridors: canal (CX), ship-lift tower (LIFT_Z), people lift (13.2,-16.3). Decor never grows inside a mechanism.\nconst CX=-12,CANAL_Y=3,LIFT_Z=-146.5,LOCK_A=-12.6,LOCK_B=-7.2,LOCK_MID=-9.9;\nfunction blocked(x,z,r=0){return (Math.abs(x-CX)<2.8+r&&z<LOCK_B+1.5&&z>LIFT_Z-3)||(Math.abs(z-LIFT_Z)<4.5+r&&x>CX-3-r&&x<6+r)||(Math.abs(x-13.2)<2.4+r&&Math.abs(z+16.3)<2.6+r);}")
rep("function patch(x,z,y,w,d,seed){","function patch(x,z,y,w,d,seed){if(blocked(x,z,w*.5))return;")
rep("function arch(x,y,z,w,h,dep=1.1){","function arch(x,y,z,w,h,dep=1.1){if(blocked(x,z,w*.6))return;")
rep("function localTree(x,y,z,h){","function localTree(x,y,z,h){if(blocked(x,z,h*.45))return;")
rep("function ridgeRock(x,y,z,r,h,seed){","function ridgeRock(x,y,z,r,h,seed){if(blocked(x,z,r))return;")
rep("function broadTree(x,y,z,h,seed){","function broadTree(x,y,z,h,seed){if(blocked(x,z,h*.4))return;")
rep("let x=s*(sideX(z,i)+3.8),yy=shoreY(z,i,2);","let x=s*(sideX(z,i)+3.8),yy=shoreY(z,i,2);if(blocked(x,z,2))continue;")
rep("let x=side*(sideX(z,i)+3.8),yy=shoreY(z,i,2);","let x=side*(sideX(z,i)+3.8),yy=shoreY(z,i,2);if(blocked(x,z,2))continue;")
rep("quad([x,h,z],[xx,h2,z2],[xx2,h4,z2],[x2,h3,z],j===0?'grassLit':'grass');if(j===0){quad([x,y-3.8,z],[xx,y-3.8,z2],[xx,h2,z2],[x,h,z],'rockDark');}","if(!(i===0&&z>LOCK_A-1.6&&z<LOCK_B+.4&&Math.abs((x+x2)/2-CX)<4.6)){quad([x,h,z],[xx,h2,z2],[xx2,h4,z2],[x2,h3,z],j===0?'grassLit':'grass');if(j===0){quad([x,y-3.8,z],[xx,y-3.8,z2],[xx,h2,z2],[x,h,z],'rockDark');}}")
water = '--water' in sys.argv[3:]
manual = water or '--manual' in sys.argv[3:]
with_transport = manual or '--transport' in sys.argv[3:]
KIT=open(__import__('os').path.join(__import__('os').path.dirname(__file__),'liftkit.js')).read()
if with_transport:
    transport = Path(__file__).with_name('transport.mjs').read_text()
    for name in ['transportPosition', 'createTransport', 'lockGateCanOpen']:
        assert transport.count(f'export function {name}(') == 1
        transport = transport.replace(f'export function {name}(', f'function {name}(')
    substitutions = {
        'let c=t%17,cs=c<3?0:c<8.5?smooth((c-3)/5.5):c<11.5?1:1-smooth((c-11.5)/5.5),cageY=mix(CAGE_LO,CAGE_HI,cs);':
            'let cageY=cageRide(t).position[1];',
        'f:u=>[0,mix(YB,CANAL_Y,smooth(u)),LIFT_Z]':
            'f:u=>transportPosition(v=>[0,mix(YB,CANAL_Y,v),LIFT_Z],u)',
        'f:u=>[CX,mix(CANAL_Y,0,smooth(u)),LOCK_MID]':
            'f:u=>transportPosition(v=>[CX,mix(CANAL_Y,0,v),LOCK_MID],u)',
        'mix(CANAL_Y,YB,smooth((ST.pos-ROUTE.start[5]-5)/55))':
            'transportPosition(v=>mix(CANAL_Y,YB,v),(ST.pos-ROUTE.start[5]-5)/55)',
        'mix(0,CANAL_Y,smooth((s-6)/18))':
            'transportPosition(v=>mix(0,CANAL_Y,v),(s-6)/18)',
        ' return {cy,cw:CANAL_Y+YB-cy+2,lockY,gUp,gDown,spin:(cy-YB)/.5,cageY,cageSpin:(cageY-CAGE_LO)/.6};}':
            ' gUp=lockGateCanOpen(lockY,CANAL_Y,gDown)?gUp:0;\n gDown=lockGateCanOpen(lockY,0,gUp)?gDown:0;\n return {cy,cw:CANAL_Y+YB-cy+2,lockY,gUp,gDown,spin:(cy-YB)/.5,cageY,cageSpin:(cageY-CAGE_LO)/.6};}',
        'function mechParts(){':
            'const steamCage = steamCageMeshes(); mechStatic.push(...steamCage.housing);\nfunction mechParts(){',
        'function mechView(){let a=ST.seg,k=a.k,':
            'function mechView(){const steam=steamCageView();if(steam[0]>0)return steam;let a=ST.seg,k=a.k,',
        '[ropeM,[CAGE_X,CAGE_TOP,CAGE_Z],0,Math.max(.05,CAGE_TOP-(m.cageY+2.5))],[cageWheelM,[CAGE_X,CAGE_TOP,CAGE_Z-.6],m.cageSpin,1]':
            '[steamCage.slider,[CAGE_X,m.cageY,CAGE_Z],0,1]',
    }
    for old, new in substitutions.items():
        assert KIT.count(old) == 1
        KIT = KIT.replace(old, new)
    KIT = transport + '\n' + Path(__file__).with_name('cage-transport.js').read_text() + '\n' + KIT
    rep('if(!gl){legacyRenderer(c);return;}', 'if(!gl){fail(new Error("WebGL 2 unavailable"));return;}')
    rep('}catch(e){console.error(e);legacyRenderer(c)}', '}catch(e){fail(e)}')
if manual:
    module = Path(__file__).with_name('station-transport.mjs').read_text()
    module = module.removeprefix("import { createTransport } from './transport.mjs';").replace(
        'export function createStationTransport(', 'function createStationTransport(')
    controls = Path(__file__).with_name('cage-controls.js').read_text()
    if water:
        drive = Path(__file__).with_name('water-lift.mjs').read_text().split('\n', 1)[1]
        module += '\n' + drive.replace('export function ', 'function ')
        cage_factory = """createStationTransport({
    path: u => [CAGE_X, mix(CAGE_LO, CAGE_HI, u), CAGE_Z], duration: 5.5, capacity: 230
  }"""
        assert controls.count(cage_factory) == 1
        controls = controls.replace(cage_factory, """createWaterLift({
    lower: [CAGE_X, CAGE_LO, CAGE_Z], upper: [CAGE_X, CAGE_HI, CAGE_Z],
    duration: 12, capacity: 230, cageMass: 90, friction: 80,
    head: 10, flow: .14, efficiency: .72, drumRadius: .6, gearRatio: 3,
    reservePower: 15000, brakeForce: 12000, brakePower: 15000, brakeEnergy: 60000,
    brakeCoolingPower: 1500, enforceBrakeBudget: true
  }""")
    if water:
        controls = controls.replace('function showCageState(state) {',
            'function showCageState(state) {updateWaterDrive(state);')
        controls = controls.replace('[station, destination, riderStation, cargoStation].join',
            '[station, destination, riderStation, cargoStation, state.braking, state.driveScale === 0, state.reserve, waterDrive.flow, state.brakeCooling].join')
        controls = controls.replace("const status = station ?", "const status = !station && state.braking ? 'Торможение' : state.brakeCooling ? 'Тормоз остывает' : !station && state.brake && state.driveScale === 0 ? 'Лифт остановлен' : station ?")
        controls = controls.replace('cageButtons.travel.disabled = !station;',
            'cageButtons.travel.disabled = !station || state.brakeCooling || (!state.reserve && !waterDrive.flow);')
        controls += '\n' + Path(__file__).with_name('water-controls.js').read_text()
    lock = Path(__file__).with_name('lock-transport.mjs').read_text().split('\n', 1)[1]
    lock = lock.replace('export function createLockTransport(', 'function createLockTransport(')
    lock_controls = Path(__file__).with_name('lock-controls.js').read_text()
    caisson_controls = Path(__file__).with_name('caisson-controls.js').read_text()
    KIT = module + '\n' + controls + '\n' + lock + '\n' + lock_controls + '\n' + caisson_controls + '\n' + KIT
    KIT = KIT.replace('ST.boat=[a.p[0],a.p[1]+.08*Math.sin(ST.time*2.3),a.p[2]];',
                      'ST.boat=caissonState?caissonState.position:lockState?[CX,lockState.position,LOCK_MID]:[a.p[0],a.p[1]+.08*Math.sin(ST.time*2.3),a.p[2]];')
    KIT = KIT.replace('ST.roll=.055*Math.sin(ST.time*1.8);}',
                      'ST.roll=.055*Math.sin(ST.time*1.8);if(caissonState){ST.yaw=-Math.PI/2;ST.pitch=0;ST.roll=0;}}')
    KIT = KIT.replace('window.__ivwLift={ST,ROUTE,mech}', 'window.__ivwLift={ST,ROUTE,mech,boatMesh,sailMesh,caissonM,routeStep,routePose,caissonEscapeRoute,caissonEscapeMesh,caissonRiderPosition}')
    KIT = KIT.replace("box(-1.35,-1.15,0,.25,.8,6.3,'wood')", "box(-1.35,-1.15,0,.25,.65,6.3,'wood')")
    KIT = KIT.replace("box(0,-1.15,s*3.05,2.95,.8,.25,'gold')", "box(0,-1.15,s*3.05,2.95,.65,.25,'gold')")
    KIT = KIT.replace(' let lockY=k===0?', ' if(caissonState)cy=caissonState.position[1];\n let lockY=k===0?')
    KIT = KIT.replace(' gUp=lockGateCanOpen(lockY,CANAL_Y,gDown)?gUp:0;',
                      " if(lockState){lockY=lockState.position;gUp=manualGateOpening('upper');gDown=manualGateOpening('lower');}\n"
                      ' gUp=lockGateCanOpen(lockY,CANAL_Y,gDown)?gUp:0;')
    cage_html = Path(__file__).with_name('cage-controls.html').read_text()
    if water:
        cage_html = cage_html.replace('<button type="button" data-cage="close">',
            '<button type="button" data-cage="flow" disabled>Вода: вкл</button><button type="button" data-cage="reserve" disabled>Резерв: выкл</button><button type="button" data-cage="close">')
    rep('<script>(()=>{', cage_html + Path(__file__).with_name('lock-controls.html').read_text() + Path(__file__).with_name('caisson-controls.html').read_text() + '<script>(()=>{')
    KIT = KIT.replace('let cageY=cageRide(t).position[1];',
                      'let cageY=pilotedCagePosition(t);')
    KIT = KIT.replace('ell(0,.62,0', 'const cageRiderMesh=[];mesh=cageRiderMesh;ell(0,.62,0')
    KIT = KIT.replace('const steamCage = steamCageMeshes();',
                      'const cageCargoMesh=[];mesh=cageCargoMesh;buildCageCargo();mesh=mechStatic;buildCageLandings();'
                      'const caissonEscapeMesh=[];mesh=caissonEscapeMesh;buildCaissonEscapeRoute();mesh=mechStatic;mechStatic.push(...caissonEscapeMesh);'
                      'const steamCage = steamCageMeshes();')
    KIT = KIT.replace('[steamCage.slider,[CAGE_X,m.cageY,CAGE_Z],0,1]]',
                      '[steamCage.slider,[CAGE_X,m.cageY,CAGE_Z],0,1],...cageOccupantParts(m.cageY),...caissonRiderParts()]')
    KIT = KIT.replace('const steam=steamCageView();',
                      "if(caissonClimb){const rider=caissonRiderPosition();return [1,[-5,4,12],[rider[0],rider[1]+.8,rider[2]]];}if(!cagePanel.hidden){const state=manualCage?.snapshot();const focus=state?.riderTransfer?ladderRiderPosition(state.riderTransfer):(state??cageRide(ST.time)).position;return [1,[-13,7,-14],[focus[0],focus[1]+1,focus[2]]];}const steam=steamCageView();")
if water:
    rep('Cascades + Lifts (IVW lift kit)', 'Cascades — Water Lift')
    steam_parts = '[steamCage.slider,[CAGE_X,m.cageY,CAGE_Z],0,1]'
    assert KIT.count(steam_parts) == 1
    KIT = KIT.replace('mechStatic.push(...steamCage.housing);', """const waterWheelMesh=[];
mesh=waterWheelMesh;
wheel(.88,'gold');
for(let paddle=0;paddle<8;paddle++){
 const angle=paddle*Math.PI/4;
 const y=Math.sin(angle)*.88,z=Math.cos(angle)*.88;
 limb([-.36,y,z],[.36,y,z],.12,.12,'wood');
}
mesh=mechStatic;
""")
    KIT = KIT.replace('let m=mech(),S=SHEAVE_Y;', 'let m=mech(),S=SHEAVE_Y,drive=manualCage?.snapshot();')
    KIT = KIT.replace(steam_parts, """[ropeM,[CAGE_X,CAGE_TOP,CAGE_Z],0,Math.max(.05,CAGE_TOP-(m.cageY+2.5))],
 [cageWheelM,[CAGE_X,CAGE_TOP,CAGE_Z-.6],drive?.drumAngle??m.cageSpin,1],
 [waterWheelMesh,[CAGE_X-2.12,CAGE_LO+2.05,CAGE_Z],drive?.wheelAngle??m.cageSpin/3,1]""")
rep("mesh=staticMesh;\n\n// GRAPHICS NONREGRESSION","mesh=staticMesh;\n"+KIT+"\n// GRAPHICS NONREGRESSION")
# legacy route (lines path..transform, first occurrences)
lines=src.split('\n')
i=[k for k,l in enumerate(lines) if l.startswith('function path(s){')]
assert len(i)==2
a=i[0]; assert lines[a+1].startswith('let maxS') and lines[a+2].startswith('function advance') and lines[a+3].startswith('function transform')
lines[a:a+4]=["function advance(dt){time+=dt;ST.time=time;angle+=(desired-angle)*Math.min(1,dt*5);zoom+=(zoomTarget-zoom)*Math.min(1,dt*6);if(paused)return;routeStep(dt);journey=ST.pos;}",
"function transform(dt){routePose(dt);boat=ST.boat;yaw=ST.yaw;pitch=ST.pitch;roll=ST.roll;}"]
b=[k for k,l in enumerate(lines) if l.startswith('function path(s){')][0]
assert lines[b+1].startswith('let maxS') and lines[b+2].startswith('function advance') and lines[b+3].startswith('function transform')
lines[b:b+4]=["let boat=[0,0,-4],yaw=ST.yaw,pitch=0,roll=0;",
"function advance(dt){time+=dt;ST.time=time;angle+=(desired-angle)*Math.min(1,dt*5);zoom+=(zoomTarget-zoom)*Math.min(1,dt*6);if(paused)return;routeStep(dt);journey=ST.pos;}",
"function transform(dt){routePose(dt);boat=ST.boat;yaw=ST.yaw;pitch=ST.pitch;roll=ST.roll;}"]
src='\n'.join(lines)
if manual:
    rep('if(paused)return;routeStep(dt);journey=ST.pos;',
        'tickManualLock(dt);tickManualCaisson(dt);if(paused||!cagePanel.hidden||manualLock||manualCaisson)return;routeStep(dt);journey=ST.pos;', 2)
rep("if(e.code==='KeyR'){journey=0;done=false;paused=false;}","if(e.code==='KeyR'){ST.pos=0;ST.vel=0;journey=0;done=false;paused=false;}",2)
if manual:
    rep("if(e.code==='KeyR'){ST.pos=0;", "if(e.code==='KeyR'){closeLockPanel();closeCaissonPanel();ST.pos=0;",2)
rep("near=lev<5?","near=lev<5&&ST.seg.k===0?",2)
rep("1-clamp(journey/7,0,1)","(ST.lap?0:1-clamp(journey/7,0,1))",2)
LW="{let [lw,lo]=mechView();if(lw>0){let le=[p[0]+lo[0]*zoom,p[1]+lo[1]*zoom,p[2]+lo[2]*zoom],lt=[p[0],p[1]+1.6,p[2]];eye=eye.map((v,i)=>mix(v,le[i],lw));target=target.map((v,i)=>mix(v,lt[i],lw));}}"
if with_transport:
    LW="{let [lw,lo,focus]=mechView();if(lw>0){let lt=focus||[p[0],p[1]+1.6,p[2]],base=focus||p,le=base.map((v,i)=>v+lo[i]*zoom);eye=eye.map((v,i)=>mix(v,le[i],lw));target=target.map((v,i)=>mix(v,lt[i],lw));}}"
rep("let target=[p[0]*.55,p[1]+1.4-wide*5,p[2]+4.2];forward=","let target=[p[0]*.55,p[1]+1.4-wide*5,p[2]+4.2];"+LW+"forward=")
rep("p[2]+4.2];if(!camS)","p[2]+4.2];"+LW+"if(!camS)")
rep("drawMesh(heroMesh,p=>boatTransform([p[0]+.013*Math.sin(time*1.6)*Math.max(0,p[1]-.45),p[1],p[2]]),refl);",
"drawMesh(heroMesh,p=>boatTransform([p[0]+.013*Math.sin(time*1.6)*Math.max(0,p[1]-.45),p[1],p[2]]),refl);drawMesh(mechStatic,null,false);for(let [ms,off,spin,st] of mechParts()){let cs=Math.cos(spin),sn=Math.sin(spin);drawMesh(ms,p=>{let y=p[1]*st;return [p[0]+off[0],cs*y-sn*p[2]+off[1],sn*y+cs*p[2]+off[2]]},false);}")
if manual:
    rep("drawMesh(heroMesh,p=>boatTransform(", "if(!caissonRiderStation)drawMesh(heroMesh,p=>boatTransform(")
    rep("function boatDraw(){for(let j=0;j<3;j++){", "function boatDraw(){for(let j=0;j<3;j++){if(j===2&&caissonRiderStation)continue;")
rep("uniform float uTime,uYaw,uPitch,uRoll,uReflect,uReflectY;uniform int uMode;","uniform float uTime,uYaw,uPitch,uRoll,uReflect,uReflectY,uSpin,uStretch;uniform vec3 uLift;uniform int uMode;")
rep("if(uMode>0){if(uMode==2)","if(uMode==4){p.y*=uStretch;float cs=cos(uSpin),sn=sin(uSpin);p=vec3(p.x,cs*p.y-sn*p.z,sn*p.y+cs*p.z)+uLift;n=vec3(n.x,cs*n.y-sn*n.z,sn*n.y+cs*n.z);}else if(uMode>0){if(uMode==2)")
rep("else if(m==${M.foam})","else if(m==${M.waterLight}){float t=uTime,fl=sin(p.z*2.4-t*3.1+sin(p.x*3.1+t)*.7),rp=sin(p.x*5.3+p.z*1.7-t*2.2);rgb=mix(vec3(.08,.24,.37),vec3(.50,.80,.92),sat(.28+.22*fl+.14*rp+.25*rimLight));glyph=fl>.72?4.:fl>.25?3.:rp>.6?7.:h>.55?1.:0.;}\nelse if(m==${M.foam})")
rep("particleB=particles();","particleB=particles();const mechStaticB=batch(mechStatic),mechCache=new Map();for(let [ms] of mechParts())if(!mechCache.has(ms))mechCache.set(ms,batch(ms));function mechDraw(){for(let [ms,off,spin,st] of mechParts()){i(main,'uMode',4);v3(main,'uLift',off);f(main,'uSpin',spin);f(main,'uStretch',st);draw(mechCache.get(ms));}i(main,'uMode',0);}")
rep("for(let j=0;j<levels;j++)draw(districtB[j]);boatDraw();","for(let j=0;j<levels;j++)draw(districtB[j]);boatDraw();draw(mechStaticB);mechDraw();")
open(out,'w').write(src); print('ok',len(src))
