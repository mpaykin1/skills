import sys,os
d=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
rd=lambda n: open(os.path.join(d,n),encoding='utf-8').read()
eng=rd('chalk-script.js'); lib=rd('chalk-lib.js'); gd=rd('chalk-games-data.js'); gm=rd('chalk-games.js')
for src,dst in (('demo.src.html','demo.html'),('gallery.src.html','gallery.html')):
    out=rd(src).replace('/*ENGINE*/',eng).replace('/*LIB*/',lib).replace('/*GAMESDATA*/',gd).replace('/*GAMES*/',gm)
    open(os.path.join(d,dst),'w',encoding='utf-8').write(out)
    print(dst, round(len(out.encode())/1024,1),'KB')
print('engine', round(len(eng.encode())/1024,1),'KB; library', round(len(lib.encode())/1024,1),'KB; games', round(len(gm.encode())/1024,1),'KB; games data', round(len(gd.encode())/1024,1),'KB')
