function enrichMachine(g,i){
 let y=[2.20,4.75,4.10,3.72,4.95][i],z=[1.94,1.78,.97,1.94,1.43][i],x=[2.0,-1.6,2.08,-1.10,-2.05][i];
 const ag=colGroup(g,'Медные, латунные и алюминиевые узлы');ag.userData.stencilInspection=true;
 // Intermittent small material accents on external fittings; no new moving interference.
 let p0=V(x,y-.98,z-.25),p1=V(x+.22,y-.63,z-.25),p2=V(x+.22,y-.35,z+.015);
 colRod(ag,accentCu,p0.toArray(),p1.toArray(),.053,.053,'Медная трубка');colRod(ag,accentCu,p1.toArray(),p2.toArray(),.053,.053,'Медная трубка');accentAudit.copper+=2;
 for(let j=0;j<2;j++){let a=V(x-.25+j*.42,y-.57,z-.04);colCyl(ag,accentBr,a.x,a.y,a.z,.09,.17,'z','Латунный штуцер');accentAudit.brass++;}
 for(let j=0;j<4;j++){let a=V(x-.22+j*.14,y-.96,z-.03);colBox(ag,accentAl,a.x,a.y,a.z,.072,.30,.07,'Алюминиевое ребро');accentAudit.aluminium++;}
 colFlushBolts();const record=batchLocal(ag);accentAudit.batchBefore=(accentAudit.batchBefore||0)+record.before;accentAudit.batchAfter=(accentAudit.batchAfter||0)+record.after;mobile.metalSigns=accentAudit;
}
