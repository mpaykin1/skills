from pathlib import Path
import json
p=Path(__file__).resolve().parent
html=(p/'source.html').read_text()
def sub(old,new):
 global html
 if html.count(old)!=1:raise RuntimeError('source mismatch '+old[:90])
 html=html.replace(old,new,1)
parts=json.loads((p/'house-parts.json').read_text())
sub("<title>Real ASCII — Schooner</title>","<title>Real ASCII — Living Architecture</title>")
sub("<script>\n'use strict';","<script>\n"+(p/'construction.js').read_text()+"\n"+(p/'ascii-architecture.js').read_text()+"\n'use strict';")
# Only the new presentation changes the central harbor plot; source is retained separately.
sub("]])house(x,z,w,d,h);", "]])if(x!==0)house(x,z,w,d,h);")
sub("function drawMesh(m,tr,reflect=true){for(let t of m){raster(t,tr);if(reflect)raster(t,tr,true)}}", "function drawMesh(m,tr,reflect=true){for(let t of m){raster(t,tr);if(reflect)raster(t,tr,true)}}\nconst constructionHouse=MetaASCIIArchitecture.create({parts:"+json.dumps(parts,separators=(',',':'))+",timelineFactory:MetaArchitecture.createTimeline,material:k=>{if(!(k in M))throw Error('unknown semantic material');return M[k]},transform:p=>[-(p[0]-.2),p[1]-.6991771459579468+.65,-(p[2]+8.3)+10.1],triangle:(v,m)=>({v,m,n:unit(cross(sub(v[1],v[0]),sub(v[2],v[0])))}),draw:m=>drawMesh(m,null,true)});globalThis.asciiArchitectureState=()=>({...constructionHouse.state(),time,viewport:[c.width,c.height]});")
sub("const zone=biomeMeshes[biome];for(let t of zone.mesh)","const zone=biomeMeshes[biome];constructionHouse.render(Math.max(0,time-.6));for(let t of zone.mesh)")
# Fixed cinematic shore shot with original renderer, depth and reflection pass intact.
start=html.index('function camera(){');end=html.index('\nfunction project',start)
html=html[:start]+'''function camera(){let a=.14+.15*Math.sin(time*.105),r=11.8;eye=[Math.sin(a)*r,5.0,10.1-Math.cos(a)*r];forward=unit(sub([0,2.65,10.1],eye));right=unit(cross([0,1,0],forward));up=cross(forward,right);F=Math.min(W*1.66,H*.95*sy/sx); }'''+html[end:]
sub('if(time-biomeSince>11)nextBiome();','/* The construction presentation stays on its authored site. */')
# Presentation stays at the original site; original playable/biome demo is not overwritten.
start=html.index('c.onpointerdown=');end=html.index('\nfunction camera',start)
html=html[:start]+html[end:]
(p/'demo.html').write_text(html)
