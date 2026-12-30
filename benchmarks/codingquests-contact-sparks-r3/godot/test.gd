extends Node2D
const Sparks=preload("res://contact_sparks.gd")
const Impact=preload("res://upstream_impact.gd")
const HitPause=preload("res://local_hit_pause.gd")
var checks:=0
var failures:=0
func ck(v:bool,name:String)->void:
 checks+=1
 if not v:
  failures+=1
  push_error(name)
func _ready()->void:
 var host:=Node2D.new()
 host.position=Vector2(80,40)
 host.rotation=.35
 add_child(host)
 var a:=Sparks.new()
 var b:=Sparks.new()
 host.add_child(a)
 add_child(b)
 var target:=CharacterBody2D.new()
 target.position=Vector2(22,11)
 target.velocity=Vector2(60,0)
 add_child(target)
 var outside:=CharacterBody2D.new()
 outside.velocity=Vector2(60,0)
 add_child(outside)
 Engine.time_scale=.65
 var contact:=Vector2(41.25,19.5)
 var axis:=Vector2(3,4).normalized()
 # Actual upstream object creates CPUParticles2D and uses parent-local position.
 Impact.burst(host,contact,axis)
 var original:CPUParticles2D=host.get_child(1)
 ck(original.amount==14 and is_equal_approx(original.lifetime,.5) and is_equal_approx(original.spread,rad_to_deg(.62)) and original.initial_velocity_min==90 and original.initial_velocity_max==280 and original.gravity==Vector2(0,260),"native source parameters")
 ck(original.global_position.distance_to(contact)>1.0,"source transformed-parent position discrepancy")
 ck(a.emit_contact(1,contact,axis) and b.emit_contact(1,contact,axis),"emit")
 var initial:=a.snapshot()
 ck(initial.size()==14,"count")
 for p in initial:
  ck(p.p==contact and a.to_global(a.to_local(p.p)).is_equal_approx(contact),"world contact exact through parent")
  var v:Vector2=p.v
  ck(absf(axis.angle_to(v))<=.620001 and v.length()>=89.999 and v.length()<=280.001,"actual source cone and speed")
  ck(p.d>=120 and p.d<=260 and p.size>=1.5 and p.size<=3.5,"source ranges")
 ck(not a.emit_contact(1,contact,axis) and a.snapshot()==initial,"duplicate protected")
 ck(not a.emit_contact(2,contact,Vector2.ZERO) and not a.emit_contact(2,Vector2(INF,0),axis) and not a.emit_contact(2,contact,Vector2(1e30,1e30)) and not a.emit_contact(9007199254740992,contact,axis) and not a.emit_contact(2,Vector2(2e7,0),axis),"invalid input")
 var lease:=HitPause.new()
 ck(lease.begin([target.get_instance_id()],80000,0),"actual R1 local freeze")
 var frozen_frames:=0
 var advanced_while_frozen:=0
 var max_distance:=0.0
 var samples:Array=[]
 var last:Vector2=contact
 for t in range(1,61):
  ck(lease.advance(roundi(t*1000000.0/120)),"lease tick")
  ck(a.advance(t) and b.advance(t),"step")
  if lease.frozen(target.get_instance_id()):
   frozen_frames+=1
   ck(target.position==Vector2(22,11),"actor freeze")
   if not a.snapshot().is_empty() and a.snapshot()[0].p!=last: advanced_while_frozen+=1
  else:
   target.position+=target.velocity/120.0
  outside.position+=outside.velocity/120.0
  var current:=a.snapshot()
  ck(current==b.snapshot(),"same seed / time")
  ck(Engine.time_scale==.65 or is_equal_approx(Engine.time_scale,.65),"world scale unchanged")
  if not current.is_empty():
   last=current[0].p
   for p in current:
    ck(p.p.is_finite() and p.v.is_finite(),"finite")
    max_distance=maxf(max_distance,contact.distance_to(p.p))
  if t in [1,9,30,59,60]:
   var row:Array=[]
   for p in current:row.append([p.p.x,p.p.y,p.v.x,p.v.y])
   samples.append({"tick":t,"values":row})
 ck(a.snapshot().is_empty() and b.snapshot().is_empty(),"exact expiry")
 ck(frozen_frames==9 and advanced_while_frozen==9 and outside.position.x==30 and target.position.x==47.5,"particles run while only struck actor stopped")
 ck(not a.advance(59),"negative time")
 a.reset()
 for i in range(16): ck(a.emit_contact(i,contact,axis),"bounded allocation")
 ck(a.snapshot().size()==224 and not a.emit_contact(16,contact,axis),"cap atomic")
 ck(a.advance(500000) and a.snapshot().is_empty(),"large tick O(1) expiry")
 ck(a.emit_contact(16,contact,axis),"restart after expiry")
 a.set_effect_enabled(false)
 ck(a.snapshot().is_empty() and not a.emit_contact(17,contact,axis),"off exact no particles")
 a.set_effect_enabled(true)
 ck(a.emit_contact(17,contact,axis),"re-on")
 a.reduced_motion=true
 ck(a.advance(500001) and a.snapshot().is_empty() and not a.emit_contact(18,contact,axis),"reduced motion")
 Engine.time_scale=1.0
 var rec={"checks":checks,"failures":failures,"frozen_frames":frozen_frames,"vfx_advance_while_frozen":advanced_while_frozen,"particles_per_burst":14,"capacity":224,"max_distance":max_distance,"samples":samples,"original_node":"CPUParticles2D","original_world_position":[original.global_position.x,original.global_position.y],"target_end":target.position.x,"outside_end":outside.position.x}
 var f:=FileAccess.open("res://receipt.json",FileAccess.WRITE)
 f.store_string(JSON.stringify(rec,"  "))
 print("CONTACT_SPARKS ",JSON.stringify({"checks":checks,"failures":failures,"frozen_frames":frozen_frames,"vfx_advance":advanced_while_frozen}))
 get_tree().quit(1 if failures else 0)
