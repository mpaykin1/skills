extends Node2D
const Shake = preload("res://camera_trauma.gd")
var checks := 0
var fail := 0
func ck(v: bool, name: String) -> void:
 checks += 1
 if not v:
  fail += 1
  push_error(name)

func _ready() -> void:
 var cam := Camera2D.new()
 cam.position = Vector2(80.0,40.0)
 cam.ignore_rotation = false
 add_child(cam)
 cam.make_current()
 var actor := CharacterBody2D.new()
 actor.position = Vector2(8,9)
 actor.velocity = Vector2(3,4)
 add_child(actor)
 var a := Shake.new(103)
 var b := Shake.new(103)
 var base := Vector2(4.25,-2.5)
 var roll := 0.13
 Engine.time_scale = 0.65
 a.apply(cam,base,roll)
 ck(cam.offset == base and is_equal_approx(cam.rotation,roll),"OFF exact base")
 ck(a.hit(0,Vector2.RIGHT) and b.hit(0,Vector2.RIGHT),"first event")
 ck(not a.hit(0,Vector2.LEFT),"duplicate rejected")
 ck(is_equal_approx(a.trauma,.42) and a.kick == Vector2(11,0),"direction / trauma")
 var samples: Array = []
 var max_off := 0.0
 var max_roll := 0.0
 var changes := 0
 var last := Vector2.ZERO
 for i in range(120):
  if i == 8:
   ck(a.hit(1,Vector2.UP) and b.hit(1,Vector2.UP),"stack")
   ck(a.trauma <= 1.0 and a.kick.length() <= 11.00001,"bounded kick")
  if i == 10:
   var before := a.trauma
   ck(not a.hit(1,Vector2.DOWN,1.0) and a.trauma == before,"duplicate doesn't stack")
  if i == 24:
   ck(a.hit(2,Vector2.ZERO,0.99) and b.hit(2,Vector2.ZERO,0.99),"directionless impulse")
  ck(a.step(1.0/60) and b.step(1.0/60),"fixed delta")
  var v := a.sample()
  var w := b.sample()
  ck(v.offset == w.offset and v.roll == w.roll,"same seed/event/tick")
  # Base camera tracking moves independently, effect does not accumulate drift.
  var tracking := base+Vector2(float(i)*.1,0)
  a.apply(cam,tracking,roll)
  ck(cam.offset.is_equal_approx(tracking+v.offset) and is_equal_approx(cam.rotation,roll+v.roll),"composition actual Camera2D")
  ck(actor.position == Vector2(8,9) and actor.velocity == Vector2(3,4) and is_equal_approx(Engine.time_scale,.65),"protected physics/time")
  max_off=maxf(max_off,v.offset.length())
  max_roll=maxf(max_roll,absf(v.roll))
  if v.offset != last: changes += 1
  last=v.offset
  samples.append([i,a.trauma,v.offset.x,v.offset.y,v.roll])
 ck(max_off<=sqrt(2.0)*13+11.0001 and max_roll<=.046001,"amplitude caps")
 ck(changes>=20,"real continuous signal")
 a.apply(cam,base,roll)
 ck(cam.offset==base and is_equal_approx(cam.rotation,roll),"exact settled return")
 ck(a.hit(3,Vector2.RIGHT),"reON")
 a.reduced_motion=true
 a.apply(cam,base,roll)
 ck(cam.offset==base and is_equal_approx(cam.rotation,roll),"reduced motion")
 a.reduced_motion=false
 a.apply(cam,base,roll)
 ck(cam.offset!=base,"reON active")
 var t=a.time_s
 ck(not a.step(-.1) and a.time_s==t,"bad delta")
 ck(not a.hit(-1,Vector2.RIGHT) and not a.hit(5,Vector2(INF,0)) and not a.hit(5,Vector2.RIGHT,INF) and not a.hit(5,Vector2.RIGHT,0),"bad events")
 Engine.time_scale=1.0
 var r={"native":"Godot Camera2D actual node/FastNoiseLite","checks":checks,"fail":fail,"max_offset":max_off,"max_roll":max_roll,"changed_samples":changes,"samples":samples}
 var f=FileAccess.open("res://receipt.json",FileAccess.WRITE)
 f.store_string(JSON.stringify(r,"  "))
 print("META_CAMERA_R2 ",JSON.stringify({"checks":checks,"fail":fail,"max_offset":max_off,"max_roll":max_roll,"changed_samples":changes}))
 get_tree().quit(1 if fail else 0)
