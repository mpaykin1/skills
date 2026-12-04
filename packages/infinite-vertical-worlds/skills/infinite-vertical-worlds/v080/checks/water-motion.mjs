// B5: offline image comparison for a stationary camera and a water-only ROI.
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';

export function waterMotion(frames, roi, options = {}) {
  const { pixelDelta = 8, minFraction = 0.04, minMean = 1.2 } = options;
  assert(Number.isInteger(pixelDelta) && pixelDelta > 0 && pixelDelta <= 255);
  assert(minFraction > 0 && minFraction <= 1 && minMean > 0 && minMean <= 255);
  assert(Array.isArray(frames) && frames.length >= 3, 'Need three or more screenshots');
  const { width, height, cameraKey } = frames[0];
  assert(Number.isInteger(width) && Number.isInteger(height) && width > 0 && height > 0);
  assert(typeof cameraKey === 'string' && cameraKey.length > 0, 'Fixed camera signature required');
  const { x, y, w, h, mask } = roi;
  assert([x,y,w,h].every(Number.isInteger) && x >= 0 && y >= 0 && w >= 8 && h >= 8 && x+w <= width && y+h <= height, 'Invalid water ROI');
  assert(mask instanceof Uint8Array && mask.length === w*h, 'Water-only mask required');
  const indices = [];
  for (let j=0; j<h; j++) for (let i=0; i<w; i++) {
    if (mask[j*w+i] === 1) indices.push(((y+j)*width+x+i)*4);
  }
  assert(indices.length >= 64, 'Insufficient water pixels');
  for (const frame of frames) {
    assert(frame.width === width && frame.height === height && frame.cameraKey === cameraKey, 'Camera or viewport changed');
    assert(frame.rgba instanceof Uint8Array && frame.rgba.length === width*height*4, 'Invalid RGBA screenshot');
    assert(Number.isFinite(frame.ms), 'Missing screenshot time');
  }
  const pairs = [];
  for (let k=1; k<frames.length; k++) {
    const a=frames[k-1], b=frames[k], dt=b.ms-a.ms;
    assert(dt>=800 && dt<=1500, 'Sample interval must be 800–1500 ms');
    let changed=0, sum=0;
    for (const p of indices) {
      const dr=Math.abs(a.rgba[p]-b.rgba[p]), dg=Math.abs(a.rgba[p+1]-b.rgba[p+1]), db=Math.abs(a.rgba[p+2]-b.rgba[p+2]);
      if (Math.max(dr,dg,db)>=pixelDelta) changed++;
      sum+=(dr+dg+db)/3;
    }
    const fraction=changed/indices.length, mean=sum/indices.length;
    pairs.push({ dt, fraction, mean, pass:fraction>=minFraction && mean>=minMean });
  }
  return { pass:pairs.every(p=>p.pass), pairs, waterPixels:indices.length };
}

export function selfTest() {
  const width=32, height=16, roi={x:0,y:0,w:16,h:16,mask:new Uint8Array(256).fill(1)};
  function frame(step, frozen=false) {
    const rgba=new Uint8Array(width*height*4);
    for(let y=0;y<height;y++) for(let x=0;x<width;x++){
      const p=(y*width+x)*4;
      const phase=x<16 ? (frozen?0:step) : step; // non-water changes even in frozen mutant
      const wave=Math.round(30*Math.sin(x*.7+y*.35-phase*1.7));
      rgba[p]=50+wave; rgba[p+1]=110+wave; rgba[p+2]=155+wave; rgba[p+3]=255;
    }
    return {width,height,rgba,ms:step*1000,cameraKey:'fixed-view'};
  }
  const good=[0,1,2].map(i=>frame(i));
  const frozen=[0,1,2].map(i=>frame(i,true));
  assert.equal(waterMotion(good,roi).pass,true,'Moving water rejected');
  assert.equal(waterMotion(frozen,roi).pass,false,'Frozen water accepted despite moving land');
  assert.equal(waterMotion([good[0],good[1],{...good[1],ms:2000}],roi).pass,false,'One stalled interval accepted');
  assert.throws(()=>waterMotion([good[0],good[1],{...good[2],cameraKey:'moved'}],roi),/Camera/);
  return 'PASS: moving water; frozen-water mutation; stalled interval; camera movement';
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) console.log(selfTest());
