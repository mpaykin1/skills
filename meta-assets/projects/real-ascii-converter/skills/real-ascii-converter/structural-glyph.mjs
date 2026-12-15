// Original WebGL2 building block; no third-party source copied.
// Not wired into the converter yet. All coordinates are rest/material space.
// Integrate inside the existing material shader; no screen texture or time seed.
export const structuralGlyphGLSL = `
float raStableThreshold(ivec2 cell) {
    // 4x4 ordered threshold, positive modulo for negative world cells.
    ivec2 p = (cell % 4 + 4) % 4;
    int x = p.x, y = p.y;
    int a = ((x & 1) ^ (y & 1))*2 + (y & 1);
    int b = (((x >> 1) & 1) ^ ((y >> 1) & 1))*2 + ((y >> 1) & 1);
    return (float(4*a + b)+0.5)/16.0;
}
// Axial edge direction in local tangent plane, modulo 180 degrees.
// 0 horizontal, 1 rising diagonal, 2 vertical, 3 falling diagonal.
// direction is a tangent along the edge, not its gradient.
int raEdgeBin(vec2 direction) {
    if(dot(direction,direction)<1e-10) return -1;
    float a = mod(atan(direction.y,direction.x)+3.14159265,3.14159265);
    return int(floor(a*1.27323954+0.5)) % 4;
}
// Compare normalized shape descriptor against glyph candidates.
// x=coverage, yz=centroid, w=anisotropy (all [0,1]).
// Atlas features are precomputed once; structural data comes from material
// or rest-space geometry, never from a final RGB screen image.
float raGlyphCost(vec4 target, vec4 glyph, vec4 weights) {
    vec4 d=target-glyph;
    return dot(weights,d*d);
}
// 0..n-1 indices in material-specific coverage-sorted glyph palette.
int raCoverageIndex(float coverage, int n, ivec2 cell) {
    if(n<=1) return 0;
    float s=clamp(coverage,0.0,1.0)*float(n-1);
    return min(n-1,int(floor(s))+int(fract(s)>raStableThreshold(cell)));
}
// For candidate pairs with calibrated coverage: resolve tone independently
// of the glyph silhouette. Values are linear RGB, output is not gamma-coded.
vec3 raGlyphColor(vec3 lit, float mask, float coverage, float contrast) {
    return clamp(lit*(1.0+clamp(contrast,0.0,0.3)*(mask-coverage)),0.0,1.0);
}
`;

// Precompute glyph descriptors from a normalized monochrome mask.
// Input one glyph mask, row-major, values in [0,1]. Coordinates y increase up.
// Use identical convention for the target geometry descriptor.
export function glyphDescriptor(mask,width,height) {
    if(!Number.isInteger(width)||!Number.isInteger(height)||width<1||height<1||mask.length!==width*height) throw new RangeError("invalid glyph dimensions");
    let m=0,sx=0,sy=0,sxx=0,syy=0,sxy=0;
    for(let j=0;j<height;j++)for(let i=0;i<width;i++){
        const v=mask[j*width+i];
        if(!Number.isFinite(v)||v<0||v>1) throw new RangeError("invalid mask sample");
        const x=(i+.5)/width,y=(j+.5)/height;
        m+=v;sx+=v*x;sy+=v*y;sxx+=v*x*x;syy+=v*y*y;sxy+=v*x*y;
    }
    if(m===0)return [0,.5,.5,0];
    const cx=sx/m,cy=sy/m,xx=Math.max(0,sxx/m-cx*cx),yy=Math.max(0,syy/m-cy*cy),xy=sxy/m-cx*cy;
    const tr=xx+yy,anis=tr>1e-10?Math.min(1,Math.hypot(xx-yy,2*xy)/tr):0;
    return [m/(width*height),cx,cy,anis];
}
