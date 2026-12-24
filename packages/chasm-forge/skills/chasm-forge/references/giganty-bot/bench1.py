import json
SET="const G=__GM,s=(x,z,az,t,d)=>{G.H.p=[x,G.GND.height(x,z),z];G.H.inv=999;G.H.hp=99;window.__AZ=az;window.__TI=t;window.__CD=d||null;G.H.yaw=az+Math.PI};"
st=[{"wait":10},{"js":SET+"s(0,1,0.12,-.1);G.SYS.pause=false;return 1"},{"wait":3}]
for i in range(3):
    st.append({"js":"for(const m of __GM.mons)m.dead=9;window.__F.fps.length=0;return 1"});st.append({"wait":6.5,"js":"return __F.fps.slice(1)","log":f"f{i}"})
print(json.dumps(st))
