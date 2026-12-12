const nightReferenceCards = [{"id":"01","group":"road","median":0.113206,"dark":0.101742},{"id":"02","group":"road","median":0.117128,"dark":0.143765},{"id":"03","group":"house","median":0.098338,"dark":0.146551},{"id":"04","group":"house","median":0.100289,"dark":0.115271},{"id":"05","group":"house","median":0.096635,"dark":0.165809},{"id":"06","group":"road","median":0.164753,"dark":0.078782},{"id":"07","group":"road","median":0.115991,"dark":0.097667},{"id":"08","group":"parking","median":0.086573,"dark":0.435204},{"id":"09","group":"parking","median":0.13952,"dark":0.141412},{"id":"10","group":"bridge","median":0.108147,"dark":0.262527},{"id":"11","group":"coastal","median":0.079013,"dark":0.523534},{"id":"12","group":"coastal","median":0.07873,"dark":0.55661}];
function nightCheck(canvas,referenceId){
 const ref=nightReferenceCards.find(r=>r.id===String(referenceId).padStart(2,'0'));
 if(!ref)throw Error('Explicit same-scene reference ID required');
 const g=document.createElement('canvas');g.width=160;g.height=90;
 const x=g.getContext('2d',{willReadFrequently:true});x.drawImage(canvas,0,0,g.width,g.height);
 const d=x.getImageData(0,0,g.width,g.height).data,L=[];let b=0,r=0;
 for(let i=0;i<d.length;i+=4){const l=(d[i]*.2126+d[i+1]*.7152+d[i+2]*.0722)/255;L.push(l);if(l<.12){b+=d[i+2];r+=d[i];}}
 L.sort((a,b)=>a-b);const q=p=>L[Math.floor(p*(L.length-1))], round=v=>Math.round(v*100)/100;
 const res={reference:ref.id,median:q(.5),p5:q(.05),p95:q(.95),p995:q(.995),dark:L.filter(v=>v<.08).length/L.length,bright:L.filter(v=>v>.6).length/L.length,blueShift:r?b/r:null};
 res.globalOK=round(res.median)>=.09&&round(res.median)<=.16&&res.p5>=.055&&res.p5<=.085&&res.p95>=.20&&res.p995>=.40&&round(res.dark)>=.08&&round(res.dark)<=.45&&res.bright<=.04&&res.blueShift!==null&&round(res.blueShift)>=1.05&&round(res.blueShift)<=1.16;
 // Coastal refs 11/12 are darker than urban refs; separate reference-derived gate.
 if(ref.group==='coastal')res.globalOK=res.median>=.065&&res.median<=.095&&res.p5>=.055&&res.p5<=.085&&res.p95>=.14&&res.p995>=.40&&res.dark>=.48&&res.dark<=.60&&res.bright<=.04&&res.blueShift!==null&&res.blueShift>=1.20&&res.blueShift<=1.32;
 res.delta={median:Math.abs(res.median-ref.median),dark:Math.abs(res.dark-ref.dark)};
 res.sceneOK=res.delta.median<=.03&&res.delta.dark<=.10;
 res.ok=res.globalOK&&res.sceneOK;return res;
}

