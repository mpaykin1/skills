import * as T from 'three';
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
const S=(a,b,x)=>T.MathUtils.smoothstep(x,a,b);
export function decode(s){let raw=Uint8Array.from(atob(s),c=>c.charCodeAt(0)),d=new DataView(raw.buffer),v=d.getUint32(0,true),i=d.getUint32(4,true),off=8;
 function read(count,dim,size,signed,scale){let out=scale===0?new Uint16Array(count*dim):new Float32Array(count*dim);let mask=size===1?255:65535,sign=(mask+1)>>>1;for(let c=0;c<dim;c++){let prev=0;for(let n=0;n<count;n++){let q=raw[off+c*count+n];if(size===2)q|=raw[off+(dim+c)*count+n]<<8;prev=(prev+q)&mask;let x=signed&&prev>=sign?prev-mask-1:prev;out[n*dim+c]=scale?x/scale:x;}}off+=count*dim*size;return out;}
 let pa=read(v,3,2,true,30000),na=read(v,3,1,true,127),uv=read(v,2,2,true,32767),ix=read(i,1,2,false,0);
 if(off!==raw.length)throw Error('invalid source packet');let g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pa,3));g.setAttribute('normal',new T.BufferAttribute(na,3));g.setAttribute('uv',new T.BufferAttribute(uv,2));g.setIndex(new T.BufferAttribute(ix,1));g.computeBoundingBox();return g;}
function mesh(g,m){let o=new T.Mesh(g,m);o.castShadow=o.receiveShadow=true;return o;}
export function make(asset,mat){let p=asset.params,g=Object.fromEntries(Object.entries(asset.regions).map(([k,v])=>[k,decode(v)])),root=new T.Group(),body=new T.Group();root.add(body);let front=mesh(g.front,mat),back=mesh(g.back,mat),orn=mesh(g.ornament,mat),head=new T.Group(),face=mesh(g.head,mat);
 const sc=.83, base=.32, frontY=base-p.leg*.76, headPivot=p.head-.015;
 front.scale.set(1.12,.76,1.04);front.position.set(0,frontY,p.row*.79);body.add(front);
 back.scale.set(1.12,1.34,1.62);back.position.set(0,.435,-.06);body.add(back);
 const rear=mesh(g.back,mat);rear.scale.set(.87,1.05,.62);rear.position.set(0,.388,-.245);body.add(rear);
 orn.scale.set(1.00,1.00,1.00);orn.position.set(0,(asset.key==='foundry-109'?.535:.475)-g.ornament.boundingBox.min.y,-.18);body.add(orn);
 head.position.set(0,frontY+headPivot*.76,p.row*.79);face.position.y=-headPivot;face.scale.set(1.05,1.00,1.05);head.add(face);body.add(head);
 let legs=[];for(let row=0;row<2;row++)for(let side of [-1,1]){
 if(row===1){const hipCase=mesh(g.back,mat);hipCase.scale.set(.40,.48,.46);hipCase.position.set(side*(asset.key==='rootwood-83'?.11:.135),asset.key==='rootwood-83'?.329:.365,-p.row*.95);body.add(hipCase);}let G=g[side<0?'legL':'legR'].clone(),pa=G.attributes.position,na=G.attributes.normal;const sx=asset.key==='rootwood-83'?1.28:1.12,sy=.84,sz=1.16;for(let j=0;j<pa.count;j++){pa.setXYZ(j,pa.getX(j)*sx,pa.getY(j)*sy,pa.getZ(j)*sz);let q=V(na.getX(j)/sx,na.getY(j)/sy,na.getZ(j)/sz).normalize();na.setXYZ(j,...q.toArray())}
 const rest=[V(0,p.hipY*sy,0),V(0,p.knee*sy,0),V(0,p.ankle*sy,0)],ids=[],ws=[];for(let j=0;j<pa.count;j++){let y=pa.getY(j)/sy,k=S(p.knee-.028,p.knee+.028,y),a=S(p.ankle+.015,p.ankle+.042,y);ids.push(0,1,2,0);ws.push(k,(1-k)*a,(1-k)*(1-a),0)}G.setAttribute('skinIndex',new T.Uint16BufferAttribute(ids,4));G.setAttribute('skinWeight',new T.Float32BufferAttribute(ws,4));let sk=new T.SkinnedMesh(G,mat);sk.castShadow=sk.receiveShadow=true;sk.frustumCulled=false;root.add(sk);let bones=rest.map((r,i)=>{let b=new T.Bone();b.name='leg_'+row+'_'+side+'_'+i;b.position.copy(r);sk.add(b);return b});sk.updateMatrixWorld(true);sk.bind(new T.Skeleton(bones));legs.push({row,side,sk,bones,rest,hipX:side*(asset.key==='rootwood-83'?.116:.147),rowZ:(row?-.97:.86)*p.row});}
 return {root,body,head,legs,p,asset};}
