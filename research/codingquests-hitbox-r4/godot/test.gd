extends Node2D
const Gate=preload("res://combat_contacts.gd")
const Pause=preload("res://local_hit_pause.gd")
const Sparks=preload("res://contact_sparks.gd")
const Dispatcher=preload("res://impact_dispatcher.gd")
const OriginalHit=preload("res://HitboxComponent.gd")
const OriginalHealth=preload("res://HealthComponent.gd")
const Collector=preload("res://area_contact_adapter.gd")
var collector:=Collector.new()
var checks:int=0
var failed:Array=[]
var hurt_areas:Array=[]
var rows:Array=[]
var events_all:Array=[]
var feedback:Array=[]
var total_overlaps:int=0
var source_baseline:Dictionary={}
func ck(v:bool,label:String)->void:
 checks+=1
 if not v:failed.append(label)
func _shape(area:Area2D,size:Vector2)->void:
 var cs:=CollisionShape2D.new();var rect:=RectangleShape2D.new();rect.size=size;cs.shape=rect;area.add_child(cs)
func _body(id:int,p:Vector2,hurt_count:int=1,mask:int=4)->CharacterBody2D:
 var b:=CharacterBody2D.new();b.name="Actor"+str(id);b.position=p;add_child(b)
 for j in range(hurt_count):
  var a:=Area2D.new();a.monitoring=true;a.monitorable=false;a.collision_layer=0;a.collision_mask=mask;a.position=Vector2(j,0);a.set_meta("actor",id);_shape(a,Vector2(8,8));b.add_child(a);hurt_areas.append(a)
 return b
func _hit(id:int,collider:int,center:Vector2,size:Vector2,layer:int=4)->Area2D:
 var a=OriginalHit.new();a.monitoring=false;a.monitorable=true;a.collision_layer=layer;a.collision_mask=0;a.position=center;a.set_meta("actor",id);a.set_meta("collider",collider);_shape(a,size);add_child(a);return a
func _contacts(epochs:Dictionary)->Array:
 var out:=collector.collect(hurt_areas,epochs)
 total_overlaps+=out.size()
 return out
func _jsonable(x:Variant)->Variant:
 if x is Vector2:return [x.x,x.y]
 if x is Array:
  var a:Array=[]
  for v in x:a.append(_jsonable(v))
  return a
 if x is Dictionary:
  var d:Dictionary={}
  for k in x:d[k]=_jsonable(x[k])
  return d
 return x
func _ready()->void:
 call_deferred("_run")
