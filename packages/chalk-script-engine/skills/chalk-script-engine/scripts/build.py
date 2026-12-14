import sys,os
d=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
eng=open(os.path.join(d,'chalk-script.js'),encoding='utf-8').read()
src=open(os.path.join(d,'demo.src.html'),encoding='utf-8').read()
out=src.replace('/*ENGINE*/',eng)
open(os.path.join(d,'demo.html'),'w',encoding='utf-8').write(out)
print('demo.html', round(len(out.encode())/1024,1),'KB; engine', round(len(eng.encode())/1024,1),'KB')
