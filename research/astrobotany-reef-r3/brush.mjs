import {add,mul,norm} from './src/core/math.js';
const identity={o:[0,0,0],x:[1,0,0],y:[0,1,0],z:[0,0,1]};
export class Brush{
 constructor(){this.P=[];this.N=[];this.C=[];this.G=[];this.A=[];this.J=[];this.parts=[];this.n=0;this.held=false;this.f=identity;this.scale=1;this.col=[.4,.4,.4];this.gl=[0,0,0,0];this.motion=[0,0,0];this.rootP=[0,0,0];this.bound=[0,0];this.tip=-1;this.current=null;this.list=0;this.bodyEnd=0;}
 at(f,scale=1){this.f=f??identity;this.scale=scale;this.held=!!f;if(f){this.tip=this.tip+1;this.pivot=f.o.slice()}else this.pivot=[0,0,0];return this;}
 root(p,d,held){this.rootP=p;return this;}
 skin(){return this} thin(v){this.list=v?1:0;return this}glass(){this.list=2;return this}
 bind(flex=0,phase=0){this.bound=[flex,phase];return this}
 flex(a=0,b=0,c=0){this.motion=[a,b,c];return this}
 ink(c,b=1){this.col=c.map(x=>Math.max(0,x*b));return this}
 glow(c=null,g=0){this.gl=c?[...c,g]:[0,0,0,0];return this}
 start(){this.current={first:this.n,triStart:this.J.length,tip:this.held?this.tip:-1,pivot:this.pivot??[0,0,0],scale:this.scale};this.parts.push(this.current)}
 v(x,y,z,nx,ny,nz){if(!this.current||this.current.faces){this.start();}
 const f=this.f,s=this.scale,p=add(f.o,add(mul(f.x,x*s),add(mul(f.y,y*s),mul(f.z,z*s)))),nn=norm(add(mul(f.x,nx),add(mul(f.y,ny),mul(f.z,nz))));
 this.P.push(p);this.N.push(nn);this.C.push(this.col.slice());this.G.push(this.gl.slice());this.A.push({tip:this.current.tip,pivot:this.current.pivot,scale:this.current.scale,flex:this.motion.slice(),bound:this.bound.slice()});this.n++;return this.n-1;}
 tri(a,b,c){if(!this.current.faces){this.current.faces=true;this.current.count=this.n-this.current.first;if(this.parts.length===1)this.bodyEnd=this.n;}this.J.push(a,b,c);this.current.triEnd=this.J.length;return this;}
 quad(a,b,c,d){if(!this.current.faces){this.current.faces=true;this.current.count=this.n-this.current.first;if(this.parts.length===1)this.bodyEnd=this.n;}
 this.J.push(a,b,c,a,c,d);this.current.triEnd=this.J.length;return this;}
}
