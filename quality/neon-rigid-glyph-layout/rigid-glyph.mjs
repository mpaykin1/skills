// Independent optional helper: source-local rigid glyph transformation.
export function rigidGlyph(input,pivot,right,angle,shiftX=0,shiftY=0){
 const valid=v=>v.length===3&&v.every(Number.isFinite);
 if(!(input instanceof Float32Array)||input.length%3||!valid(pivot)||!valid(right)||!Number.isFinite(angle)||!Number.isFinite(shiftX)||!Number.isFinite(shiftY)||Math.abs(right[1])>1e-8||Math.abs(Math.hypot(...right)-1)>1e-8)throw Error('invalid glyph frame');
 const c=Math.cos(angle),s=Math.sin(angle),out=new Float32Array(input.length);
 for(let i=0;i<input.length;i+=3){let d=[input[i]-pivot[0],input[i+1]-pivot[1],input[i+2]-pivot[2]];if(!valid(d))throw Error('nonfinite glyph');let x=d[0]*right[0]+d[1]*right[1]+d[2]*right[2],y=d[1],u=c*x-s*y+shiftX,v=s*x+c*y+shiftY;for(let j=0;j<3;j++)out[i+j]=input[i+j]+(u-x)*right[j]+(j===1?v-y:0)}
 return out
}
