// Diagnostic isolation occurs solely inside the already existing mirrored render.
export function makeWaterReflectionSources(T, root, cityBatchMeta, props) {
  const hidden = new Set();
  let filters = new WeakMap();
  const owners = new Map();
  function role(object) {
    for (let node = object; node && node !== root; node = node.parent) {
      if (node === props.tram) return 'tram';
      const name = node.name;
      if (node.userData?.roofFabric||/^(arcade pier|open stone arcade bay|cast iron canopy column|near floodgate right eroded stone pier|riveted steel roof truss|Canopy )/.test(name)) return 'arches';
      if (/^(terraced city house|hillside terrace|cypress silhouette|hilltop civic dome|distant waterfront masonry colonnade)/.test(name)) return 'city';
    }
    return null;
  }
  function hideSource(name,on) {
    if (!['lamp','moon','arches','city','tram'].includes(name)) throw Error('Unknown reflection source '+name);
    if (on) hidden.delete(name);
    else hidden.add(name);
  }
  function prepare() {
    // Reinstallation after a source replacement must not reuse obsolete owner/index caches.
    owners.clear();filters=new WeakMap();
    root.traverseVisible(mesh => {
      if (!mesh.isMesh) return;
      const spans = cityBatchMeta.get(mesh);
      if (spans) {
        const receipt = spans.map(s=>({start:s.start,end:s.end,role:role(s.owner)}));
        owners.set(mesh,{spans:receipt,source:mesh.geometry.index});
      } else {
        const label = role(mesh);
        if (label) owners.set(mesh,{role:label});
      }
    });
  }
  function filter(mesh, record, key) {
    if (!filters.has(mesh)) filters.set(mesh,new Map());
    const cache = filters.get(mesh);
    if (!cache.has(key)) {
      const values = [];
      for (const {role:label,start,end} of record.spans) {
        if (hidden.has(label)) continue;
        for (let i=start*3;i<end*3;i++) values.push(record.source ? record.source.getX(i) : i);
      }
      const ArrayType = mesh.geometry.attributes.position.count > 65535 ? Uint32Array : Uint16Array;
      cache.set(key,new T.BufferAttribute(new ArrayType(values),1));
    }
    return cache.get(key);
  }
  function apply(calibrateGlazing) {
    if (!hidden.size && !calibrateGlazing) return () => {};
    const hideLamp = hidden.has('lamp');
    const key = [...hidden].filter(s=>s==='arches'||s==='city'||s==='tram').sort().join('|');
    const restore = [];
    if (hideLamp) {
      for (const object of [props.lamp,...props.emitters]) {
        if (!object.visible) continue;
        object.visible=false;
        restore.push(()=>{object.visible=true;});
      }
    }
    if (hideLamp || calibrateGlazing) {
      for (const material of props.glass) {
        const old=material.emissiveIntensity;
        // Calibrate the lamp transmission only for radiance seen in the planar mirror.
        material.emissiveIntensity=hideLamp ? 0 : old*12;
        restore.push(()=>{material.emissiveIntensity=old;});
      }
    }
    if (hidden.size) {
      for (const [mesh,record] of owners) {
        if (hidden.has(record.role) && mesh.visible) {
          mesh.visible = false;
          restore.push(()=>{mesh.visible = true;});
        } else if (key && record.spans?.some(s=>hidden.has(s.role))) {
          mesh.geometry.setIndex(filter(mesh,record,key));
          restore.push(()=>mesh.geometry.setIndex(record.source));
        }
      }
    }
    return ()=>{for(const fn of restore) fn();};
  }
  function probe(){
    const domains={},mixed=[];let indexed=0,nonIndexed=0;
    const count=(label,n)=>{const k=label||'unclassified-preserved';domains[k]=(domains[k]||0)+n;};
    for(const [mesh,r]of owners){
      if(mesh.geometry.index)indexed++;else nonIndexed++;
      if(r.spans){const roles=new Set();for(const s of r.spans){roles.add(s.role||'unclassified-preserved');count(s.role,s.end-s.start);}
        if(roles.size>1)mixed.push({mesh:mesh.name,roles:[...roles].sort(),spanCount:r.spans.length,triangles:r.spans.reduce((a,x)=>a+x.end-x.start,0)});
      }else count(r.role,(mesh.geometry.index?.count??mesh.geometry.attributes.position.count)/3);
    }
    return {objectCount:owners.size,hidden:[...hidden],indexed,nonIndexed,domains,mixed};
  }
  return {prepare,hideSource,apply,probe};
}
