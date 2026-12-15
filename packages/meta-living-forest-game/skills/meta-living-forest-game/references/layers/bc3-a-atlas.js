// ===================== BULLET CAR 3 (14.12.2026) — слои поверх игры, старый код не тронут =====================
// Слой A. ATLAS-СКЛЕЙКА КАБИНЫ И КУЗОВА. Старая автосклейка (Т4) смотрела только первые 2 секунды после загрузки,
// а первая же смена роли ломала все её склейки навсегда — в кабине водителя оставалось ~240 отрисовок за кадр.
// Здесь склейка живёт всю игру: каждые 3 с смотрит, какие детали кабины и кузова стоят неподвижно относительно
// своего «якоря», и склеивает их по материалу в одну отрисовку. Сдвинулась деталь — её склейка распадается,
// через пару секунд собирается заново. Кнопки и стёкла, по которым игрок попадает пальцем, не склеиваются.
// Старая автосклейка Т4 вызывала removeFromParent(), которого нет в three r128, и падала при первой же смене роли — чиним снаружи.
if(!THREE.Object3D.prototype.removeFromParent)THREE.Object3D.prototype.removeFromParent=function(){if(this.parent)this.parent.remove(this);return this;};
const BC3={t:0,dt:0,frame:0,quality:1,stats:{batches:0,merged:0,rebuilt:0}};
window.__bc3=BC3;
(function(){
  'use strict';
  const ROOTS=[interior,rig,camera];
  const isMon=o=>monsters.some(m=>m.rig&&m.rig.root===o)||(typeof horned!=='undefined'&&horned&&horned.rig.root===o)||(typeof clinger!=='undefined'&&clinger&&clinger.rig&&clinger.rig.root===o);
  function refreshRoots(){ROOTS.length=0;ROOTS.push(interior,rig,camera);for(const o of scene.children)if(o.isGroup&&!o.userData.bc3&&!isMon(o)&&!ROOTS.includes(o))ROOTS.push(o);}
  const SKIP=new Set();
  const skipTree=o=>{if(o&&o.traverse)o.traverse(x=>SKIP.add(x));};
  [cockpit&&cockpit.repair,headlightSwitch,navigator3D,wiperSwitch,dirtyGlass,typeof innerDoorHit!=='undefined'?innerDoorHit:null].forEach(skipTree);
  const ok=o=>o.isMesh&&!o.isInstancedMesh&&!o.isSkinnedMesh&&!Array.isArray(o.material)&&o.material&&!o.material.transparent&&
    o.geometry&&o.geometry.attributes.position&&!o.geometry.isInstancedBufferGeometry&&!o.userData.tbtNoBatch&&!o.userData.tbtBatch&&!SKIP.has(o)&&!o.onBeforeRender.__custom&&(o.layers.mask&1);
  const snap=new Map(); // объект -> {m:Float32Array(16), v, moved}
  const same=(a,b)=>{for(let i=0;i<16;i++)if(Math.abs(a[i]-b[i])>1e-5)return false;return true;};
  const batches=[];const inBatch=new Set();
  let phase=0,watch=0;const WATCH=8;
  function sample(){
    for(const r of ROOTS)r.traverse(o=>{if(o.userData.tbtBatch||o.userData.bc3Batch)return;o.updateMatrix();
      const s=snap.get(o);if(!s)snap.set(o,{m:Float32Array.from(o.matrix.elements),v:o.visible,moved:false});
      else if(!s.moved&&(s.v!==o.visible||!same(s.m,o.matrix.elements)))s.moved=true;});
  }
  const isRoot=x=>ROOTS.includes(x);
  function anchorOf(o){let x=o.parent;while(x&&!isRoot(x)){const s=snap.get(x);if(!s||s.moved)return x;x=x.parent;}return x||scene;}
  function chainStatic(o,anchor){let x=o;while(x&&x!==anchor){const s=snap.get(x);if(!s||s.moved||!x.visible)return false;x=x.parent;}return true;}
  function rel(o,anchor){const m=new THREE.Matrix4();const list=[];let x=o;while(x&&x!==anchor){list.push(x);x=x.parent;}
    for(let i=list.length-1;i>=0;i--){list[i].updateMatrix();m.multiply(list[i].matrix);}return m;}
  function build(anchor,mat,members){
    const names=Object.keys(members[0].geometry.attributes).filter(n=>members.every(o=>o.geometry.attributes[n]&&o.geometry.attributes[n].itemSize===members[0].geometry.attributes[n].itemSize&&!o.geometry.attributes[n].isInterleavedBufferAttribute));
    if(!names.includes('position'))return null;
    let total=0;const ng=members.map(o=>{const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry;total+=g.attributes.position.count;return g;});
    const data={};names.forEach(n=>data[n]=new Float32Array(total*members[0].geometry.attributes[n].itemSize));
    const nm=new THREE.Matrix3(),v=new THREE.Vector3();let off=0;
    members.forEach((o,k)=>{const g=ng[k],M=rel(o,anchor);nm.getNormalMatrix(M);const cnt=g.attributes.position.count;
      for(const n of names){const a=g.attributes[n],out=data[n],sz=a.itemSize;
        for(let i=0;i<cnt;i++){const j=(off+i)*sz;
          if(n==='position'){v.fromBufferAttribute(a,i).applyMatrix4(M);out[j]=v.x;out[j+1]=v.y;out[j+2]=v.z;}
          else if(n==='normal'){v.fromBufferAttribute(a,i).applyMatrix3(nm).normalize();out[j]=v.x;out[j+1]=v.y;out[j+2]=v.z;}
          else for(let q=0;q<sz;q++)out[j+q]=a.getComponent?a.getComponent(i,q):a.array[i*sz+q];}}
      off+=cnt;if(g!==o.geometry)g.dispose();});
    const geo=new THREE.BufferGeometry();for(const n of names)geo.setAttribute(n,new THREE.BufferAttribute(data[n],members[0].geometry.attributes[n].itemSize));
    geo.computeBoundingSphere();const mesh=new THREE.Mesh(geo,mat);mesh.userData.bc3Batch=true;mesh.userData.tbtNoBatch=true;mesh.matrixAutoUpdate=false;mesh.updateMatrix();
    mesh.renderOrder=members[0].renderOrder;mesh.frustumCulled=members.every(o=>o.frustumCulled);anchor.add(mesh);return mesh;
  }
  function makeBatches(){
    const groups=new Map();
    for(const r of ROOTS)r.traverse(o=>{if(!ok(o)||inBatch.has(o))return;const s=snap.get(o);if(!s||s.moved)return;
      const anchor=anchorOf(o);if(!chainStatic(o,anchor))return;
      const k=anchor.uuid+'|'+o.material.uuid+'|'+Object.keys(o.geometry.attributes).sort().join(',')+'|'+o.renderOrder;
      if(!groups.has(k))groups.set(k,{anchor,mat:o.material,members:[]});groups.get(k).members.push(o);});
    for(const g of groups.values()){if(g.members.length<2)continue;const mesh=build(g.anchor,g.mat,g.members);if(!mesh)continue;
      const st=g.members.map(o=>{const chain=[];let x=o;while(x&&x!==g.anchor){chain.push([x,Float32Array.from(x.matrix.elements),x.visible]);x=x.parent;}return {o,chain};});
      for(const s of st){s.o.layers.disable(0);inBatch.add(s.o);s.nb=s.o.userData.tbtNoBatch;s.o.userData.tbtNoBatch=true;}
      batches.push({mesh,st,mat:g.mat});BC3.stats.merged+=g.members.length;}
    BC3.stats.batches=batches.length;
  }
  function check(){
    for(let b=batches.length-1;b>=0;b--){const B=batches[b];let broken=false;
      {let x=B.mesh;while(x.parent)x=x.parent;if(x!==scene)broken=true;}
      if(!broken)for(const s of B.st){if(!s.o.parent||s.o.material!==B.mat){broken=true;break;}
        for(const c of s.chain){const x=c[0];x.updateMatrix();if(x.visible!==c[2]||!same(c[1],x.matrix.elements)){broken=true;break;}}if(broken)break;}
      if(broken){for(const s of B.st){s.o.layers.enable(0);s.o.userData.tbtNoBatch=s.nb;inBatch.delete(s.o);snap.delete(s.o);}if(B.mesh.parent)B.mesh.parent.remove(B.mesh);B.mesh.geometry.dispose();batches.splice(b,1);BC3.stats.rebuilt++;}}
    BC3.stats.batches=batches.length;
  }
  let tNext=0,lastMode=null;const now=()=>performance.now();
  BC3.atlasTick=function(){
    phase++;
    if(watch>0){sample();if(--watch===0)makeBatches();return;}
    if((phase&1)===0)check();
    const m=typeof mode!=='undefined'?mode:0;if(m!==lastMode){lastMode=m;tNext=Math.min(tNext,now()+800);}
    if(now()>tNext){tNext=now()+3500;snap.clear();refreshRoots();watch=WATCH;}
  };
  const wv=o=>{for(let x=o;x;x=x.parent)if(!x.visible)return false;return true;};
  BC3.atlasDebug=()=>batches.map(B=>({a:B.mesh.parent&&(B.mesh.parent.name||B.mesh.parent.type),vis:wv(B.mesh),n:B.st.length,mv:B.st.filter(s=>wv(s.o)).length,tri:B.mesh.geometry.attributes.position.count/3|0}));
  refreshRoots();watch=WATCH;
})();
