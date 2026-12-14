/* Adapted from Godot 4.8-stable scene/3d/two_bone_ik_3d.cpp, _process_joints (position solver).
Copyright (c) 2014-present Godot Engine contributors (see AUTHORS.md).
Copyright (c) 2007-2014 Juan Linietsky, Ariel Manzur.
Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:
The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.
THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
*/
const V={add:(a,b)=>a.map((v,i)=>v+b[i]),sub:(a,b)=>a.map((v,i)=>v-b[i]),mul:(a,k)=>a.map(v=>v*k),dot:(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),len:a=>Math.hypot(...a)};
V.unit=(a,f=[1,0,0])=>V.len(a)>1e-9?V.mul(a,1/V.len(a)):f.slice();
export function twoBone(root,target,pole,L,M,previous=null){
 if(!(L>0&&M>0&&Number.isFinite(L+M))||![root,target,pole].every(a=>a.length===3&&a.every(Number.isFinite)))throw Error('Invalid IK inputs');
 const delta=V.sub(target,root),d=V.len(delta),u=V.unit(delta,previous?V.unit(V.sub(previous.end,root)):[1,0,0]);
 if(d>=L+M){const mid=V.add(root,V.mul(u,L));return {mid,end:V.add(mid,V.mul(u,M))};}
 const project=a=>V.sub(a,V.mul(u,V.dot(a,u)));
 let p=project(V.sub(pole,root));if(V.len(p)<1e-8&&previous)p=project(V.sub(previous.mid,root));if(V.len(p)<1e-8)p=project(Math.abs(u[1])<.9?[0,1,0]:[1,0,0]);p=V.unit(p);
 const l=Math.max(Math.abs(L-M),d),end=V.add(root,V.mul(u,l));
 if(l<1e-9)return {mid:V.add(root,V.mul(p,L)),end};
 const a=(l*l+L*L-M*M)/(2*l),h=Math.sqrt(Math.max(0,L*L-a*a)),center=V.add(root,V.mul(u,a));
 const plus=V.add(center,V.mul(p,h)),minus=V.sub(center,V.mul(p,h));
 const q=V.len(V.sub(pole,plus))-V.len(V.sub(pole,minus));
 return {mid:Math.abs(q)<1e-8&&previous?(V.len(V.sub(previous.mid,plus))<=V.len(V.sub(previous.mid,minus))?plus:minus):q<=0?plus:minus,end};
}
