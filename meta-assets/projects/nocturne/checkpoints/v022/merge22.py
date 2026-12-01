from pathlib import Path
import json,re,hashlib,collections,sys
P=Path(__file__).resolve().parent
base=Path(sys.argv[1]).read_text();s=base
clip=json.loads((P/'turn-assets/clip.json').read_text());meta=json.loads((P/'turn-assets/contacts.json').read_text());meta={k:meta[k] for k in ('n','fps','visual_yaw_rad','poses')}
# Preload new nonlooped atlas; do not add it to gait matching metadata.
anchor='const gaitModes20='
insert='\nN["NPC-02"].clips.turn22='+json.dumps(clip,separators=(',',':'))+';\nconst TURN22='+json.dumps(meta,separators=(',',':'))+';\nfor(let pg=0;pg<N["NPC-02"].clips.turn22.pages.length;pg++){let im=new Image();im.src=N["NPC-02"].clips.turn22.pages[pg];motion20Images.set("turn22/"+pg,im);}\n'+(P/'turn-runtime-22.js').read_text()+'\n'
assert s.count(anchor)==1;s=s.replace(anchor,insert+anchor,1)
# drawPatrol wrapper, original remains preserved in v021
start=s.index('function drawPatrol(t)');end=s.index('// v0.20: projected stride',start)
s=s[:start]+'function drawPatrol(t){drawPatrol22(t)}\n'+s[end:]
old="if(a.turnPending&&Math.abs(a.vx)<.005){a.vx=0;if(t>=a.turnAt&&!hold){a.dir*=-1;a.turnPending=false}else{if(a.state!=='land15')mode('idle');return}}"
assert s.count(old)==1;s=s.replace(old,'if(advanceTurn22(a,t,hold,mode))return;',1)
# Existing nonlooping frame selection preserved. Turn uses preloaded atlas.
old="id==='NPC-02'&&MOTION20[mode]?motion20Images.get(mode+'/'+pg)"
assert s.count(old)==1;s=s.replace(old,"id==='NPC-02'&&(MOTION20[mode]||mode==='turn22')?motion20Images.get(mode+'/'+pg)",1)
s=s.replace('if(j>5&&!MOTION20[mode])','if(j>5&&!MOTION20[mode]&&mode!==\'turn22\')',1)
# Floating point clamp at final frame, stable even when stepping backwards.
s=s.replace('Math.floor(Math.max(0,phase)*a.fps)):(MOTION20','Math.floor(Math.max(0,phase)*a.fps+1e-7)):(MOTION20',1)
s=s.replace('Unified 0.21','Unified 0.22').replace('"version":"0.21-unified"','"version":"0.22-unified"').replace('"actorClips":31','"actorClips":32')
# Function declarations hoist but duration must execute only after the clip is attached.
out=Path(sys.argv[2]);out.write_text(s)
pat=r'data:image/[^;]+;base64,[A-Za-z0-9+/=]+';a=collections.Counter(re.findall(pat,base));c=collections.Counter(re.findall(pat,s));assert not a-c;print('preserved',sum(a.values()),'new',sum((c-a).values()));print(out.stat().st_size,hashlib.sha256(out.read_bytes()).hexdigest())
Path('/tmp/nocturne22.js').write_text(s.split('<script>',1)[1].split('</script>',1)[0])
