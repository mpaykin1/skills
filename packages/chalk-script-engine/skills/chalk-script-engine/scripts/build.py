import os
d=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
rd=lambda n: open(os.path.join(d,n),encoding='utf-8').read()
eng=rd('chalk-script.js'); lib=rd('chalk-lib.js')
for src,dst in (('demo.src.html','demo.html'),('gallery.src.html','gallery.html')):
    out=rd(src).replace('/*ENGINE*/',eng).replace('/*LIB*/',lib)
    open(os.path.join(d,dst),'w',encoding='utf-8').write(out)
    print(dst, round(len(out.encode())/1024,1),'KB')
print('engine', round(len(eng.encode())/1024,1),'KB; library', round(len(lib.encode())/1024,1),'KB')
