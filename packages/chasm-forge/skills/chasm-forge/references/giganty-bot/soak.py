import json,sys
secs=int(sys.argv[1]) if len(sys.argv)>1 else 40
drive="window.__T0=performance.now();setInterval(()=>{const G=__GM,t=(performance.now()-__T0)/1000;if(!G)return;G.IN.x=Math.sin(t*.9)*.8;G.IN.y=Math.cos(t*.6)*.9;if((t*10|0)%8===0)G.IN.atk=.34;if((t*10|0)%31===0)G.IN.jump=.26;},100);return 1"
st=[{"wait":9,"shot":"menu"},{"js":"document.getElementById('game').click();return 1"},{"wait":4},{"js":drive}]
n=secs//10
for i in range(n): st.append({"wait":10,"shot":f"p{i}"})
st.append({"js":"const f=__F.fps.slice(-Math.min(__F.fps.length,12)),dr=__D.fr.slice(-150);const avg=a=>a.reduce((x,y)=>x+y,0)/Math.max(1,a.length);return {fps:Math.round(avg(f)*10)/10,fpsAll:__F.fps,draws:Math.round(avg(dr.map(x=>x[0]))),drawsMax:Math.max(...dr.map(x=>x[0])),tris:Math.round(avg(dr.map(x=>x[1]))),trisMax:Math.max(...dr.map(x=>x[1])),mons:__GM.mons.length,hp:__GM.H.hp,wave:__GM.wave}","log":"res"})
st.append({"js":"document.getElementById('menu').click();return 1"},)
st.append({"wait":1})
st.append({"js":"const b=document.getElementById('film');if(b)b.click();return !!b"})
st.append({"wait":6,"shot":"film"})
st.append({"js":"const b=document.getElementById('free');if(b)b.click();return !!b"})
st.append({"wait":4,"shot":"free"})
print(json.dumps(st))