func _run()->void:
 Engine.time_scale=.65
 var gate:=Gate.new();var lease:=Pause.new();var sparks:=Sparks.new();var dispatch:=Dispatcher.new();add_child(sparks)
 var b1:=_body(1,Vector2.ZERO);var b2:=_body(2,Vector2(24,4),2);var b3:=_body(3,Vector2(37,-3))
 var ally:=_body(4,Vector2(15,0));var outside:=_body(5,Vector2(180,0),1,4);var b6:=_body(6,Vector2(90,0))
 var wrong_layer:=_body(7,Vector2(21,0),1,8)
 for id in range(1,8):
  ck(gate.add_actor(id,1 if id in [1,4,6] else 2,20000 if id==3 else 30000,500 if id==2 else 1000),"actor register")
 var h1:=_hit(1,1001,Vector2(20,0),Vector2(60,40));var h1b:=_hit(1,1002,Vector2(22,0),Vector2(60,40));var h6:=_hit(6,1003,Vector2(37,0),Vector2(8,12))
 # Exact native source baseline: original hit_once_per_attack is node identity, not parent entity.
 var a2:Area2D=hurt_areas[1];var a2b:Area2D=hurt_areas[2]
 h1.reset_hits()
 source_baseline={"first":h1.try_register_hit(a2),"repeat":h1.try_register_hit(a2),"second_hurtbox_same_actor":h1.try_register_hit(a2b)}
 h1.reset_hits();source_baseline.after_reset=h1.try_register_hit(a2)
 ck(source_baseline.first and not source_baseline.repeat and source_baseline.second_hurtbox_same_actor and source_baseline.after_reset,"upstream exact source one node per swing")
 var hp=OriginalHealth.new();hp.max_health=20;add_child(hp);hp.damage(8);hp.damage(20);hp.damage(1)
 ck(hp.current_health==0 and not hp.is_alive(),"upstream native health death clamp")
 source_baseline.health_after_overkill=hp.current_health
 ck(not gate.add_actor(1,2,5),"no stable id reuse")
 ck(gate.invulnerable(2,4),"i-frame gate")
 ck(gate.begin(1,1,0,2,4,3,12000,200,3,50000),"attack epoch one")
 ck(gate.begin(6,1,0,2,5,1,10000,150,3,50000),"independent attack six")
 await get_tree().physics_frame
 await get_tree().physics_frame
 await get_tree().process_frame
 var ep={1:1,6:1}
 var prior_outside:=outside.position
 var frozen_target_position:=b2.position
 var frozen_outside_ticks:int=0
 for t in range(0,13):
  if t==6:ck(not gate.begin(1,2,6,0,2,1,22000,300,2,50000),"recovery rejects new")
  if t==9:
   ck(gate.begin(1,2,9,0,2,1,22000,300,2,50000),"next epoch armed while still overlapping")
   ep[1]=2
  var c:=_contacts(ep)
  ck(c.size()>=8,"actual passive hit Area2D overlaps")
  ck(not c.any(func(o):return o.target==5 or o.target==7),"native layer and outside collision negative")
  var reversed:=c.duplicate();reversed.reverse()
  var events:Variant=gate.process(t,reversed)
  ck(events is Array,"actual contact batch accepted")
  events_all.append_array(events)
  lease.advance(roundi(t*1000000.0/120.0));sparks.advance(t)
  dispatch.dispatch(events,lease,sparks,func(e):feedback.append(e.event))
  var saved_count:int=sparks.snapshot().size();var fb:int=feedback.size()
  dispatch.dispatch(events,lease,sparks,func(e):feedback.append(e.event))
  ck(sparks.snapshot().size()==saved_count and feedback.size()==fb,"duplicate effects rejected")
  if lease.frozen(2):
   ck(b2.position==frozen_target_position,"target remains paused")
   frozen_outside_ticks+=1
  outside.position+=Vector2(.1,0)
  ck(is_equal_approx(Engine.time_scale,.65),"global time unchanged")
  rows.append({"tick":t,"contacts":_jsonable(c),"events":_jsonable(events),"snapshot":gate.snapshot(),"sparks":saved_count,"feedback":feedback.duplicate(),"frozen2":lease.frozen(2)})
 ck(outside.position.x>prior_outside.x and frozen_outside_ticks>0,"outsider advances while target locally paused")
 ck(feedback==[1,2,3,4] and sparks.snapshot().size()==56,"exact one feedback + fourteen sparks per accepted event")
 ck(events_all.size()==4,"four committed impacts total")
 if events_all.size()==4:
  ck(events_all[0].tick==2 and events_all[0].target==3 and events_all[0].attacker==1,"canonical first attack")
  ck(events_all[1].tick==4 and events_all[1].target==2 and events_all[1].damage==6000,"i-frames retry continuous overlap/source armor")
  ck(events_all[2].tick==5 and events_all[2].attacker==6 and events_all[2].target==3 and events_all[2].killed,"independent attacker kills once")
  ck(events_all[3].tick==9 and events_all[3].target==2 and events_all[3].epoch==2,"fresh epoch continuous overlap")
 ck(gate.actors[2].hp==13000 and gate.actors[3].hp==0 and gate.actors[1].hp==30000 and gate.actors[4].hp==30000 and gate.actors[5].hp==30000 and gate.actors[7].hp==30000,"health/friendly/dead/outside exact")
 var before:=gate.snapshot()
 ck(gate.process(14,[{"attacker":1,"target":2,"epoch":2,"collider":8,"contact":Vector2.ZERO,"dir":Vector2.RIGHT},{"attacker":1,"target":2,"epoch":2,"collider":8,"contact":Vector2(INF,0),"dir":Vector2.RIGHT}])==null and gate.snapshot()==before,"malformed whole transaction rejected")
 ck(gate.process(11,[])==null and gate.snapshot()==before,"backwards clock rejected")
 ck(gate.remove_actor(3) and not gate.add_actor(3,2,100),"retired actor no reuse")
 var cc:=Gate.new()
 ck(cc.add_actor(1,1,100) and cc.add_actor(2,2,100),"cancel fixture")
 ck(cc.begin(1,1,0,2,4,0,10,0,0,0) and cc.cancel(1,1,1),"cancel windup")
 var v:Dictionary={"attacker":1,"target":2,"epoch":1,"collider":1,"contact":Vector2.ZERO,"dir":Vector2.ZERO}
 ck(cc.process(2,[v]).is_empty(),"cancel rejects actual stale contact")
 ck(cc.begin(1,2,2,0,2,0,10,0,0,0),"cancel releases next swing")
 ck(cc.process(2,[v]).is_empty(),"old epoch rejected")
 v.epoch=2
 var hit:Array=cc.process(2,[v]);ck(hit.size()==1 and hit[0].dir==Vector2.RIGHT,"zero direction deterministic fallback")
 var many:Array=[];many.resize(513);many.fill(v);var snap:=cc.snapshot();ck(cc.process(3,many)==null and cc.snapshot()==snap,"batch cap atomic")
 ck(cc.process(2.5,[])==null and cc.process(NAN,[])==null and cc.process(3,null)==null and cc.snapshot()==snap,"untyped clock malformed does not coerce")
 ck(not cc.begin(1,3,3.1,0,1,0,10,0,0,0) and not cc.add_actor(3.5,2,100),"fractional stable IDs and times fail closed")
 ck(cc.armor(2,0) and cc.begin(1,3,4,0,2,0,20,0,0,0),"armor-zero trial")
 v.epoch=3
 ck(cc.process(4,[v]).is_empty() and cc.actors[2].hp==90,"armored contact not consumed")
 ck(cc.armor(2,1000) and cc.process(5,[v]).size()==1 and cc.actors[2].hp==70,"unblocked contact succeeds in same epoch")
 ck(cc.remove_actor(1) and cc.process(5,[v]).is_empty() and not cc.add_actor(1,1,100),"removed source rejects stale contact without ID reuse")
 var r={"frozenOutsideTicks":frozen_outside_ticks,"checks":checks,"failed":failed,"actualOverlaps":total_overlaps,"rows":rows,"sourceBaseline":source_baseline,"accepted":_jsonable(events_all),"effectFeedback":feedback,"outsiderX":outside.position.x,"globalTimeScale":Engine.time_scale}
 var f:=FileAccess.open("res://native-receipt.json",FileAccess.WRITE);f.store_string(JSON.stringify(r,"  "));f.close()
 print("CONTACT GATE ",checks," checks, ",failed.size()," failed, ",total_overlaps," actual contacts, ",events_all.size()," commits ",failed)
 get_tree().quit(0 if failed.is_empty() else 1)
