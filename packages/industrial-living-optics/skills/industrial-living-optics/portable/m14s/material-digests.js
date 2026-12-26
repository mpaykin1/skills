// Actual original receiver texture bytes and scalar PBR material, not the new light-field texture.
async function m14sReceiverDigests(S){let a=[];S.traverse(o=>{if(o.isMesh&&(o.geometry?.attributes?.m14bMask||o.userData.m14jRoad||o.userData.m14hSnowbank))a.push(o)});
 if(a.length!==3||!crypto.subtle)throw Error('receiver digest unavailable');
 const hash=async bytes=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))].map(v=>v.toString(16).padStart(2,'0')).join('');
 let out=[];for(let o of a){let m=o.material,rec={kind:o.geometry.attributes.m14bMask?'terrain':o.userData.m14jRoad?'road':'bank',scalar:{color:m.color.toArray(),roughness:m.roughness,metalness:m.metalness,bumpScale:m.bumpScale,side:m.side,opacity:m.opacity,transparent:m.transparent},maps:{}};for(let k of ['map','bumpMap','roughnessMap','metalnessMap','normalMap']){let t=m[k],im=t?.image;if(!im)continue;let bytes;if(im.data)bytes=im.data;else if(im.getContext)bytes=im.getContext('2d').getImageData(0,0,im.width,im.height).data;else throw Error('unreadable actual source map '+k);rec.maps[k]={width:im.width,height:im.height,sha256:await hash(bytes),colorSpace:t.colorSpace};}out.push(rec)}return out;
}
