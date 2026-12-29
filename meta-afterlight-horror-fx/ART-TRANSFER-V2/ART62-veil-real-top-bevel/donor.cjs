const fs=require('node:fs'),crypto=require('node:crypto'),assert=require('node:assert/strict'),sha=x=>crypto.createHash('sha256').update(x).digest('hex');
const src=fs.readFileSync(process.argv[2],'utf8');const sourceHash='39cc98c9dbbc6a6b5c77b1b33d3a28c72ec68ba4de8d993b96d43a56951afcda';assert.equal(sha(src),sourceHash);
const tag='stepped cast steel outer flange',i=src.indexOf(tag);assert(i>0);
const marker=src.slice(i-180,i),m=marker.match(/bc\(s,(\[\[c-\.055,\.07\],\[c\+\.27,\.07\],\[c\+\.33,\.24\],\[c\+\.28,\.37\],\[c-\.055,\.37\]\]),144,h\)/);assert(m);
const profile=new Function('c','return '+m[1])(2.15);const radix=profile[2][0]-profile[3][0],axial=profile[3][1]-profile[2][1];assert(Math.abs(radix-.05)<1e-12&&Math.abs(axial-.13)<1e-12);
const code=src.slice(src.indexOf('var cg=s=>'),src.indexOf('function kr('));assert(code.includes('function bc(s,t,e=144,n=10)'));
class Attr{constructor(x,n){this.array=Float32Array.from(x);this.itemSize=n}}
class Geo{constructor(){this.attributes={}}setAttribute(k,v){this.attributes[k]=v;return this}setIndex(x){this.index=x;return this}computeVertexNormals(){return this}}
const sourceFn=new Function('s','profile',code+';return bc(s,profile,144,111);');
const geo=sourceFn({BufferGeometry:Geo,Float32BufferAttribute:Attr},profile),P=geo.attributes.position.array;assert.equal(P.length/3,725);assert.equal(geo.index.length/3,1440);
let radialError=0,dyMin=Infinity,dyMax=-Infinity;for(let j=0;j<=144;j++){const a=(j*5+2)*3,b=(j*5+3)*3,d=Math.hypot(P[a],P[a+1])-Math.hypot(P[b],P[b+1]),dy=P[b+2]-P[a+2];radialError=Math.max(radialError,Math.abs(d-.05));dyMin=Math.min(dyMin,dy);dyMax=Math.max(dyMax,dy)}
const targetR=.035,targetH=.091;assert(Math.abs(targetR/targetH-radix/axial)<1e-12);
console.log(JSON.stringify({status:'PASS_ACTUAL_DONOR_PROFILE_CUE',donorMainSHA256:sourceHash,sourceObjectTag:tag,sourceProfileVertices:5,sourceActualLatheVertices:P.length/3,sourceActualLatheTriangles:geo.index.length/3,nominalRadialInset:radix,nominalAxialRise:axial,actualRadialError:radialError,actualAxialRiseRange:[dyMin,dyMax],sourceSlopeRatio:radix/axial,targetRadialInset:targetR,targetAxialRise:targetH,targetSlopeRatio:targetR/targetH,scope:'Objective actual donor flange profile slope only. No donor mesh/texture or location copied.'},null,2));
