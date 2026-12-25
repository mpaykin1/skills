const m05AtlasData=m05Atlas();
function m05Tx(raw,srgb){const tx=new T.DataTexture(raw,128,128,T.RGBAFormat,T.UnsignedByteType);tx.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace;tx.magFilter=T.LinearFilter;tx.minFilter=T.LinearFilter;tx.generateMipmaps=false;tx.wrapS=tx.wrapT=T.ClampToEdgeWrapping;tx.needsUpdate=true;return tx;}
const m05Shared=[m05Tx(m05AtlasData.color,true),m05Tx(m05AtlasData.orm,false)];
const m05Mapped=M05_PROFILES.map((_,k)=>m05Shared.map(src=>{const t=src.clone(),v=m05UV(k);t.offset.fromArray(v.offset);t.repeat.fromArray(v.repeat);t.needsUpdate=true;return t;}));
const m05AccentMats=[accentCu,accentBr,accentAl],m05Base=m05AccentMats.map(m=>({color:m.color.getHex(),rough:m.roughness,metal:m.metalness}));
function m05Apply(mask=7){for(let k=0;k<3;k++){let m=m05AccentMats[k],on=!!(mask&(1<<k)),b=m05Base[k];m.color.setHex(on?0xffffff:b.color);m.roughness=on?1:b.rough;m.metalness=on?1:b.metal;m.map=on?m05Mapped[k][0]:null;m.roughnessMap=m.metalnessMap=on?m05Mapped[k][1]:null;m.needsUpdate=true;}}
m05Apply();mobile.metalM05={stats:m05AtlasData.stats,sourceTextures:2,textureWrappers:6,rawBytes:m05AtlasData.color.byteLength+m05AtlasData.orm.byteLength,atlasSize:128,sharedSource:m05Mapped.every(a=>a.every((m,i)=>m.source===m05Shared[i].source))};
