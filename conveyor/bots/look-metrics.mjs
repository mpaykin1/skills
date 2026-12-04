// Offline CI measurements only; never use this module in the game render loop.
// Atlas masks: measured coverage [0,1] on the exact screenshot cell grid.
// Null contrast/correlation means no recognized glyphs, not a successful gate.
function frame(f) {
  if (!f || !Number.isSafeInteger(f.width) || !Number.isSafeInteger(f.height) || f.width<1 || f.height<1 || !Number.isSafeInteger(f.width*f.height*4) || !(f.data instanceof Uint8Array || f.data instanceof Uint8ClampedArray) || f.data.length!==f.width*f.height*4) throw new TypeError('Invalid RGBA frame');
  return f;
}

function region(f,r) {
  if (!r || !['x','y','width','height'].every(k=>Number.isSafeInteger(r[k])) || r.x<0 || r.y<0 || r.width<1 || r.height<1 || r.x+r.width>f.width || r.y+r.height>f.height) throw new RangeError('Invalid region');
  return r;
}

function pixel(f,x,y) {
  const i=4*(y*f.width+x), d=f.data;
  if(d[i+3]!==255) throw new RangeError('Composite transparent pixels before measurement');
  return [d[i],d[i+1],d[i+2]];
}

function linear(v) {v/=255;return v<=0.04045?v/12.92:((v+0.055)/1.055)**2.4;}

function luminance(rgb) {return .2126*linear(rgb[0])+.7152*linear(rgb[1])+.0722*linear(rgb[2]);}

function meanRGB(f,r) {
  const sum=[0,0,0];
  for(let y=r.y;y<r.y+r.height;y++)for(let x=r.x;x<r.x+r.width;x++){const p=pixel(f,x,y);for(let k=0;k<3;k++)sum[k]+=p[k];}
  return sum.map(v=>v/(r.width*r.height));
}

export function pairedRGBDistance(a,b,pairs) {
  frame(a);frame(b);
  if(!Array.isArray(pairs)||!pairs.length) throw new TypeError('At least one paired region required');
  const distances=pairs.map(p=>{
    const x=meanRGB(a,region(a,p.original)),y=meanRGB(b,region(b,p.ascii));
    return Math.hypot(...x.map((v,k)=>v-y[k]))/(255*Math.sqrt(3));
  });
  return {mean:distances.reduce((a,b)=>a+b,0)/distances.length,distances};
}

export function glyphMetrics(f, atlas, grid, options={}) {
  frame(f);
  const {width:w,height:h,glyphs}=atlas??{};
  if(!Number.isSafeInteger(w)||!Number.isSafeInteger(h)||w<2||h<2||!Number.isSafeInteger(w*h)||!Array.isArray(glyphs)||!glyphs.length)throw new TypeError('Measured glyph atlas required');
  const n=w*h, templates=glyphs.map(g=>{
    if(typeof g.symbol!=='string'||!g.symbol||!Array.isArray(g.mask)||g.mask.length!==n||g.mask.some(v=>!Number.isFinite(v)||v<0||v>1))throw new TypeError('Invalid measured glyph mask');
    const mean=g.mask.reduce((a,b)=>a+b,0)/n, centered=g.mask.map(v=>v-mean), norm=Math.hypot(...centered);
    return {symbol:g.symbol,centered,norm,mask:g.mask};
  }).filter(t=>t.norm>1e-6);
  if(!templates.length)throw new RangeError('No structured glyph templates');
  const {x,y,columns,rows}=grid??{};
  if(![x,y,columns,rows].every(Number.isSafeInteger)||columns<1||rows<1)throw new RangeError('Explicit glyph grid required');
  region(f,{x,y,width:columns*w,height:rows*h});
  const {minCorrelation=.85,minContrast=2,maxPaper=.12,minDelta=.04}=options;
  if(![minCorrelation,minContrast,maxPaper,minDelta].every(Number.isFinite)||minCorrelation<=0||minCorrelation>1||minContrast<1||maxPaper<0||maxPaper>1||minDelta<=0||minDelta>1)throw new RangeError('Invalid thresholds');
  let matched=0,dark=0,contrastSum=0,correlationSum=0,darkPaperCells=0;
  for(let row=0;row<rows;row++)for(let col=0;col<columns;col++){
    const v=[];
    for(let j=0;j<h;j++)for(let i=0;i<w;i++)v.push(luminance(pixel(f,x+col*w+i,y+row*h+j)));
    const mean=v.reduce((a,b)=>a+b,0)/n, centered=v.map(t=>t-mean), norm=Math.hypot(...centered);
    // Independent darkness estimate for the denominator, including blank cells.
    const sorted=[...v].sort((a,b)=>a-b);
    const low=sorted.slice(0,Math.max(1,Math.floor(n*.25)));
    if(low.reduce((a,b)=>a+b,0)/low.length<=maxPaper)darkPaperCells++;
    if(norm<=1e-6)continue;
    let best=null;
    for(const t of templates){
      const corr=centered.reduce((s,p,i)=>s+p*t.centered[i],0)/(norm*t.norm);
      if(!best||corr>best.corr)best={t,corr};
    }
    if(best.corr<minCorrelation)continue;
    let ink=0,paper=0,iw=0,pw=0;
    for(let i=0;i<n;i++){const a=best.t.mask[i];ink+=a*v[i];iw+=a;paper+=(1-a)*v[i];pw+=1-a;}
    if(!iw||!pw)continue;
    ink/=iw;paper/=pw;
    const contrast=(ink+.05)/(paper+.05);
    if(ink-paper<minDelta||contrast<minContrast)continue;
    matched++;contrastSum+=contrast;correlationSum+=best.corr;
    if(paper<=maxPaper)dark++;
  }
  const cells=columns*rows;
  return {cells,matched,darkGlyphs:dark,darkPaperCells,glyphFraction:matched/cells,darkGlyphFraction:dark/cells,meanInkPaperContrast:matched?contrastSum/matched:null,meanCorrelation:matched?correlationSum/matched:null};
}
