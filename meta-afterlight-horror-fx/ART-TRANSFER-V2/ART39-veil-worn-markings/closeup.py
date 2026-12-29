#!/usr/bin/env python3
"""Native WebGL art A/B. Real controls on exact game; no JS writes to game state."""
import argparse,base64,collections,hashlib,json,math,time
from pathlib import Path
from playwright.sync_api import sync_playwright
from PIL import Image
import numpy as np
ap=argparse.ArgumentParser()
ap.add_argument('--base',required=True,type=Path);ap.add_argument('--candidate',required=True,type=Path);ap.add_argument('--chromium',required=True)
ap.add_argument('--lint',required=True,type=Path);ap.add_argument('--pre',required=True,type=Path);ap.add_argument('--out',required=True,type=Path);a=ap.parse_args()
if not __debug__:raise SystemExit('Assertions required')
assert hashlib.sha256(a.base.read_bytes()).hexdigest()=='4b5958b74fabd0c09308e846c6c282fed83123137cc24e04a6d86caefbfb3cea'
assert hashlib.sha256(a.candidate.read_bytes()).hexdigest()=='1388bfe15fecaab0814006ee9cd3cbb11b8f556563fa8189a27161623c447cce'
a.out.mkdir(parents=True,exist_ok=True)
buffers=json.loads((a.candidate.parent/'source-buffer.json').read_text())
pre=a.pre.read_text().replace('FIXED','true')
# Same upstream native lifetime guard demonstrated on R4; never reacquire GL.
pre=pre.replace("q.step=(n)=>{","q.stepSame=()=>{let batch=Array.from(q.requests.values());q.requests.clear();for(const fn of batch)tick(fn,q.ms)};\n q.step=(n)=>{")
pre+=r"""
(() => {
 const q=window.__vqa,old=HTMLCanvasElement.prototype.getContext;
 q.disable=false;q.disableStone=false;q.disableMetal=false;q.disableAir=false;q.maskFirst=false;q.maskOnly=MASKONLY;q.modifiedShaders=0;q.lights=[];q.seenUniforms=new Set();q.pillarBuffer=null;q.bufferUploads=0;q.geometryOff=GEOOFF;q.captureModels=false;q.pillars=[];q.lastClass=-1;q.lastModel=[];q.lastVP=[];q.lastTime=0;q.groundBuffers=new Set();q.groundCreated=0;q.groundDeleted=0;q.groundPeak=0;q.groundMaxVertices=0;q.groundDraws=0;q.offDraws=0;q.upperDraws=0;q.upperBuffer=null;q.upperUploads=0;q.skippedLower=0;q.profileUploads=0;q.groundMode=0;q.modeLoc=null;q.isCombined=true;q.isNew=true;q.engraveOff=false;q.markOff=MARKOFF;q.markLoc=null;q.markEnabled=null;q.engraveLoc=null;q.engraveEnabled=null;q.batchOff=false;q.combinedMeta=new Map();q.bufferSizes=new Map();q.smallData=new Map();q.bufferSig=new Map();q.sourceReceipts=new Map();q.combinedUploads=0;q.combinedDraws=0;q.splitSecond=0;q.groundPeakBytes=0;
 const expected=BUFFERS;
 HTMLCanvasElement.prototype.getContext=function(type,...args){
  const g=old.call(this,type,...args);
  if(g&&g.bindTexture){
   q.gets++;q.contexts.add(g);
   if(!q.gl){
    q.gl=g;
    if(LINT){q.helper=g.getExtension('GMAN_debug_helper');if(!q.helper)throw Error('missing lint');q.helper.setConfiguration({maxDrawCalls:100000})}
    const locs=new Map(),get=g.getUniformLocation.bind(g),u1=g.uniform1f.bind(g),u4=g.uniform4fv.bind(g),i1=g.uniform1i.bind(g),u2=g.uniform2fv.bind(g),m4=g.uniformMatrix4fv.bind(g),buf=g.bufferData.bind(g),draw=g.drawArrays.bind(g),del=g.deleteBuffer.bind(g);
    const exact=(v,ref)=>v.length===ref.length&&v.every((f,i)=>f===ref[i]);
    function signature(v,start=0){const b=new Uint8Array(v.buffer,v.byteOffset+start*4,(v.length-start)*4);let a=2166136261,c=0x9e3779b9;for(const x of b){a=Math.imul(a^x,16777619);c=Math.imul(c+x+1,2246822519)^(c>>>13)}return [b.length,a>>>0,c>>>0]}
    function noteLower(b,start){
     if(!q.bufferSig.has(b)){const raw=q.smallData.get(b);if(!raw)throw Error('missing actual source lower buffer data');q.bufferSig.set(b,signature(raw,start));q.smallData.delete(b)}
     const key=q.lastModel.join(','),v=q.bufferSig.get(b),old=q.sourceReceipts.get(key);
     if(old&&old.join(',')!==v.join(','))throw Error('source same-site lower buffer changed');
     q.sourceReceipts.set(key,v);
    }
    function trackGround(b,count){if(!q.groundBuffers.has(b)){q.groundBuffers.add(b);q.groundCreated++;q.groundPeak=Math.max(q.groundPeak,q.groundBuffers.size);q.groundPeakBytes=Math.max(q.groundPeakBytes,[...q.groundBuffers].reduce((s,x)=>s+(q.bufferSizes.get(x)||0),0))}q.groundMaxVertices=Math.max(q.groundMaxVertices,count);q.groundDraws++}
    g.bufferData=(target,data,usage,...rest)=>{
     if(target===g.ARRAY_BUFFER&&data instanceof Float32Array){
      const current=g.getParameter(g.ARRAY_BUFFER_BINDING),U=q.isNew?expected.newUpper:expected.upper,UL=q.isNew?expected.newUpperLength:expected.upperLength;
      if(data.length<=516*9&&data.length%27===0)q.smallData.set(current,data);
      if(exact(data,q.isNew?expected.newFallback:expected.old)){
       if(q.pillarBuffer)throw Error('duplicate source fallback buffer');q.pillarBuffer=current;q.bufferUploads++;q.pillarSource=Array.from(data);
       if(q.engraveOff)data=new Float32Array(expected.old);
      }else if(data.length>UL&&exact(data.subarray(0,UL),U)){
       const origCount=data.length/9;let actualCount=origCount;
       if(q.engraveOff){data=new Float32Array([...expected.upper,...data.subarray(UL)]);actualCount=data.length/9}
       q.combinedMeta.set(current,{count:origCount,actualCount,bytes:data.byteLength,upperLength:UL});q.combinedUploads++;
      }
      q.bufferSizes.set(current,data.byteLength);
     }
     return buf(target,data,usage,...rest)
    };
    g.deleteBuffer=b=>{if(q.groundBuffers.delete(b))q.groundDeleted++;if(b===q.pillarBuffer||b===q.upperBuffer)throw Error('source buffer was deleted');q.bufferSizes.delete(b);q.smallData.delete(b);q.bufferSig.delete(b);q.combinedMeta.delete(b);return del(b)};
    q.setGeometry=off=>{q.geometryOff=off};
    g.uniform1i=(k,v)=>{if(locs.get(k)==='artClass')q.lastClass=v;if(locs.get(k)==='artGroundMode'){q.modeLoc=k;q.groundMode=v}if(locs.get(k)==='artEngraveEnabled'){q.engraveLoc=k;q.engraveEnabled=v}if(locs.get(k)==='artMarkEnabled'){q.markLoc=k;if(q.markOff)v=0;q.markEnabled=v}return i1(k,v)};q.setMark=off=>{if(!q.markLoc)throw Error('no actual mark uniform');q.markOff=off;q.markEnabled=off?0:1;const prev=g.getParameter(g.CURRENT_PROGRAM);g.useProgram(q.markProg);i1(q.markLoc,q.markEnabled);g.useProgram(prev)};
    g.uniform2fv=(k,v,...rest)=>{if(locs.get(k)==='artGroundProfile[0]'){if(v.length!==96||!Array.from(v).every(Number.isFinite))throw Error('invalid actual contact profile');q.profileUploads++}return u2(k,v,...rest)};
    g.uniformMatrix4fv=(k,trans,v,...rest)=>{if(locs.get(k)==='m')q.lastModel=Array.from(v);if(locs.get(k)==='vp')q.lastVP=Array.from(v);return m4(k,trans,v,...rest)};
    function bind(b){g.bindBuffer(g.ARRAY_BUFFER,b);for(let i=0;i<3;i++){g.enableVertexAttribArray(i);g.vertexAttribPointer(i,3,g.FLOAT,false,36,i*12)}}
    g.drawArrays=(mode,first,count)=>{
     if(q.lastClass===1 && mode===g.TRIANGLES){
      const previous=g.getParameter(g.ARRAY_BUFFER_BINDING);
      if(previous===q.pillarBuffer){
       if(q.captureModels)q.pillars.push(q.lastModel.slice());
       if(q.isNew){if(q.groundMode!==2||count!==270)throw Error('unexpected engraved fallback');
        if(q.engraveOff)return draw(mode,0,108);
       }else if(q.groundMode!==2||count!==108)throw Error('unexpected source beveled fallback');
      }else{
       const m=q.combinedMeta.get(previous);if(!m||m.count!==count||q.groundMode!==1||!q.modeLoc)throw Error('invalid actual pillar combined draw');
       q.upperDraws++;q.combinedDraws++;trackGround(previous,m.actualCount);noteLower(previous,m.upperLength);
       if(q.captureModels)q.pillars.push(q.lastModel.slice());
       if(q.geometryOff){i1(q.modeLoc,2);bind(q.pillarBuffer);const value=draw(mode,0,q.isNew&&!q.engraveOff?270:108);bind(previous);i1(q.modeLoc,1);q.offDraws++;return value}
       if(q.engraveOff)return draw(mode,0,m.actualCount);
      }
     }
     return draw(mode,first,count)
    };q.installDraw=g.drawArrays;
    if(q.maskOnly){
     const shaderSource=g.shaderSource.bind(g);
     g.shaderSource=(sh,src)=>{
      // Actual mesh depth and projection remain. Output independent IDs and world footprint
      // instead of material colors only in a disposable diagnostic context.
      if(src.includes('float markCoverage(')&&src.includes('artMarkEnabled==1')){
       const old='o=vec4(pow(max(color,0.),vec3(.92)),1.);';
       if(!src.includes(old))throw Error('missing marking fragment source');
       src=src.replace('void main(){vec3 n=normalize(vN);','void main(){float qaIdeal=0.,qaSurvive=0.;vec3 n=normalize(vN);');
       src=src.replace('float ink=markCoverage(markUV,markFoot,ms,code,oxide);','float ink=markCoverage(markUV,markFoot,ms,code,oxide);float qaAA=clamp(markFoot*.66,.0012,.019);qaIdeal=1.-smoothstep(.008-qaAA,.008+qaAA,markDistance(markUV,code));qaSurvive=ink;');
       src=src.replace(old,'o=vec4(qaIdeal>0.?max(qaIdeal,1./255.):0.,qaSurvive>0.?max(qaSurvive,1./255.):0.,clamp(dist/100.,0.,1.),1.);');q.modifiedShaders++;
      }else if(src.includes('uniform float t;float h(vec2 p)')&&src.includes('o=vec4(c,1.);')){
       src=src.replace('o=vec4(c,1.);','o=vec4(0.,0.,0.,1.);');q.modifiedShaders++;
      }else if(src.includes('gl_PointCoord')&&src.includes('o=vec4(vec3(.17,.95,.83)*bright,a*.72);')){
       src=src.replace('o=vec4(vec3(.17,.95,.83)*bright,a*.72);','o=vec4(0.,0.,0.,0.);');q.modifiedShaders++;
      }
      return shaderSource(sh,src)
     }
    }
    g.getUniformLocation=(prog,name)=>{let k=get(prog,name);if(k){locs.set(k,name);if(name==='artMarkEnabled')q.markProg=prog}return k}
    g.uniform1f=(k,v)=>{if(locs.get(k)==='time')q.lastTime=v;if(locs.get(k)==='artAirEnabled'){q.seenUniforms.add('artAirEnabled');if(q.disableAir)v=0;}if(locs.get(k)==='artStoneEnabled'&&q.disableStone)v=0;if(locs.get(k)==='artMetalEnabled'&&q.disableMetal)v=0;return u1(k,v)}
    g.uniform4fv=(k,v,...other)=>{if(locs.get(k)==='artShards[0]'){q.seenUniforms.add('artShards[0]');q.lights=Array.from(v);
      if(q.maskFirst){v=Array.from(v);v[3]=0;} }return u4(k,v,...other)}
   }
  }
  return g
 };
 q.raw=()=>{let g=q.gl,w=g.drawingBufferWidth,h=g.drawingBufferHeight,b=new Uint8Array(w*h*4);g.readPixels(0,0,w,h,g.RGBA,g.UNSIGNED_BYTE,b);let s='';for(let i=0;i<b.length;i+=16384)s+=String.fromCharCode(...b.subarray(i,i+16384));return {w,h,rgba:btoa(s)}};
 q.state=()=>({game:window.__metaGamesState(),draws:q.draw,gets:q.gets,contexts:q.contexts.size,installed:!!q.helper,removed:q.helper?glRemoved():null,lights:q.lights,lost:q.gl.isContextLost(),ticks:q.ticks,frames:q.framesWithDraw,maskOnly:q.maskOnly,modifiedShaders:q.modifiedShaders,seenUniforms:Array.from(q.seenUniforms),bufferUploads:q.bufferUploads,geometryOff:q.geometryOff,actualPillarSource:q.pillarSource,VP:q.lastVP,worldTime:q.lastTime,groundCreated:q.groundCreated,groundDeleted:q.groundDeleted,groundLive:q.groundBuffers.size,groundPeak:q.groundPeak,groundMaxVertices:q.groundMaxVertices,groundDraws:q.groundDraws,offDraws:q.offDraws,upperDraws:q.upperDraws,upperUploads:q.upperUploads,actualUpperSource:q.upperSource,skippedLower:q.skippedLower,profileUploads:q.profileUploads,isCombined:q.isCombined,isNew:q.isNew,engraveOff:q.engraveOff,engraveEnabled:q.engraveEnabled,markEnabled:q.markEnabled,markOff:q.markOff,batchOff:q.batchOff,combinedUploads:q.combinedUploads,combinedDraws:q.combinedDraws,splitSecond:q.splitSecond,groundPeakBytes:q.groundPeakBytes,sourceReceipts:[...q.sourceReceipts].sort((a,b)=>a[0].localeCompare(b[0]))});
 function glRemoved(){return q.gl.drawArrays!==q.installDraw}
})();
"""
pinned='17b14abb3ccd4aa57f379c374dc0bb395b31c7ecdb99adb7d6fa5581ddd3572d'
assert hashlib.sha256(a.lint.read_bytes()).hexdigest()==pinned
# Insert the official JS before post hook only; PRE must count underlying draw methods.
split=pre.index("(() => {\n const q=window.__vqa,old")
front,post=pre[:split],pre[split:]

