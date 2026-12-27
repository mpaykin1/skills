import * as T from 'three'
import {mat,paint,repeat,random,pi,tau,cos,sin,clamp} from './form.js'

const rand=random(12313)
export function circle(c,x,y,r,color) {
  c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,tau);c.fill()
}
export function line(c,x,y,a,b,w,color) {
  c.strokeStyle=color;c.lineWidth=w
  c.beginPath();c.moveTo(x,y);c.lineTo(a,b);c.stroke()
}
export function polygon(c,points,color,stroke,width=1) {
  c.beginPath()
  points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y))
  c.closePath()
  if(color){c.fillStyle=color;c.fill()}
  if(stroke){c.lineWidth=width;c.strokeStyle=stroke;c.stroke()}
}
export function sparkle(c,x,y,r,color,n=4,k=.21) {
  const pattern=[]
  for(let i=0;i<2*n;i++){
    const a=pi*i/n,b=i%2?r*k:r
    pattern.push([x+b*sin(a),y+b*cos(a)])
  }
  polygon(c,pattern,color)
}
export function snowflake(c,x,y,r,color) {
  c.save();c.translate(x,y)
  c.lineCap='round'
  for(let i=0;i<6;i++) {
    c.rotate(pi/3)
    line(c,0,0,r,0,.052*r,color)
    for(const d of [-1,1]){
      line(c,.58*r,0,.83*r,.22*d*r,.05*r,color)
      line(c,.36*r,0,.55*r,.15*d*r,.042*r,color)
    }
    circle(c,r,0,.053*r,color)
    circle(c,r*.8,r*.46,.035*r,color)
  }
  c.restore()
}
export function grain(c,amount=24) {
  const {width:w,height:h}=c.canvas
  const pix=c.getImageData(0,0,w,h),a=pix.data
  for(let i=0;i<a.length;i+=4) {
    const v=(rand()+rand()-1)*amount
    a[i]+=v;a[i+1]+=v;a[i+2]+=v
  }
  c.putImageData(pix,0,0)
}
export function mottled(c,base='#c8c0b9',intensity=.24){
  const w=c.canvas.width,h=c.canvas.height
  c.fillStyle=base;c.fillRect(0,0,w,h)
  const noise=document.createElement('canvas'),ctx=noise.getContext('2d')
  for(let n=5;n<=w;n*=2) {
    noise.width=n;noise.height=n
    const px=ctx.createImageData(n,n),a=px.data
    for(let i=0;i<a.length;i+=4){
      a[i]=a[i+1]=a[i+2]=rand(0,256);a[i+3]=255
    }
    ctx.putImageData(px,0,0)
    c.globalAlpha=intensity; c.drawImage(noise,0,0,w,h)
    intensity*=.84
  }
  c.globalAlpha=1
}
function timber(wide) {
  return paint(1536,1024,(c,w,h)=>{
    const rows=wide?8:1,row=h/rows
    for(let i=0;i<rows;i++){
      const y=row*i
      const color=c.createLinearGradient(0,y,0,y+row)
      const light=rand(31,42)
      for(let j=0;j<=16;j++)color.addColorStop(j/16,'hsl('+rand(17,26)+' 43% '+(light+rand(-4,4))+'%)')
      c.fillStyle=color;c.fillRect(0,y,w,row)
      for(let n=0;n<row*2.7;n++){
        const dy=rand(0,row),offset=rand(-w*.26,w*.76)
        const alpha=rand(.018,.19)
        c.strokeStyle=n%3?'rgba(26,7,3,'+alpha+')':'rgba(255,214,129,'+alpha+')'
        c.lineWidth=rand(.35,2.4)
        c.beginPath()
        for(let x=offset;x<w;x+=15){
          c.lineTo(x,y+dy+Math.sin(dy*.011+x*.016)*3.2+Math.sin(dy*.07+x*.05)*1.6+rand(-.43,.43))
        }
        c.stroke()
      }
      for(let n=0;n<5;n++){
        const x=rand(0,w),cy=rand(y+23,y+row-23)
        for(let k=1;k<14;k++){
          c.beginPath();c.ellipse(x,cy,k*rand(4,6),k*rand(.83,1.08),.02,0,tau)
          c.strokeStyle='rgba(53,21,6,'+(.3-k*.02)+')'; c.stroke()
        }
      }
      if(wide){
        const x=rand(.12,.87)*w
        line(c,0,y,w,y,5,'#2c100b');line(c,0,y+3,w,y+3,1.9,'#c89461')
        line(c,x,y,x,y+row,3.8,'#2c100b')
        for(const s of [-1,1])for(const dy of [17,row-17])circle(c,x+s*14,y+dy,2.3,'#421d10')
      }
    }
    grain(c,15)
  })
}
function textile(c,w,h,step=5,alpha=.16) {
  c.globalAlpha=alpha
  for(let x=0;x<w;x+=step){
    line(c,x,0,x,h,step*.28,'#170500');line(c,x+step/2,0,x+step/2,h,step*.25,'#ede3ce')
  }
  for(let y=0;y<h;y+=step){
    line(c,0,y,w,y,step*.28,'#170500');line(c,0,y+step/2,w,y+step/2,step*.25,'#f8e5cb')
  }
  c.globalAlpha=1;grain(c,22)
}
function medallion(c,x,y,r,rich) {
  c.save();c.translate(x,y);c.scale(r/100,r/100)
  const cream='#e0b577',navy='#183041',red='#922836',blue='#538487'
  sparkle(c,0,0,105,cream,8,.61)
  sparkle(c,0,0,99,navy,8,.62)
  sparkle(c,0,0,87,red,8,.69)
  sparkle(c,0,0,73,cream,8,.63)
  sparkle(c,0,0,64,blue,8,.61)
  sparkle(c,0,0,45,navy,8,.56)
  circle(c,0,0,16,cream)
  sparkle(c,0,0,12,red,8,.7)
  if(rich)for(let i=0;i<8;i++){
    c.rotate(pi/4)
    for(const d of [-1,1]){
      circle(c,d*15,65,3,cream)
      polygon(c,[[d*20,42],[d*24,49],[d*27,45],[d*29,37]],cream)
    }
    sparkle(c,0,75,10,cream,4,.34)
    circle(c,0,31,3,red)
  }
  c.restore()
}
function carpet() {
  return paint(2048,1536,(c,w,h)=>{
    c.fillStyle='#8c2431';c.fillRect(0,0,w,h)
    const navy='#142c40',gold='#deac65',red='#8e2930'
    for(let n=0;n<4;n++){
      const a=n%2?h:w
      for(const [y,s,col] of [[0,198,gold],[6,185,navy],[17,162,red],[26,142,gold],[31,132,navy],[67,61,red],[73,50,gold],[80,35,navy],[205,3,gold],[235,6,navy]]){
        c.fillStyle=col;c.fillRect(y,y,a-y*2,s)
      }
      for(let x=98;x<a-80;x+=128)medallion(c,x,97,62,false)
      for(let x=25;x<a;x+=32) {
        sparkle(c,x,14,9,gold);sparkle(c,x,183,8,gold);sparkle(c,x,222,10,gold,4,.44)
      }
      c.translate(a,0);c.rotate(pi/2)
    }
    c.save();c.beginPath();c.rect(245,245,w-490,h-490);c.clip()
    for(let i=-6;i<=6;i++)for(let j=-5;j<=5;j++){
      const x=w/2+i*172+(j%2)*86,y=h/2+j*126
      medallion(c,x,y,43,false)
      sparkle(c,x+85,y,23,'#c08c5b',8,.46)
      for(let k=-1;k<=1;k+=2){
        polygon(c,[[x+45*k,y+14],[x+58*k,y+42],[x+45*k,y+56],[x+35*k,y+41]],'#4e7676',gold,2)
        line(c,x+45*k,y+14,x+45*k,y+56,3,red)
        circle(c,x+22*k,y+58,6,gold)
      }
    }
    c.restore()
    for(const s of [-1,1])medallion(c,w/2+s*510,h/2,170,true)
    medallion(c,w/2,h/2,429,true)
    medallion(c,w/2,h/2,115,true)
    textile(c,w,h,4,.15)
    for(let i=0;i<44000;i++){
      const x=rand(0,w),y=rand(0,h)
      line(c,x,y,x+rand(-2,2),y+rand(2,7),1,rand()<.5?'#ffecca4d':'#12091a66')
    }
  })
}
function wallpaper() {
  return paint(512,512,(c,w,h)=>{
    c.fillStyle='#244249';c.fillRect(0,0,w,h)
    for(let i=-1;i<4;i++)for(let j=-1;j<4;j++) {
      const x=i*256+j%2*128,y=j*256
      c.save();c.translate(x,y)
      for(let a=0;a<4;a++){
        c.rotate(pi/2)
        c.strokeStyle='#857045';c.lineWidth=2
        c.beginPath();c.moveTo(0,115);c.bezierCurveTo(25,65,65,41,128,0);c.stroke()
        c.beginPath();c.moveTo(0,70);c.bezierCurveTo(60,0,67,81,39,50);c.stroke()
        c.fillStyle='#46605a'
        for(let k=0;k<4;k++){
          c.beginPath();c.ellipse(7+k*8,23+k*11,5,12,1.03,0,tau);c.fill()
        }
        circle(c,0,107,6,'#a38551')
      }
      sparkle(c,0,0,40,'#b29963',4,.18)
      c.restore()
    }
    grain(c,14)
  })
}
function giftprint() {
  return paint(512,512,(c,w,h)=>{
    c.fillStyle='#fff9ed';c.fillRect(0,0,w,h)
    for(let i=0;i<4;i++)for(let j=0;j<4;j++){
      snowflake(c,64+i*128,64+j*128,36,'#a47963')
      sparkle(c,128*i,128*j,14,'#bf9474')
    }
    grain(c,11)
  })
}
export function fabrics(){
  const grainWood=timber(false),planks=timber(true),wall=wallpaper(),rug=carpet()
  const stone=paint(768,768,(c,w,h)=>{
    mottled(c,'#d7c6a9',.33)
    for(let i=0;i<18000;i++){
      const x=rand(0,w),y=rand(0,h),r=rand(.12,1.7)
      circle(c,x,y,r,'#48251247');circle(c,x,y+r,r*.74,'#fffada33')
    }
    grain(c,24)
  })
  const g=repeat(grainWood);g.center.set(.5,.5);g.rotation=pi/2
  const v=paint(512,512,(c,w,h)=>{
    mottled(c,'#e4dece',.085);textile(c,w,h,3,.18)
  })
  const velvet=repeat(v,3,3)
  const tartan=paint(1024,1024,(c,w,h)=>{
    c.fillStyle='#ad2735';c.fillRect(0,0,w,h)
    for(let i=0;i<2;i++){
      for(let x=0;x<w;x+=256)for(const [d,b,col] of [[0,105,'#11243bbb'],[35,32,'#39726799'],[117,16,'#172741db'],[142,8,'#06212ec9'],[174,5,'#f1ce7f'],[187,9,'#d2be92'],[202,5,'#e5bf69']]){
        c.fillStyle=col;c.fillRect(x+d,0,b,h)
      }
      c.translate(w,0);c.rotate(pi/2)
    }
    textile(c,w,h,4,.25)
  })
  const gift=giftprint()
  const floorMap=repeat(planks,3,6)
  return {
    wood:(col=0xffffff,vertical=false,rough=.44)=>mat(col,rough,.04,{map:vertical?g:grainWood,bumpMap:vertical?g:grainWood,bumpScale:.012}),
    stone:(col=0xffffff)=>mat(col,.87,0,{map:stone,bumpMap:stone,bumpScale:.055}),
    fabric:(col,vel=true)=>new T.MeshPhysicalMaterial({color:col,map:vel?velvet:v,bumpMap:v,bumpScale:.012,roughness:.88,sheen:vel?.49:.25,sheenColor:new T.Color(col).lerp(new T.Color(0xffccbc),.24),sheenRoughness:.65}),
    paper:col=>mat(col,.49,.09,{map:gift}),
    wall:mat(0xffffff,.78,0,{map:repeat(wall,11,4),bumpMap:repeat(wall,11,4),bumpScale:.018}),
    rug:mat(0xffffff,.96,0,{map:rug,bumpMap:rug,bumpScale:.021}),
    planks:mat(0xc49276,.38,.015,{map:floorMap,bumpMap:floorMap,bumpScale:.028,roughnessMap:floorMap}),
    plaid:mat(0xffffff,.91,0,{map:tartan,bumpMap:velvet,bumpScale:.036,side:T.DoubleSide}),
    gold:mat(0xffbb60,.29,.69),darkGold:mat(0xc58339,.38,.65),iron:mat(0x291e23,.62,.56),
    rope:mat(0xddb16d,.56,.25,{map:v}),cream:mat(0xffefcf,.64,0,{map:v})
  }
}

