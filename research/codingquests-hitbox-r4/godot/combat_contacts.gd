extends RefCounted
## Source-derived MIT CodingQuests passive hitbox/active hurtbox; original actor-level contact transaction.
const SAFE: int = 9007199254740991
const CAP: int = 128
const MAX_CONTACTS: int = 512
const MAX_DAMAGE: int = 100000000
var tick: int = 0
var seq: int = 0
var last_actor_id: int = 0
var actors: Dictionary = {}
var attacks: Dictionary = {}

func _integer(v:Variant,lo:int,hi:int)->bool:
 return v is int and v>=lo and v<=hi
func _vec(v:Variant)->bool:
 return v is Vector2 and v.is_finite() and absf(v.x)<=1e7 and absf(v.y)<=1e7
func add_actor(id:Variant,team:Variant,hp:Variant,armor_permille:Variant=1000)->bool:
 if not _integer(id,1,SAFE) or not _integer(team,1,255) or not _integer(hp,1,MAX_DAMAGE) or not _integer(armor_permille,0,4000) or id<=last_actor_id or actors.has(id) or actors.size()>=CAP:return false
 actors[id]={"id":id,"team":team,"hp":hp,"max":hp,"armor":armor_permille,"immune":0,"last":0};last_actor_id=id;return true
func remove_actor(id:Variant)->bool:
 if not _integer(id,1,SAFE) or not actors.has(id):return false
 actors.erase(id);attacks.erase(id)
 for a in attacks.values():a.hit.erase(id)
 return true
func begin(id:Variant,epoch:Variant,t:Variant,w:Variant,active:Variant,recovery:Variant,damage:Variant,knockback:Variant,iframes:Variant,pause:Variant)->bool:
 if not _integer(id,1,SAFE):return false
 var h:Dictionary=actors.get(id,{})
 if h.is_empty() or h.hp<=0 or not _integer(epoch,1,SAFE) or epoch<=h.last or not _integer(t,tick,SAFE-1000) or not _integer(w,0,240) or not _integer(active,1,240) or not _integer(recovery,0,240) or not _integer(damage,1,MAX_DAMAGE) or not _integer(knockback,0,1000000) or not _integer(iframes,0,240) or not _integer(pause,0,200000):return false
 if attacks.has(id) and t<attacks[id].done:return false
 tick=t;h.last=epoch
 attacks[id]={"id":id,"epoch":epoch,"active":t+w,"end":t+w+active,"done":t+w+active+recovery,"damage":damage,"knockback":knockback,"iframes":iframes,"pause":pause,"hit":{}}
 return true
func cancel(id:Variant,epoch:Variant,t:Variant)->bool:
 if not _integer(id,1,SAFE) or not _integer(epoch,1,SAFE) or not _integer(t,tick,SAFE-1000) or not attacks.has(id) or attacks[id].epoch!=epoch:return false
 tick=t;attacks.erase(id);return true
func armor(id:Variant,permille:Variant)->bool:
 if not _integer(id,1,SAFE) or not actors.has(id) or not _integer(permille,0,4000):return false
 actors[id].armor=permille;return true
func invulnerable(id:Variant,ticks:Variant)->bool:
 if not _integer(id,1,SAFE) or not actors.has(id) or not _integer(ticks,0,240):return false
 actors[id].immune=maxi(actors[id].immune,tick+ticks);return true
func valid(c:Variant)->bool:
 if not c is Dictionary:return false
 for k in ["attacker","target","epoch","collider"]:
  if not _integer(c.get(k),1,SAFE):return false
 return _vec(c.get("contact")) and _vec(c.get("dir"))
func _less(a:Dictionary,b:Dictionary)->bool:
 for k in ["attacker","epoch","target","collider"]:
  if a[k]!=b[k]:return a[k]<b[k]
 for k in ["contact","dir"]:
  if a[k].x!=b[k].x:return a[k].x<b[k].x
  if a[k].y!=b[k].y:return a[k].y<b[k].y
 return false
func process(t:Variant,contacts:Variant)->Variant:
 if not _integer(t,tick,SAFE-1000) or not contacts is Array or contacts.size()>MAX_CONTACTS:return null
 for c in contacts:
  if not valid(c):return null
 var cs:Array=contacts.duplicate();cs.sort_custom(_less);tick=t;var out:Array=[]
 for id in attacks.keys():
  if t>=attacks[id].done:attacks.erase(id)
 for c in cs:
  var u:Dictionary=actors.get(c.attacker,{})
  var v:Dictionary=actors.get(c.target,{})
  var a:Dictionary=attacks.get(c.attacker,{})
  if u.is_empty() or v.is_empty() or a.is_empty() or u.hp<=0 or v.hp<=0 or u.id==v.id or u.team==v.team or a.epoch!=c.epoch or t<a.active or t>=a.end or t<v.immune or a.hit.has(v.id):continue
  @warning_ignore("integer_division")
  var damage:int=a.damage*v.armor/1000
  if damage<=0 or seq>=SAFE:continue
  var old:int=v.hp
  v.hp=maxi(0,v.hp-damage);v.immune=maxi(v.immune,t+a.iframes);a.hit[v.id]=true
  var d:Vector2=c.dir
  if d.length()<.0001:d=Vector2.RIGHT if u.id<v.id else Vector2.LEFT
  seq+=1
  out.append({"event":seq,"tick":t,"attacker":u.id,"target":v.id,"epoch":a.epoch,"damage":old-v.hp,"hp":v.hp,"killed":v.hp==0,"knockback":a.knockback,"pause":a.pause,"contact":c.contact,"dir":d.normalized()})
 return out
func snapshot()->Dictionary:
 var aa:Array=[];var bb:Array=[];var ids:=actors.keys();ids.sort()
 for id in ids:aa.append(actors[id].duplicate())
 ids=attacks.keys();ids.sort()
 for id in ids:
  var a:Dictionary=attacks[id].duplicate()
  var targets:Array=a.hit.keys();targets.sort();a.hit=targets;bb.append(a)
 return {"tick":tick,"seq":seq,"lastActorId":last_actor_id,"actors":aa,"attacks":bb}
