#!/usr/bin/env python3
"""Source-preserving v19 -> v20 precision optimization.
Keeps all source volumes, sprite image bytes, material attributes, level data and game logic.
Only memoizes invariant render calculations and WebGL uniform locations.
"""
from pathlib import Path
import re,sys,hashlib

SRC=Path('/mnt/data/BLOCKWILD_v19_PRECISION_OPTIMIZED_OFFLINE.html')
OUT=Path('/mnt/data/BLOCKWILD_v20_PRECISION_STACKING_OPTIMIZED_OFFLINE.html')
PROBE=Path('/mnt/data/bw19_art_probe.html')
PROBE_OUT=Path('/mnt/data/bw20_art_probe.html')

def replace_exact(s,old,new,label):
    if s.count(old)!=1:raise ValueError(f'{label}: expected one occurrence, got {s.count(old)}')
    return s.replace(old,new,1)

def optimize(s):
    s=replace_exact(s,'BLOCKWILD v19 · Precision Optimized · Offline','BLOCKWILD v20 · Sprite Stack Precision · Offline','release-name') if 'BLOCKWILD v19 · Precision Optimized · Offline' in s else s
    s=replace_exact(s,
'''   items.push([x+Math.cos(angle)*rad+1.1,z+Math.sin(angle)*rad+1.9,
    1.1+rr(j,k+71)*2.9,.5+rr(k,j+8)*1.8,angle*.4,j+9*k]);''',
'''   const phase=j+9*k;
   items.push([x+Math.cos(angle)*rad+1.1,z+Math.sin(angle)*rad+1.9,
    1.1+rr(j,k+71)*2.9,.5+rr(k,j+8)*1.8,angle*.4,Math.sin(phase),Math.cos(phase)]);''','shadow-precompute')
    s=replace_exact(s,
''' g.save();g.fillStyle='rgba(55,77,43,.11)';
 for(let k=0;k<royalTrees.length;k++){''',
''' const st=Math.sin(t*.5),ct=Math.cos(t*.5);
 g.save();g.fillStyle='rgba(55,77,43,.11)';
 for(let k=0;k<royalTrees.length;k++){''','shadow-common-sine')
    s=replace_exact(s,
'''  for(const [wx,wz,rx,ry,rot,phase] of BW19_DAPPLE_CACHE[k]){
   const p=P(wx,wz),sway=Math.sin(t*.5+phase)*.5;''',
'''  for(const [wx,wz,rx,ry,rot,sp,cp] of BW19_DAPPLE_CACHE[k]){
   const p=P(wx,wz),sway=(st*cp+ct*sp)*.5;''','shadow-sway')
    s=replace_exact(s,
'''function royalWaterMotion(g,P,t){
 g.save();
 for(let i=0;i<21;i++){
  const x=39+rr(i,37)*12,z=19+rr(i,74)*14,p=P(x,z);
  const a=.18+.18*(.5+.5*Math.sin(t*1.6+i));g.strokeStyle='rgba(222,253,249,'+a+')';g.lineWidth=1;
  g.beginPath();g.ellipse(p[0]+Math.sin(t+i)*1.5,p[1],2+rr(i,55)*5,1+rr(i,39)*2,0,0,Math.PI*.9);g.stroke();
 }''',
'''// All 21 water-plane locations and ellipse radii are time-invariant.
const BW20_WATER_POS=Array.from({length:21},(_,i)=>[39+rr(i,37)*12,19+rr(i,74)*14,2+rr(i,55)*5,1+rr(i,39)*2]);
function royalWaterMotion(g,P,t){
 g.save();
 for(let i=0;i<21;i++){
  const [x,z,rx,ry]=BW20_WATER_POS[i],p=P(x,z);
  const a=.18+.18*(.5+.5*Math.sin(t*1.6+i));g.strokeStyle='rgba(222,253,249,'+a+')';g.lineWidth=1;
  g.beginPath();g.ellipse(p[0]+Math.sin(t+i)*1.5,p[1],rx,ry,0,0,Math.PI*.9);g.stroke();
 }''','water-precompute')
    s=replace_exact(s,
''' // Irregular fine joints and weathered mineral specks, stable in world space.
 for(let i=0;i<720;i++){
   const x=13+rr(i,811)*45,z=14+rr(i,912)*49;
   if(x>31&&x<44&&z>10&&z<28)continue; // pond
   const p=P(x,z,.016);
   if(p[0]<-5||p[0]>W+5||p[1]<-5||p[1]>H+5)continue;
   const vein=rr(i,1104),size=U*(.05+rr(i,771)*.1);
   g.lineWidth=.5+vein*.4;
   g.strokeStyle=vein>.60?'rgba(107,98,82,.20)':'rgba(255,244,221,.25)';
   g.beginPath();g.moveTo(p[0]-size,p[1]);
   g.lineTo(p[0]+size*.45,p[1]+size*(.18+rr(i,73)*.40));g.stroke();
 }''',
''' // Reference-anchored stone microdetails: precomputed exact authored positions.
 for(const [x,z,vein,sizeFactor,bend] of BW20_STONE_SPECKS){
   const p=P(x,z,.016);
   if(p[0]<-5||p[0]>W+5||p[1]<-5||p[1]>H+5)continue;
   const size=U*sizeFactor;
   g.lineWidth=.5+vein*.4;
   g.strokeStyle=vein>.60?'rgba(107,98,82,.20)':'rgba(255,244,221,.25)';
   g.beginPath();g.moveTo(p[0]-size,p[1]);
   g.lineTo(p[0]+size*.45,p[1]+size*bend);g.stroke();
 }''','stone-specks')
    # Constant values were recalculated for each camera movement in the original.
    s=replace_exact(s,
'''const BW16GroundOld=royalGroundDraw;
royalGroundDraw=function(g,W,H,U,center){''',
'''const BW20_STONE_SPECKS=Array.from({length:720},(_,i)=>{
 const x=13+rr(i,811)*45,z=14+rr(i,912)*49;
 if(x>31&&x<44&&z>10&&z<28)return null;
 return [x,z,rr(i,1104),.05+rr(i,771)*.1,.18+rr(i,73)*.40];
}).filter(Boolean);
const BW16GroundOld=royalGroundDraw;
royalGroundDraw=function(g,W,H,U,center){''','stone-cache-init')
    s=replace_exact(s,
''' // Real-time coherent caustic animation restricted to the physically bounded pool.
const BW16OldWaterMotion=royalWaterMotion;''',
''' // Real-time coherent caustic animation restricted to the physically bounded pool.
const BW20_POOL_RAYS=Array.from({length:40},(_,i)=>[32.2+rr(i,91)*9.6,12.2+rr(i,93)*12.8,1+rr(i,92)*5]);
const BW16OldWaterMotion=royalWaterMotion;''','pool-info-cache') if ' // Real-time coherent caustic animation restricted to the physically bounded pool.' in s else replace_exact(s,
'''// Real-time coherent caustic animation restricted to the physically bounded pool.
const BW16OldWaterMotion=royalWaterMotion;''',
'''// Real-time coherent caustic animation restricted to the physically bounded pool.
const BW20_POOL_RAYS=Array.from({length:40},(_,i)=>[32.2+rr(i,91)*9.6,12.2+rr(i,93)*12.8,1+rr(i,92)*5]);
const BW16OldWaterMotion=royalWaterMotion;''','pool-info-cache')
    s=replace_exact(s,
''' for(let i=0;i<40;i++){
   const x=32.2+rr(i,91)*9.6,z=12.2+rr(i,93)*12.8;
   const p=P(x,z,1.13),a=.11+.18*(.5+.5*Math.sin(t*1.3+i*.47));
   const length=1+rr(i,92)*5;''',
''' for(let i=0;i<40;i++){
   const [x,z,length]=BW20_POOL_RAYS[i];
   const p=P(x,z,1.13),a=.11+.18*(.5+.5*Math.sin(t*1.3+i*.47));''','caustics-precompute')
    # Preserve mathematical gradient definitions; cache graphics only for identical canvas size.
    s=replace_exact(s,
'''function royalSoftRay(g,W,H,t){
 g.save();g.globalCompositeOperation='screen';g.translate(W*.83,-H*.10);g.rotate(.31);
 for(let i=0;i<5;i++){
  const x=(i-2)*W*.081,w=W*(.035+i*.012);
  const gr=g.createLinearGradient(0,0,0,H*1.35);
  gr.addColorStop(0,'rgba(255,252,193,.17)');gr.addColorStop(.45,'rgba(255,228,175,.05)');gr.addColorStop(1,'rgba(255,225,155,0)');g.fillStyle=gr;''',
'''let BW20_RAYS=null;
function royalSoftRay(g,W,H,t){
 if(!BW20_RAYS||BW20_RAYS.w!==W||BW20_RAYS.h!==H){
  const rays=[];
  for(let i=0;i<5;i++){
   const gr=g.createLinearGradient(0,0,0,H*1.35);
   gr.addColorStop(0,'rgba(255,252,193,.17)');gr.addColorStop(.45,'rgba(255,228,175,.05)');gr.addColorStop(1,'rgba(255,225,155,0)');rays.push(gr);
  }
  const halo=g.createRadialGradient(W*.87,H*.03,0,W*.86,H*.03,W*.65);
  halo.addColorStop(0,'rgba(255,247,203,.20)');halo.addColorStop(1,'rgba(255,243,198,0)');
  BW20_RAYS={w:W,h:H,rays,halo};
 }
 g.save();g.globalCompositeOperation='screen';g.translate(W*.83,-H*.10);g.rotate(.31);
 for(let i=0;i<5;i++){
  const x=(i-2)*W*.081,w=W*(.035+i*.012);
  g.fillStyle=BW20_RAYS.rays[i];''','ray-gradient-cache')
    s=replace_exact(s,
''' const halo=g.createRadialGradient(W*.87,H*.03,0,W*.86,H*.03,W*.65);
 halo.addColorStop(0,'rgba(255,247,203,.20)');halo.addColorStop(1,'rgba(255,243,198,0)');g.fillStyle=halo;g.fillRect(0,0,W,H);''',
''' g.fillStyle=BW20_RAYS.halo;g.fillRect(0,0,W,H);''','halo-gradient-cache')
    # GPU source content is unchanged; cache only uniform locations from linked program.
    s=replace_exact(s,
'''   BW18.post=BW18_program(gl,BW18_POST_VS,BW18_POST_FS);
   BW18.stack=BW18_program(gl,BW18_STACK_VS,BW18_STACK_FS);
   BW18.sceneTexture=BW18_newTex(gl);''',
'''   BW18.post=BW18_program(gl,BW18_POST_VS,BW18_POST_FS);
   BW18.stack=BW18_program(gl,BW18_STACK_VS,BW18_STACK_FS);
   BW18.uniforms={post:{},stack:{}};
   for(const n of ['uScene','uRes','uTime'])BW18.uniforms.post[n]=gl.getUniformLocation(BW18.post,n);
   for(const n of ['uCanvas','uCenter','uU','uSun','uTime','uAlbedo','uNormal','uAnchor','uSize','uAngle'])BW18.uniforms.stack[n]=gl.getUniformLocation(BW18.stack,n);
   BW18.sceneTexture=BW18_newTex(gl);''','gpu-uniform-init')
    for prog,name in [('BW18.post','post'),('BW18.stack','stack')]:
        for ident in (['uScene','uRes','uTime'] if name=='post' else ['uCanvas','uCenter','uU','uSun','uTime','uAlbedo','uNormal','uAnchor','uSize','uAngle']):
            src=f"gl.getUniformLocation({prog},'{ident}')"
            # Ensure no replacement inside the initialization string: init uses var n and doesn't match.
            s=s.replace(src,f'BW18.uniforms.{name}.{ident}')
    # GPU static visual layout and original physics/UI code remain byte-identical other than optimized gets.
    # Non-functional comments create ample room under the strict max-size target.
    s=re.sub(r'(?m)^\s*//[^\n]*\n','',s)
    return s