function ik(h,f,a,b,pole){let dv=f.clone().sub(h),d=dv.length();if(d>=a+b-1e-6||d<=Math.abs(a-b)+1e-6)throw Error('unreachable '+d+' ['+a+','+b+']');let u=dv.divideScalar(d),v=pole.clone().addScaledVector(u,-pole.dot(u)).normalize(),along=(a*a-b*b+d*d)/(2*d);return h.clone().addScaledVector(u,along).addScaledVector(v,Math.sqrt(a*a-along*along));}
const down=V(0,-1,0);
// C1 body trajectory: load, animated extension, ballistic flight, landing absorption, recovery.
// Vertical flight acceleration exactly constant in normalized height per cycle^2.
// Foot contact is explicit; all source-deformed sole vertices are observed by CPU audit.
const hermite=(x0,x1,m0,m1,u)=>{let u2=u*u,u3=u2*u;return (2*u3-3*u2+1)*x0+(u3-2*u2+u)*m0+(-2*u3+3*u2)*x1+(u3-u2)*m1;};
export function jumpState(t){const launch=.34,land=.70,H=.115,d=land-launch,v=4*H/d;let y=0,foot=0,air=false,tuck=0,stage='load';
 if(t<.19){y=-.047*S(0,.19,t);}
 else if(t<launch){let u=(t-.19)/(launch-.19);y=hermite(-.047,0,0,v*(launch-.19),u);stage='extension';}
 else if(t<land){let u=(t-launch)/d;y=4*H*u*(1-u);tuck=.024*16*u*u*(1-u)*(1-u);foot=y+tuck;air=true;stage='ballistic';}
 else if(t<.84){let u=(t-land)/(.84-land);y=hermite(0,-.047,-v*(.84-land),0,u);stage='absorb';}
 else{y=-.047*(1-S(.84,1,t));stage='recover';}
 return {y,foot,air,tuck,stage,acceleration:-8*H/(d*d),launch,land};}

function path(q,duty,stride,lift){if(q<duty)return {z:stride*(duty*.5-q),y:0,stance:true};let t=(q-duty)/(1-duty),s=t*t*(3-2*t);return {z:stride*duty*(s-.5),y:lift*16*t*t*(1-t)*(1-t),stance:false}}
export function animate(m,action,phase){let t=((phase%1)+1)%1,run=action==='run',move=run||action==='walk',stride=run?.13:.095,duty=run?.51:.78,lift=run?.055:.036,bob=move?-.009-.008*Math.cos(t*4*Math.PI):.004*Math.sin(t*2*Math.PI);
 let attack=action==='attack',load=attack?S(.03,.18,t)*(1-S(.24,.38,t)):0,thrust=attack?S(.26,.46,t)*(1-S(.63,.83,t)):0;let jumping=action==='jump',js=jumping?jumpState(t):null;let by=jumping?js.y:bob-.035*load-.012*thrust, bz=.038*thrust-.022*load;
 m.body.position.set(0,by,bz);m.head.rotation.x=-(.07*load)+.09*thrust+.023*Math.sin(t*2*Math.PI);
 let result=[];for(let leg of m.legs){let {row,side,bones,rest}=leg;let ph=run?((row===0)===(side<0)?0:.5):(row===0?(side<0?0:.5):(side<0?.75:.25));let q=(t+ph)%1,fp=move?path(q,duty,stride,lift):{y:0,z:0,stance:true};
 if(jumping)fp={y:js.foot,z:0,stance:!js.air};
 if(attack&&row===0&&side===1){if(t>=.22&&t<.48){let w=(t-.22)/.26;fp={y:.066*16*w*w*(1-w)*(1-w),z:.10*S(0,1,w),stance:false}}else if(t>=.48&&t<.65)fp={y:0,z:.10,stance:true};else if(t>=.65&&t<.94){let w=(t-.65)/.29;fp={y:.05*16*w*w*(1-w)*(1-w),z:.10*(1-S(0,1,w)),stance:false}}}
 let a=rest[0].distanceTo(rest[1]),b=rest[1].distanceTo(rest[2]),hy=rest[0].y-.035+by,hip=V(leg.hipX,hy,leg.rowZ+bz),foot=V(leg.hipX+side*.014,rest[2].y+fp.y,leg.rowZ+fp.z),knee=ik(hip,foot,a,b,V(side*.12,0,row===0?-.95:.95));
 let targets=[hip,knee,foot],dirs=[knee.clone().sub(hip).normalize(),foot.clone().sub(knee).normalize(),down];for(let j=0;j<3;j++){bones[j].position.copy(targets[j]);bones[j].quaternion.setFromUnitVectors(down,dirs[j]);}
 result.push({row,side,stance:fp.stance,lift:fp.y,hip,knee,foot,a,b});}
 m.root.updateMatrixWorld(true);return result;}