def close(b,name,file,mask=False):
 c=b.new_context(viewport={'width':640,'height':360},device_scale_factor=1,has_touch=False)
 p=c.new_page();errors=[];logs=collections.Counter();network=[]
 p.on('pageerror',lambda e:errors.append(str(e).split('\n')[0][:400]));p.on('console',lambda m:logs.update([m.type+': '+m.text.split('\n')[0][:320]]) if m.type in ('error','warning') else None)
 def route(rt):
  if rt.request.url.startswith(('http:','https:')):network.append(rt.request.url);rt.abort()
  else:rt.continue_()
 c.route('**/*',route)
 script=front+'\n'+post.replace('LINT','false').replace('MASKONLY',json.dumps(mask)).replace('GEOOFF','false').replace('BUFFERS',json.dumps(buffers)).replace('NEWENGRAVE','false').replace('ENGRAVEOFF','false').replace('MARKOFF','false')
 p.add_init_script(script=script);p.goto(file.resolve().as_uri(),wait_until='load')
 p.wait_for_function("__vqa.gl && __vqa.requests.size>0",timeout=18000)
 p.evaluate('__vqa.step(2)')
 r=p.locator('#play').bounding_box(timeout=5000);p.mouse.click(r['x']+r['width']/2,r['y']+r['height']/2)
 # Real key path and real pointer orbit; no direct writes to world or camera.
 p.keyboard.down('w');p.keyboard.down('d');p.evaluate('__vqa.step(160)');p.keyboard.up('w');p.keyboard.up('d');p.evaluate('__vqa.step(100)')
 p.mouse.move(180,230);p.mouse.down(button='right');p.mouse.move(456,146);p.mouse.up(button='right');p.evaluate('__vqa.step(100)')
 def cap(k,cmd='__vqa.step(0)'):
  x=p.evaluate(f"()=>{{{cmd};return {{raw:__vqa.raw(),state:__vqa.state()}}}}");raw=x.pop('raw');data=base64.b64decode(raw['rgba'])
  x['sha256']=hashlib.sha256(data).hexdigest();Image.frombytes('RGBA',(raw['w'],raw['h']),data).transpose(Image.Transpose.FLIP_TOP_BOTTOM).save(a.out/f'close-{name}-{k}.png');return x
 captures={'close':cap('close','__vqa.stepSame()')}
 if name=='on':
  captures['off']=cap('off','__vqa.setMark(true);__vqa.stepSame()')
  captures['reon']=cap('reon','__vqa.setMark(false);__vqa.stepSame()')
 assert not errors and not network,(name,errors,network)
 c.close();return dict(captures=captures,errors=errors,network=network,console=dict(logs))
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=a.chromium,args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 out={}
 try:
  for name,f,mask in [('base',a.base,False),('on',a.candidate,False),('mask',a.candidate,True)]:
   out[name]=close(b,name,f,mask);print(name,out[name]['captures']['close']['state']['game'],flush=True)
 finally:b.close()
(a.out/'close-native.json').write_text(json.dumps(out,indent=2)+'\n')
