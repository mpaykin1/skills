// Water2 flow phase adapter, based on three.js examples/jsm/objects/Water2.js.
// MIT License, Copyright (c) 2010-2026 three.js authors.
// Permission is hereby granted, free of charge, to any person obtaining a copy
// of this software and associated documentation files (the "Software"), to deal
// in the Software without restriction, including without limitation the rights
// to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
// copies of the Software, and to permit persons to whom the Software is
// furnished to do so, subject to the following conditions:
// The above copyright notice and this permission notice shall be included in
// all copies or substantial portions of the Software.
// THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
// IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
// FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
// AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
// LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
// OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
// THE SOFTWARE.
// Procedural flow map in world coordinates. No new texture or render pass.
vec2 hyWaterFlow(vec2 p,vec2 direction){
 float phase=sin(p.x*.43+sin(p.y*.51)*1.3);
 return direction*(.88+.22*cos(p.y*.72+p.x*.18))
        +vec2(-direction.y,direction.x)*(.24*phase);
}
// Two staggered Water2 phases. The resetting phase has zero contribution.
vec2 hyFlowPair(vec2 uv,vec2 flow,float seconds,float cycle){
 float halfCycle=cycle*.5;
 float offset0=mod(seconds,cycle);
 float offset1=mod(offset0+halfCycle,cycle);
 float blend=abs(halfCycle-offset0)/halfCycle;
 blend=blend*blend*(3.-2.*blend);
 vec2 a=texture(uCausticAtlas,uv-flow*offset0).rg;
 vec2 b=texture(uCausticAtlas,uv-flow*offset1+vec2(.371,.193)).gr;
 return mix(a,b,blend);
}
vec2 hyWaterDetail(vec2 p,vec2 dir,float seconds,float scale,float cycle){
 vec2 d=hyFlowPair(p*scale,hyWaterFlow(p,dir)*scale,seconds,cycle);
 return vec2(min(d.x,d.y)*.76+max(d.x,d.y)*.24,max(d.x,d.y));
}
float hyFlowFoam(float shore,vec2 p,float seconds,float detail){
 float d=shore-.11*sin(seconds*1.7+p.y*.6);
 float band=exp(-abs(d)*5.5)*smoothstep(-.25,.02,shore);
 return band*(.22+.78*smoothstep(.12,.55,detail));
}