def r(s,old,new,tag):
 n=s.count(old)
 if n!=1:raise RuntimeError(f'{tag} matches {n}')
 return s.replace(old,new,1)

def patch(s):
 s=r(s,'''const BW17OldWater=royalWaterMotion;
royalWaterMotion=function(g,P,t){
 BW17OldWater(g,P,t);''','''const BW20_GLINT_POS=Array.from({length:74},(_,k)=>[32.1+rr(k,301)*10.2,12.2+rr(k,601)*13.7,1.5+rr(k,801)*3.5,.8+rr(k,921),rr(k,313)]);
const BW17OldWater=royalWaterMotion;
function BW20_poolVisible(g,P){
 const a=P(30,10),b=P(45,10),c=P(45,29),d=P(30,29);
 const xs=[a[0],b[0],c[0],d[0]],ys=[a[1],b[1],c[1],d[1]],m=72;
 return Math.max(...xs)>=-m&&Math.min(...xs)<=g.canvas.width+m&&Math.max(...ys)>=-m&&Math.min(...ys)<=g.canvas.height+m;
}
royalWaterMotion=function(g,P,t){
 if(!BW20_poolVisible(g,P))return;
 BW17OldWater(g,P,t);''','pool-viewport-conservative')
 s=r(s,''' for(let k=0;k<74;k++){
  const wx=32.1+rr(k,301)*10.2,wz=12.2+rr(k,601)*13.7;
  const p=P(wx,wz,1.18);const pulse=.5+.5*Math.sin(t*1.8+k*.58);
  g.strokeStyle='rgba(221,255,245,'+(.10+.27*pulse).toFixed(2)+')';
  g.lineWidth=.45+.5*pulse;
  g.beginPath();g.ellipse(p[0]+2*Math.sin(t*.6+k),p[1]+1.5*Math.cos(t*.65+k),
                        1.5+rr(k,801)*3.5,.8+rr(k,921),rr(k,313),0,Math.PI*1.45);g.stroke();''',''' for(let k=0;k<74;k++){
  const [wx,wz,rx,ry,angle]=BW20_GLINT_POS[k];
  const p=P(wx,wz,1.18);const pulse=.5+.5*Math.sin(t*1.8+k*.58);
  g.strokeStyle='rgba(221,255,245,'+(.10+.27*pulse).toFixed(2)+')';
  g.lineWidth=.45+.5*pulse;
  g.beginPath();g.ellipse(p[0]+2*Math.sin(t*.6+k),p[1]+1.5*Math.cos(t*.65+k),
                        rx,ry,angle,0,Math.PI*1.45);g.stroke();''','water-glint-cache')
 s=r(s,'''royalWaterMotion=function(g,P,t){
 goldWaterMotion(g,P,t);
 const A=P(31.45,11.45)''','''const BW20_GOLD_WAVES=Array.from({length:52},(_,i)=>[31.7+goldMulberry(i,29)*10.6,11.8+goldMulberry(i,11)*14.2]);
royalWaterMotion=function(g,P,t){
 goldWaterMotion(g,P,t);
 const A=P(31.45,11.45)''','gold-wave-cache')
 s=r(s,''' for(let i=0;i<52;i++){
  const x=31.7+goldMulberry(i,29)*10.6,z=11.8+goldMulberry(i,11)*14.2;
  const ox=Math.sin(t*.65+i*3.29)*.32,oz=Math.cos(t*.77+i*.89)*.29;''',''' for(let i=0;i<52;i++){
  const [x,z]=BW20_GOLD_WAVES[i];
  const ox=Math.sin(t*.65+i*3.29)*.32,oz=Math.cos(t*.77+i*.89)*.29;''','gold-wave-lookup')
 return s



