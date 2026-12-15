# Сборка Bullet Car 3: русская копия игры + слой(и), без Playgama-скриптов.
import sys,re
src,out=sys.argv[1],sys.argv[2]; layers=sys.argv[3:]
s=open(src,encoding='utf-8').read()
# 1) убрать скрипты Playgama Bridge из <head>
s=re.sub(r'<script src="https://games\.playgama\.net[^>]*></script>','',s)
s=re.sub(r'<script src="https://bridge\.playgama\.com[^>]*></script>','',s)
s=re.sub(r'<script>window\.bridge \|\|.*?</script>','',s,flags=re.S)
s=s.replace('<script src="./playgama-bridge.js"></script>','')
# 2) только русский: убрать английский код и интерфейс
def cut(s,start,endtag):
    i=s.find(start)
    if i<0: return s
    j=s.find(endtag,i)+len(endtag); return s[:i]+s[j:]
s=cut(s,'<script type="text/plain" id="code-en">','</script>')
s=cut(s,'<template id="ui-en">','</template>')
# 3) слои внутрь кода игры (перед финальным запуском, в общей области видимости игры)
code_i=s.find('<script type="text/plain" id="code-ru">')
anchor="resize();unlock('gun',true);unlock('crawler',true);"
k=s.find(anchor,code_i); assert k>0
add=''.join('\n'+open(p,encoding='utf-8').read()+'\n' for p in layers)
s=s[:k]+add+s[k:]
# 4) загрузчик без Playgama: сохранения в localStorage
bi=s.find('<script>\n// Playgama boot');be=s.find('</script>',bi)+9
boot='''<script>
(function(){let store={};try{store=JSON.parse(localStorage.getItem('bulletcar3')||'{}')||{};}catch(e){}
let saveT=0;window.__pgHooks={};
window.__pgStore={getItem:k=>Object.prototype.hasOwnProperty.call(store,k)?store[k]:null,
 setItem(k,v){v=String(v);if(store[k]===v)return;store[k]=v;clearTimeout(saveT);saveT=setTimeout(()=>{try{localStorage.setItem('bulletcar3',JSON.stringify(store));}catch(e){}},500);}};
document.documentElement.lang='ru';
document.body.prepend(document.getElementById('ui-ru').content.cloneNode(true));
const s=document.createElement('script');s.textContent=document.getElementById('code-ru').textContent;document.body.appendChild(s);})();
</script>'''
s=s[:bi]+boot+s[be:]
s=re.sub(r'<title>[^<]*</title>','<title>Bullet Car 3 — Не смотри назад</title>',s,count=1)
open(out,'w',encoding='utf-8').write(s)
print(out,len(s.encode('utf-8')))
