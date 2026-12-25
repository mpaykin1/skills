from pathlib import Path
import hashlib,re
p=Path('../m14c/Winter21-M14c-candidate.html');b=p.read_bytes();assert hashlib.sha256(b).hexdigest()=='63d2b3dbb04b56c15288ff080a0a4a66c5df8a33f644190cac7749294069ba6e';s=b.decode()
def rep(a,b):
 global s
 assert s.count(a)==1,(a,s.count(a));s=s.replace(a,b,1)
rep('function makeWindow(parent,x,y,z,rotation,k,row,col,w,h,audit){',Path('residence-plan.js').read_text()+'\n'+Path('residence-host.js').read_text()+'\nfunction makeWindow(parent,x,y,z,rotation,k,row,col,w,h,audit,kind){')
# Keep original window families/interior palettes, genuine recessed wall positions.
rep("iwB(g,gMats.dark,0,0,0,w+.12,h+.13,.15,'Углублённый оконный проём');","iwB(g,gMats.dark,0,0,-.20,w-.035,h-.035,.06,'Глубина настоящего оконного проёма');")
rep("iwB(g,pane,0,0,.09,w-.09,h-.09,.024,'Свет и цвет стекла');","iwB(g,pane,0,0,-.122,w-.09,h-.09,.024,'Свет и цвет стекла');")
rep(".112+.012*Math.sin(j*2.2+k)", "-.075+.012*Math.sin(j*2.2+k)")
rep("s*wide,0,.145,bw,h+.08,.07", "s*wide,0,.016,bw,h+.08,.07")
rep("0,s*high,.145,w+.08,bw,.075", "0,s*high,.016,w+.08,bw,.075")
rep("style===4?.12:0,0,.16,.034,h,.05", "style===4?.12:0,0,-.028,.034,h,.05")
rep("0,style===3?.17:0,.16,w,.042,.05", "0,style===3?.17:0,-.028,w,.042,.05")
rep("j*w*.27,0,.155,.028,h,.04", "j*w*.27,0,-.03,.028,h,.04")
rep("0,j*h*.27,.196,w,.12,.035", "0,j*h*.27,.048,w,.12,.035")
rep("audit.push({state,style,curtain:curtainType,side:rotation,w,h});","m14dWindowDetail(g,w,h,k,row,col,style,state,frame,kind);audit.push({state,style,curtain:curtainType,side:rotation,w,h});")
rep("iwB(g,wall.m,0,h/2,0,w,h,d,'Материал стены '+kind);\n iwB(g,coConcrete,0,.22,0,w+.07,.44,d+.08,'Старый цоколь');","g.userData.inspectParts=true;const rp=m14dHouse(w,d,h,k);m14dShell(g,wall.m,rp);")
a="for(let side2 of [-1,1])for(let row=0;row<2;row++)for(let j=0;j<3;j++){let xx=(j-1)*w*.29+.055*Math.sin(k+j*7+row),yy=row?h-.8:1.23;makeWindow(g,xx,yy,side2*d/2,side2===1?0:Math.PI,k,row,j,.82+.10*Math.sin(j*3+k),1.13+.09*Math.cos(k*2+j),audit)}\n for(let side2 of [-1,1])for(let row=0;row<2;row++){let zz=.25*Math.sin(k+row);makeWindow(g,side2*w/2,row?h-.93:1.3,zz,side2*Math.PI/2,k+side2+8,row,0,.83,1.1,audit);}"
rep(a,"for(let f of rp.faces)for(let win of f.windows){if(f.axis==='z')makeWindow(g,win.u,win.y,f.sign*d/2,f.sign===1?0:Math.PI,win.key,win.row,win.j,win.w,win.h,audit,kind);else makeWindow(g,f.sign*w/2,win.y,win.u,f.sign*Math.PI/2,win.key,win.row,win.j,win.w,win.h,audit,kind);}")
rep("iwB(g,frameFamilies[k%5],.3,.92,d/2+.13,.88,1.84,.14,'Дверь');", "iwB(g,frameFamilies[k%5],.3,.92,d/2+.035,.88,1.84,.14,'Дверь');for(let sign of [-1,1])iwB(g,frameFamilies[(k+1)%5],.3+sign*.46,.94,d/2+.045,.085,1.88,.12,'Деревянный дверной косяк');iwB(g,frameFamilies[(k+1)%5],.3,1.88,d/2+.045,1.02,.1,.12,'Деревянная дверная притолока');")
rep(".94,d/2+.214,.055,1.64,.02,'Планка двери'",".94,d/2+.112,.055,1.64,.02,'Планка двери'")
# All non-residential callers retain the original window builder byte-exact.
prior=b.decode();start=prior.index('function makeWindow(');end=prior.index('function roofMaterial(',start);original=prior[start:end]
start=s.index('function makeWindow(');end=s.index('function roofMaterial(',start)
new=s[start:end].replace('function makeWindow(','function m14dMakeWindow(',1)
s=s[:start]+original+new+s[end:]
s=s.replace("if(f.axis==='z')makeWindow(g,win.u","if(f.axis==='z')m14dMakeWindow(g,win.u").replace('else makeWindow(g,f.sign*w/2','else m14dMakeWindow(g,f.sign*w/2')
assert s.count('function makeWindow(')==1 and s.count('function m14dMakeWindow(')==1
Path('Winter22-M14d-candidate.html').write_text(s)