export function cardboard(){
  const fiber=paint(1024,1024,(c,w,h)=>{
    mottled(c,'#d59b5d',.077)
    for(let i=0;i<w;i+=3)line(c,i,0,i,h,.63,'#32180426')
    for(let i=0;i<6278;i++){
      const x=rand(0,w),y=rand(0,h)
      line(c,x,y,x+rand(-5,5),y+rand(-6,6),.83,rand()<.4?'#fff5b935':'#1f0f0936')
    }
    const g=c.createLinearGradient(0,0,0,1024)
    for(const [k,col] of [[0,'#33110999'],[.067,'#32142100'],[.92,'#32142100'],[1,'#44150999']])g.addColorStop(k,col)
    c.fillStyle=g;c.fillRect(0,0,w,h)
    grain(c,23)
  })
  const stamp=paint(768,768,(c,w,h)=>{
    for(let i=0;i<4;i++){
      const x=38
      for(const inset of [19,28])line(c,inset,inset,w-inset,inset,inset===19?4:1.75,'#724019')
      snowflake(c,x+36,x+36,29,'#673319')
      for(let i=0;i<7;i++)sparkle(c,170+i*71,48,9,'#77461b')
      c.translate(w,0);c.rotate(pi/2)
    }
    c.strokeStyle='#7b3b13';c.lineWidth=4
    for(const r of [164,175]){c.beginPath();c.arc(384,384,r,0,tau);c.stroke()}
    c.fillStyle='#653715';c.translate(384,396)
    for(let i=0;i<3;i++){
      const y=-111+i*50,a=57+i*28
      polygon(c,[[0,y],[-a,y+93],[a,y+93]],'#6b3a17')
    }
    c.fillRect(-14,76,28,38)
    sparkle(c,0,-122,34,'#6b3a17',5,.439)
    for(const x of [-116,116])sparkle(c,x,-38,15,'#653715',4,.249)
  })
  return {inside:mat(0xdfb07d,.384,.08,{map:fiber,bumpMap:fiber,bumpScale:.011}),badge:mat(0xffffff,.722,0,{map:stamp,transparent:true,opacity:.615,depthWrite:false,side:T.DoubleSide})}
}
