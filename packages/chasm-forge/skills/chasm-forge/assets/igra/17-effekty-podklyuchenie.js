// ===== ЭФФЕКТЫ =====
const MT=miniThree(gl),fxRoot=new MT.T.Group(),v3=(x,y,z)=>new MT.T.Vector3(x,y,z),phone=matchMedia('(pointer:coarse)').matches;
const FLC=()=>{const F=FX.light,f=F.intensity*.42,m=(F.color.r+F.color.g+F.color.b)/3;return[(F.color.r*.62+m*.38)*f,(F.color.g*.62+m*.38)*f,(F.color.b*.62+m*.38)*f]};
const FX=createFX(MT.T,fxRoot,{renderer:MT.renderer,recipes:{...RECUSED,...NEW(P)},ambient:0x8d8781,gain:.62,air:phone?1200:1600,ground:160,solids:60,atlas:phone?768:1024});FX.groundHeight=(x,z)=>GND.edge(x,z)<-.05?-14:HG(x,z);FX.quality=phone?.75:1;const shk=v3();
