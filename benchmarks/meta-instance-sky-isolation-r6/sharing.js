// Instance-local visibility attribute while retaining immutable base attribute/index objects.
// Use only static geometry attributes; do not independently dispose shared buffer owners during rendering.
function sourceAttributeShell(T,source){
 if(!source||!source.isBufferGeometry||!source.attributes?.position||!source.attributes?.normal)throw Error('Sky source geometry');
 const shell=new T();shell.name=source.name;shell.setIndex(source.index);
 for(const [k,v] of Object.entries(source.attributes))shell.setAttribute(k,v);
 shell.morphAttributes={...source.morphAttributes};shell.morphTargetsRelative=source.morphTargetsRelative;
 shell.groups=source.groups.map(g=>({...g}));shell.setDrawRange(source.drawRange.start,source.drawRange.count);
 shell.boundingBox=source.boundingBox;shell.boundingSphere=source.boundingSphere;shell.userData=source.userData;
 return shell;
}
function isolateSkyAttribute(objects,Geometry){
 const seen=new Set();let isolated=0;
 for(const [key,o] of objects){
  const source=o.geometry;if(seen.has(source)){o.geometry=sourceAttributeShell(Geometry,source);isolated++}
  else seen.add(source);
 }
 return isolated;
}