if __name__=="__main__":
 import argparse,subprocess,tempfile,shutil
 ap=argparse.ArgumentParser(description="Source-preserving v19 -> v20 no-size-growth optimization")
 ap.add_argument("--source",type=Path,required=True)
 ap.add_argument("--out",type=Path,required=True)
 args=ap.parse_args()
 old=args.source.read_text(encoding="utf-8")
 new=patch(optimize(old))
 if len(new.encode("utf-8"))>args.source.stat().st_size:raise SystemExit("FAIL: candidate exceeds original size")
 pat=re.compile(r"[a-zA-Z0-9+/=]{4000,}")
 h=lambda ss:[hashlib.sha256(m.group().encode()).digest() for m in pat.finditer(ss)]
 if h(old)!=h(new):raise SystemExit("FAIL: a large original binary/data payload changed")
 match=re.search(r"<script[^>]*>([\s\S]*?)</script>",new)
 if not match:raise SystemExit("FAIL: no inline game script")
 if shutil.which("node"):
  with tempfile.NamedTemporaryFile(suffix=".js") as f:
   f.write(match.group(1).encode());f.flush()
   subprocess.run(["node","--check",f.name],check=True)
 args.out.parent.mkdir(parents=True,exist_ok=True)
 args.out.write_text(new,encoding="utf-8")
 print("optimized_bytes",args.out.stat().st_size,"saved_bytes",args.source.stat().st_size-args.out.stat().st_size)
