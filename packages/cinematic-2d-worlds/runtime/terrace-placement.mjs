/* Authored deck anchors derived from actual SceneSpec facade positions. */
export function terraceAnchors(chunk, dimensions=[2.92,1.41,.77]) {
  const [w,h,d]=dimensions;
  if (![w,h,d].every(x=>Number.isFinite(x)&&x>0)) throw new Error('Invalid terrace bounds');
  const anchors=[];
  for (const a of chunk.assets) {
    if(a.layer!=='Mid'||a.kind!=='preview-facade'||!a.position?.every(Number.isFinite)||!a.size?.every(Number.isFinite)) continue;
    const [x,y,z]=a.position,[width,height]=a.size;
    if(width<w+.6||height<3+h+.4) continue;
    // One or two authored bays per facade. Front plane at z; deck extends toward camera.
    const count=width>=2*w+.9?2:1;
    const span=count*w+(count-1)*.3, first=x+(width-span)/2+w/2;
    for(let i=0;i<count;i++) anchors.push([first+i*(w+.3),y+3.0,z+.045]);
  }
  return anchors;
}
