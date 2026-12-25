// M11 original buildable entry assemblies. All pieces are boxes with exact local transforms and bounded shell clearances.
const m11Clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
function m11Bounds(o){let min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity],c=Math.cos(o.yaw),s=Math.sin(o.yaw),u=Math.cos(o.roll),v=Math.sin(o.roll);for(let X of [-o.w/2,o.w/2])for(let Y of [-o.h/2,o.h/2])for(let Z of [-o.d/2,o.d/2]){let x=u*X-v*Y,y=v*X+u*Y,p=[o.x+c*x+s*Z,o.y+y,o.z-s*x+c*Z];for(let k=0;k<3;k++){min[k]=Math.min(min[k],p[k]);max[k]=Math.max(max[k],p[k]);}}return{min,max};}
function m11Gap(a,b){return Math.max(...a.min.map((x,k)=>Math.max(b.min[k]-a.max[k],x-b.max[k])));}
function m11Plan(p,i){if(!Number.isInteger(i)||i<0||i>4||![p.xmin,p.xmax,p.front,p.back,p.h,...p.machine.min,...p.machine.max].every(Number.isFinite)||p.xmax<=p.xmin||p.front<=p.back||p.h<=0)throw Error('invalid building envelope');const{ xmin,xmax,front,back,h,machine}=p,w=xmax-xmin,cx=(xmin+xmax)/2,frontGap=front-machine.max[2],roofGap=h-machine.max[1];if(frontGap<.55||roofGap<.91||machine.min[2]-back<.55)throw Error('insufficient existing clearances');let parts=[],doors=[],windows=[],component='';
const add=(kind,mat,x,y,z,W,H,D,yaw=0,roll=0)=>{if(![x,y,z,W,H,D,yaw,roll].every(Number.isFinite)||Math.min(W,H,D)<=0)throw Error('invalid entry piece');let o={kind,mat,x,y,z,w:W,h:H,d:D,yaw,roll,component};let b=m11Bounds(o);if(b.min[0]<xmin-1e-6||b.max[0]>xmax+1e-6||b.min[1]<-1e-6||b.max[1]>h+1e-6||b.min[2]<back-1e-6||b.max[2]>front+1e-6||m11Gap(b,machine)<.07)throw Error('entry piece violates physical envelope: '+kind);parts.push(o);return o;};
const leaf=m11Clamp(w*.137,.90,1.30),doorH=2.74+(i%3)*.21,base=.13,hingeZ=front-.16,theta=Math.asin(Math.min(.29/leaf,Math.max(.10,(frontGap-.31)/leaf))),wood=i%3,grilleH=.61+(i%2)*.06,post=.15;
for(let s of [1,-1]){component=s===1?'Левая деревянная створка с решёткой':'Правая деревянная створка с решёткой';let hx=s===1?xmin+.28:xmax-.28,yaw=s*theta;const local=(kind,mat,x,y,z,W,H,D,roll=0)=>{let c=Math.cos(yaw),u=Math.sin(yaw);return add(kind,mat,hx+c*s*x+u*z,y,hingeZ-u*s*x+c*z,W,H,D,yaw,s*roll);};
 add('Стойка деревянной дверной коробки',wood,hx,base+doorH/2,hingeZ,post,doorH+.18,.13);
 // Actual open timber leaf: stiles/rails, separate boards, upper open grille. No wall behind it.
 let inner=leaf-.18,lowH=doorH-grilleH-.22,plankN=5+i%3,pw=(inner-(plankN-1)*.016)/plankN;
 for(let j=0;j<plankN;j++){let wave=Math.sin(i*3.7+j*2.17+s),jitter=.0045*wave,W=pw*(.955+.028*Math.cos(i+j*1.73)),H=lowH-.018-.035*(.5+.5*Math.sin(j*1.91+i));local('Доска состаренной створки',wood,.09+pw*.5+j*(pw+.016)+jitter,base+.10+H*.5,.003*wave,W,H,.071+.004*Math.cos(j+i));}
 for(let x of [.065,leaf-.065])local('Стойка дверной створки',wood,x,base+doorH*.5,0,.13,doorH,.11);
 for(let y of [base+.06,base+lowH+.15,base+doorH-.06])local('Поперечная деревянная балка двери',wood,leaf*.5,y,0,leaf,.12,.11);
 let bottom=base+lowH+.21,top=base+doorH-.13,gh=top-bottom;
 for(let j=1;j<=3+(i%2);j++)local('Настоящий железный прут решётки',3,.12+(leaf-.24)*j/(4+i%2),(bottom+top)/2,.026,.035,gh,.035);
 local('Поперечина дверной решётки',3,leaf*.5,(bottom+top)/2,.028,leaf-.22,.034,.035);
 // A real diagonal brace lies on the timber faces, no independent animation or clipping into machinery.
 let dx=leaf-.25,dy=lowH-.29,br=Math.hypot(dx,dy),roll=Math.atan2(dy,dx);local('Косая деревянная раскосина',wood,leaf*.5,base+.10+lowH*.5,.076,br,.105,.065,s===1?roll:-roll);
 for(let y of [base+.34,base+lowH-.10])local('Кованый дверной шарнир',3,.20,y,.085,.30,.065,.045);
 local('Железная ручка створки',3,leaf-.20,base+1.15,.089,.12,.065,.065);
 // External frame lintel only above the leaf, central service bay stays open.
 add('Деревянная перемычка дверной коробки',wood,hx+s*leaf*.5,base+doorH+.15,hingeZ,leaf+.14,.14,.13);
 doors.push({hinge:[hx,base,hingeZ],width:leaf,height:doorH,angle:yaw,grille:true,plankN});
}
// High, real transom panes above the actual machine. Frame/grilles occupy open air, no false wall behind them.
let n=3+(i%3),span=w-1.20,cell=span/n,wh=Math.min(.56,roofGap-.52),wy=h-.61,z=front-.17;
for(let j=0;j<n;j++){component='Верхняя оконная фрамуга '+(j+1);let x=cx-span/2+(j+.5)*cell,ww=cell-.09,frame=.075;for(let s of [-1,1]){add('Стойка деревянной фрамуги',wood,x+s*(ww/2-frame/2),wy,z,frame,wh,.115);add('Перекладина деревянной фрамуги',wood,x,wy+s*(wh/2-frame/2),z,ww-2*frame,frame,.115);}let glass=(j+i)%4!==0;if(glass)add('Настоящее стекло фрамуги',4+(i+j)%2,x,wy,z-.044,ww-2*frame,wh-2*frame,.025);for(let k of [-1,0,1])add('Прут решётки верхнего окна',3,x+k*ww*.22,wy,z+.045,.032,wh-2*frame,.035);windows.push({kind:'front transom',x,y:wy,z,width:ww,height:wh,glass,grille:true});}
// Preserve roof, reveal genuine timber purlins in original clearance above all moving equipment.
let spanZ=Math.min(5.4,front-back-.45),rz=front-.25-spanZ*.5;
for(let s of [-1,0,1]){component='Деревянный кровельный прогон '+(s+2);add('Деревянный прогон под старой кровлей',wood,cx+s*w*.27,h-.36,rz,.16,.16,spanZ);}
// A rear transom fits the existing real gap between original masonry belts (.64h.. .72h).
let rh=h*.08-.07,ry=h*.68,rs=w-1.95,rc=rs/3,rz2=back+.13;
for(let j=0;j<3;j++){component='Заднее окно с решёткой '+(j+1);let x=cx-rs/2+(j+.5)*rc,ww=rc-.08;for(let s of [-1,1]){add('Стойка заднего оконного переплёта',wood,x+s*(ww/2-.035),ry,rz2,.07,rh,.09);add('Балка заднего оконного переплёта',wood,x,ry+s*(rh/2-.035),rz2,ww-.14,.07,.09);}if((j+i)%3!==0)add('Стекло задней фрамуги',5,x,ry,rz2+.033,ww-.14,rh-.14,.022);for(let k of [-1,1])add('Решётка заднего окна',3,x+k*ww*.24,ry,rz2-.045,.034,rh-.14,.034);windows.push({kind:'rear transom',x,y:ry,z:rz2,width:ww,height:rh,glass:(j+i)%3!==0,grille:true});}
let minGap=Math.min(...parts.map(o=>m11Gap(m11Bounds(o),machine))),minBay=w-2*(.28+leaf*Math.cos(theta)+.08);return{parts,doors,windows,minGap,centralOpenWidth:minBay,roofBeams:3,frontGap,roofGap,style:wood};}
