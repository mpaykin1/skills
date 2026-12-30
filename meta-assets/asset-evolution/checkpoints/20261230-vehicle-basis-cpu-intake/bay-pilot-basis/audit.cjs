const fs=require('fs'),path=require('path'),crypto=require('crypto');
function checkedKTX(b){
 const magic=Buffer.from([0xab,0x4b,0x54,0x58,0x20,0x32,0x30,0xbb,0x0d,0x0a,0x1a,0x0a]);
 if(b.length<80||!b.subarray(0,12).equals(magic))throw Error('KTX2 identifier');
 const level=b.readUInt32LE(40),width=b.readUInt32LE(20),height=b.readUInt32LE(24);
 if(!level||level>32||!width||!height||80+level*24>b.length||b.readUInt32LE(36)!==1||b.readUInt32LE(28)!==0||b.readUInt32LE(32)>1)throw Error('KTX2 2D bounds');
 const limit=BigInt(b.length),base=BigInt(80+24*level),dfd=BigInt(b.readUInt32LE(48)),dfdLen=BigInt(b.readUInt32LE(52));
 if(dfd<base||dfdLen<4n||dfd+dfdLen>limit)throw Error('KTX2 DFD bounds');
 for(let i=0;i<level;i++){let o=b.readBigUInt64LE(80+i*24),n=b.readBigUInt64LE(88+i*24),raw=b.readBigUInt64LE(96+i*24);if(o<base||!n||!raw||o+n>limit)throw Error('KTX2 level bounds')}
 return new Uint8Array(b)
}
const BASIS=require('./basis_transcoder.js'),sha=x=>crypto.createHash('sha256').update(x).digest('hex');
(async()=>{
 const M=await BASIS({wasmBinary:fs.readFileSync('basis_transcoder.wasm')});M.initializeBasis();
 const formats=['cTFRGBA32','cTFASTC_4x4_RGBA','cTFETC2_RGBA','cTFBC7_RGBA'];const rows=[];
 for(const name of fs.readdirSync('../maps').filter(x=>x.endsWith('.ktx2')).sort()){
  const src=fs.readFileSync(path.join('../maps',name)),f=new M.KTX2File(checkedKTX(src));
  if(!f.isValid()||!f.startTranscoding())throw Error('source invalid '+name);
  let row={name,sourceSHA:sha(src),sourceBytes:src.length,width:f.getWidth(),height:f.getHeight(),levels:f.getLevels(),alpha:f.getHasAlpha(),uastc:f.isUASTC(),transfer:f.getDFDTransferFunc(),layers:f.getLayers(),faces:f.getFaces(),mips:[]};
  for(let l=0;l<f.getLevels();l++){
    let info=f.getImageLevelInfo(l,0,0),o={level:l,width:info.origWidth,height:info.origHeight,targets:{}};
    for(const n of formats){
      let fmt=M.transcoder_texture_format[n].value,count=f.getImageTranscodedSizeInBytes(l,0,0,fmt);
      if(count<=0)throw Error('target unsupported '+n);
      let a=new Uint8Array(count),b=new Uint8Array(count);
      if(!f.transcodeImage(a,l,0,0,fmt,0,-1,-1)||!f.transcodeImage(b,l,0,0,fmt,0,-1,-1))throw Error('transcode failed '+name+' '+n+' '+l);
      if(!Buffer.from(a).equals(Buffer.from(b)))throw Error('nondeterministic '+name);
      o.targets[n]={bytes:count,sha256:sha(a),repeatExact:true};
      if(n==='cTFRGBA32'&&l===0){fs.writeFileSync(name.replace('.ktx2','.rgba'),a);}
    }
    row.mips.push(o);
  }
  f.close();f.delete();rows.push(row);console.log(name,row.levels,formats.map(n=>[n,row.mips.reduce((s,m)=>s+m.targets[n].bytes,0)]));
 }
 const orig=fs.readFileSync('../maps/hide.ktx2'),bad=Buffer.from(orig);bad[0]^=0xff;
 let rawWasmAccepted=false;try{const f=new M.KTX2File(new Uint8Array(bad));rawWasmAccepted=f.isValid();f.close();f.delete()}catch(e){}
 const negatives=[];for(const [name,x] of [['identifier',bad],['truncated',orig.subarray(0,orig.length-100)],['levelCount',(()=>{let q=Buffer.from(orig);q.writeUInt32LE(0xffffffff,40);return q})()]]){let rejected=false;try{checkedKTX(x)}catch(e){rejected=true}if(!rejected)throw Error('malformed wrapper accepted '+name);negatives.push({name,rejected})}
 const r={sourceTranscoder:{js:sha(fs.readFileSync('basis_transcoder.js')),wasm:sha(fs.readFileSync('basis_transcoder.wasm')),zstd:M.transcoderSupportsKTX2Zstd()},rows,rawWasmAcceptedMalformedIdentifier:rawWasmAccepted,wrapperNegatives:negatives,totalLevels:rows.reduce((s,q)=>s+q.levels,0),scope:'Actual Basis Universal WASM CPU transcode of exact source KTX2 UASTC to uncompressed RGBA32 and GPU-ready ASTC/ETC2/BC7 block streams; no physical device support or rendering/quality parity claim.'};
 fs.writeFileSync('basis-receipt.json',JSON.stringify(r,null,2));console.log('total',r.totalLevels,'targets',r.totalLevels*formats.length,'repeat exact');
})().catch(e=>{console.error(String(e));process.exit(1)})
