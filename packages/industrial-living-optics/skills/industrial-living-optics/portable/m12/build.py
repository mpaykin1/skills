from pathlib import Path
s=Path('../m11/Winter16-M11-candidate.html').read_text()
def one(a,b):
 global s
 assert a in s,a
 s=s.replace(a,b,1)
# source ranges only for named industrial assembly batches (same geometry/order)
one('uv:[]};groups.set(key,g)}let a=o.geometry.index?', 'uv:[],m12:[]};groups.set(key,g)}let a=o.geometry.index?')
one('let p=a.attributes.position,n=a.attributes.normal,u=a.attributes.uv;for(let k=0;k<p.count;k++){g.p.push','let p=a.attributes.position,n=a.attributes.normal,u=a.attributes.uv;if(parent.userData.inspectParts&&o.userData.pickName&&p.count%3===0){a.computeBoundingBox();g.m12.push({start:g.p.length/9,end:g.p.length/9+p.count/3,name:o.userData.pickName,box:a.boundingBox.clone()});}for(let k=0;k<p.count;k++){g.p.push')
one('m.receiveShadow=g.receive;parent.add(m)}return {before:removed.length,after:groups.size};}', 'm.receiveShadow=g.receive;if(g.m12.length)m.userData.m12Ranges=g.m12;parent.add(m)}return {before:removed.length,after:groups.size};}')
one('function getPicked(x,y){',Path('inspection.js').read_text()+'\nlet m12Selected=null,m12Isolated=null,m12Down=0;\nfunction getPicked(x,y){')
one('for(let p=o;p&&p!==S;p=p.parent){if(p.userData.stencilInspection)', 'let precise=m12Hit(T,o,h);if(precise)return precise;for(let p=o;p&&p!==S;p=p.parent){if(p.userData.stencilInspection)')
one('R.render(S,inspectCamera);}', 'R.render(m12Isolated?m12Isolated.scene:S,inspectCamera);}')
one('wasPaused=paused;inspectTime=', 'm12Selected=info;m12Isolated=null;wasPaused=paused;inspectTime=')
one('inspecting=false;inspectUI.hidden=true;', 'inspecting=false;if(m12Isolated)m12Isolated.geometry.dispose();m12Isolated=null;m12Selected=null;inspectUI.hidden=true;')
one('downXY={x:e.clientX,y:e.clientY};dragged=false;', 'downXY={x:e.clientX,y:e.clientY};m12Down=performance.now();dragged=false;')
one('inspectEl=Math.max(.055,Math.min(1.48,inspectEl+dy*.008));','inspectEl=Math.max(-1.54,Math.min(1.54,inspectEl+dy*.008));')
one('if(inspecting)closeInspect();else openInspect(getPicked(e.clientX,e.clientY));','if(inspecting){if(m12Selected?.m12&&performance.now()-m12Down>550){if(m12Isolated){m12Isolated.geometry.dispose();m12Isolated=null;}else m12Isolated=m12Isolate(T,m12Selected,S.background);renderInspection();}else closeInspect();}else openInspect(getPicked(e.clientX,e.clientY));')
one('time:inspectTime}),pick:getPicked','time:inspectTime,precise:!!m12Selected?.m12,isolated:!!m12Isolated,isolatedTriangles:m12Isolated?.triangles||0}),pick:getPicked')
Path('Winter17-M12-candidate.html').write_text(s)
