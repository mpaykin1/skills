// HYBRID morphogenesis: bounded deterministic L-system and staged 3D growth.
// Original implementation of the classic parallel-rewriting algorithm.
function hyGrowGrammar(axiom,rules,n){let word=axiom;for(let i=0;i<n;i++){word=Array.from(word,c=>rules[c]??c).join('');if(word.length>4096)throw Error('growth grammar budget')}return word;}
function hyMorphBatches(){
 const groups=new Map();
 // All vertices retain rest positions. A segment has one root and one time interval.
 function meshPart(id,mat,mode,root,start,end,shape,instances){let key=id+'|'+mat;let g=groups.get(key);if(!g){g={id,mat,mode,v:[],meta:[],instances};groups.set(key,g)}let a=[];shape(a);g.v.push(...a);for(let i=0;i<a.length;i+=4)g.meta.push(...root,start,end);}
 const at=(x,z,s,yaw,phase)=>I(x,land(x,z)+.045,z,s,yaw,phase,1,1);
 const plants=Array.from({length:11},(_,i)=>at(2.1+(i%4)*1.23,5.1+Math.floor(i/4)*1.38,.75+.22*Math.sin(i*3+1),i*2.399,(i%5)*.035));
 const fungi=Array.from({length:13},(_,i)=>at(-5.2+(i%5)*.7,5.0+Math.floor(i/5)*.83,.67+.22*Math.cos(i*2),i*2.399,(i%6)*.028));
 const minerals=Array.from({length:8},(_,i)=>at(8.0+(i%4)*1.25,4.6+Math.floor(i/4)*1.2,.78+.3*Math.sin(i*2+1),i*2.399,(i%4)*.035));
 const gate=[at(4.2,9.0,1.0,0,.025)];
 const plus=(a,b)=>a.map((v,i)=>v+b[i]),times=(a,s)=>a.map(v=>v*s);
 function segment(id,mat,mode,A,B,r0,r1,s,e,inst){meshPart(id,mat,mode,A,s,e,v=>tube(v,A,B,r0,r1,7,0,1),inst)}
 // Tree: parallel rewrite, 3D turtle, recursive tips and delayed leaves.
 let word=hyGrowGrammar('X',{X:'F[+X][-X]FX'},3),stack=[],pos=[0,0,0],yaw=0,pitch=0,dep=0,age=0,serial=0;
 for(let c of word){if(c==='['){stack.push([pos,yaw,pitch,dep,age]);dep++}else if(c===']'){[pos,yaw,pitch,dep,age]=stack.pop()}else if(c==='+'||c==='-'){yaw+= (c==='+'?1:-1)*(1.1+dep*.33)+serial*.31;pitch=Math.min(1.17,.48+dep*.25)}else if(c==='F'){let l=.43*Math.pow(.76,dep),d=[Math.sin(pitch)*Math.cos(yaw),Math.cos(pitch),Math.sin(pitch)*Math.sin(yaw)],B=plus(pos,times(d,l));let end=Math.min(.77,age+.088),r=.065*Math.pow(.57,dep)*Math.max(.45,1-pos[1]*.14);segment('tree.branch',4,18,pos,B,r,r*.76,age,end,plants);pos=B;age=end;serial++;}else if(c==='X'){let root=pos.slice();meshPart('tree.leaf',2,18,root,Math.min(.8,age),Math.min(.98,age+.19),v=>{for(let j=0;j<5;j++){let a=j*2.399;let tip=plus(root,[.22*Math.cos(a),.16+.04*j,.22*Math.sin(a)]);tube(v,root,tip,.046,.004,5,0,1)}},plants)}}
 // Crystals: six-sided faceted prisms, growth begins from each mineral seed.
 for(let j=0;j<7;j++){let a=j*2.399,r=j===0?0:.19+.025*j,A=[r*Math.cos(a),0,r*Math.sin(a)],h=j===0?1.95: .65+.12*(j%4),B=plus(A,[Math.cos(a)*h*.2,h,Math.sin(a)*h*.2]),C=plus(A,times(B.map((v,i)=>v-A[i]),.76));let start=.04+j*.065;meshPart('crystal.spire',20,19,A,start,start+.38,v=>{tube(v,A,C,.14,.115,6);tube(v,C,B,.115,0,6)},minerals)}
 // Mycelium: a branching ground network, then stems and radial mushroom gills.
 for(let j=0;j<8;j++){let a=j*2.399,P=[0,.018,0];for(let k=0;k<4;k++){let g=(k+1)/4,Q=[Math.cos(a+.25*Math.sin(k))*g*.53,.025,Math.sin(a+.25*Math.sin(k))*g*.53];segment('fungus.hypha',21,20,P,Q,.015*(1-.12*k),.009,.035+k*.075,.15+k*.075,fungi);P=Q;}}
 for(let j=0;j<3;j++){let a=j*2.399,A=[.17*Math.cos(a),0,.17*Math.sin(a)],h=.42+j*.12,B=plus(A,[.02,h,.015]),r=.15+j*.025;segment('fungus.stem',18,20,A,B,.036,.023,.34+j*.055,.57+j*.055,fungi);meshPart('fungus.cap',22,20,B,.57+j*.055,.88+j*.035,v=>{const N=14;for(let k=0;k<N;k++){let a=k*TAU/N,b=(k+1)*TAU/N;let P=(rr,t,y)=>V(B[0]+rr*Math.cos(t),B[1]+y,B[2]+rr*Math.sin(t));quadM(v,P(r,a,0),P(r,b,0),P(r*.62,b,r*.49),P(r*.62,a,r*.49));tri(v,P(r*.62,a,r*.49),P(r*.62,b,r*.49),P(0,0,r*.68));tri(v,P(0,0,-.025),P(r,b,0),P(r,a,0));}},fungi);}
 // Living architecture: paired segmented ribs grow from foundations and meet in the crown.
 for(let side of [-1,1]){for(let k=0;k<12;k++){let P=k=>{let a=k/12*Math.PI*.5;return [side*1.65*Math.cos(a),.10+2.9*Math.sin(a),0]};let A=P(k),B=P(k+1),start=.05+k*.058;meshPart('arch.ribs',5,21,A,start,start+.09,v=>{tube(v,A,B,.22,.22,8);for(let z of [-.24,.24])tube(v,plus(A,[0,0,z]),plus(B,[0,0,z]),.06,.06,5)},gate);if(k%3===0){let C=plus(A,[side*.48,.32,.0]);segment('arch.buttress',6,21,A,C,.13,.025,start+.08,start+.2,gate)}}}
 meshPart('arch.crown',20,21,[0,2.98,0],.79,.99,v=>{tube(v,[0,2.98,0],[0,3.62,0],.28,.015,6);for(let side of [-1,1])tube(v,[0,3.0,0],[side*.38,3.4,0],.1,.01,6)},gate);
 for(const g of groups.values())batch(g.v,g.mat,g.mode,g.instances,g.meta,g.id);
 return groups;
}
hyMorphBatches();
