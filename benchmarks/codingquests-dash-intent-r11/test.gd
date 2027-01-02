extends SceneTree
const Dash=preload("res://dash_intent.gd")
var checks=0
var cross=0
var actual=[]
var world:Node2D
var actor:CharacterBody2D
func _initialize():
 call_deferred("run")
func ck(v:bool,msg:String="check"):
 checks+=1
 if not v:
  push_error(msg)
  quit(1)
  assert(v,msg)
func same(a,b)->bool:
 if typeof(a)==TYPE_DICTIONARY and typeof(b)==TYPE_DICTIONARY:
  if a.size()!=b.size():return false
  for k in a:
   if not b.has(k) or not same(a[k],b[k]):return false
  return true
 if typeof(a)==TYPE_ARRAY and typeof(b)==TYPE_ARRAY:
  if a.size()!=b.size():return false
  for i in range(a.size()):
   if not same(a[i],b[i]):return false
  return true
 if (typeof(a)==TYPE_FLOAT or typeof(a)==TYPE_INT) and (typeof(b)==TYPE_FLOAT or typeof(b)==TYPE_INT):
  return absf(float(a)-float(b))<=1e-10
 return typeof(a)==typeof(b) and a==b
func vec(t:int,extra:Dictionary={}) -> Dictionary:
 var e={"tick":t,"mx":0.0,"my":0.0,"ax":0.0,"ay":0.0,"down":false,"allow":true,"override":false}
 e.merge(extra,true)
 return e
func crossrun(rows:Array):
 var d=Dash.new()
 for x in rows:
  var before=d.snapshot()
  var a=d.begin(x.event)
  ck(same(a,x.intent),"cross intent "+str(x.event.tick))
  ck(same(d.snapshot(),before) and d.begin(x.event)==null,"staged unchanged")
  var b=d.commit(x.event.tick,x.blocked)
  ck(same(b,x.receipt) and same(d.snapshot(),x.state),"cross commit "+str(x.event.tick))
  ck(d.commit(x.event.tick,false)==null,"duplicate commit")
  cross+=1
func bodysetup(wall:bool=false):
 if is_instance_valid(world):
  world.queue_free()
  await process_frame
 world=Node2D.new()
 root.add_child(world)
 actor=CharacterBody2D.new()
 actor.motion_mode=CharacterBody2D.MOTION_MODE_FLOATING
 var c=CollisionShape2D.new()
 var rect=RectangleShape2D.new()
 rect.size=Vector2(12,12)
 c.shape=rect
 actor.add_child(c)
 world.add_child(actor)
 if wall:
  var w=StaticBody2D.new()
  w.position=Vector2(25,0)
  var wc=CollisionShape2D.new()
  var wr=RectangleShape2D.new()
  wr.size=Vector2(10,200)
  wc.shape=wr
  w.add_child(wc)
  world.add_child(w)
 await physics_frame
 await physics_frame
func actual_step(d,e):
 await physics_frame
 var i=d.begin(e)
 ck(i!=null,"actual begin")
 if i.ownsVelocity:actor.velocity=Vector2(i.vx,i.vy)
 var before=actor.position
 actor.move_and_slide()
 var blocked=false
 if i.dash:
  var direction=Vector2(i.vx,i.vy).normalized()
  for j in range(actor.get_slide_collision_count()):
   if actor.get_slide_collision(j).get_normal().dot(direction)<-0.5:blocked=true
 var r=d.commit(e.tick,blocked)
 ck(r!=null,"actual commit")
 return {"intent":i,"receipt":r,"blocked":blocked,"pos":[actor.position.x,actor.position.y],"movement":[actor.position.x-before.x,actor.position.y-before.y],"collision":actor.get_slide_collision_count()}
func run():
 var vectors=JSON.parse_string(FileAccess.get_file_as_string("res://js-vectors.json"))
 for sc in vectors.scenarios:crossrun(sc.rows)
 crossrun(vectors.rows)
 var d=Dash.new()
 for e in [vec(-1),vec(1),vec(0,{"down":1}),vec(0,{"mx":2}),vec(0,{"ax":INF}),vec(0,{"override":null}),null]:
  ck(d.begin(e)==null and d.snapshot().tick==-1,"malformed")
 ck(d.commit(0,false)==null)
 ck(d.begin(vec(0,{"down":true}))!=null)
 ck(d.commit(0,1)==null and d.commit(1,false)==null)
 ck(not d.abort(1) and not d.abort(false) and d.abort(0) and d.snapshot().tick==-1)
 ck(d.begin(vec(0,{"down":true}))!=null and d.commit(0,false).started)

 await bodysetup()
 d=Dash.new()
 var a=await actual_step(d,vec(0,{"mx":1.0,"down":true}))
 ck(a.receipt.protectedTick and a.intent.started)
 for t in range(1,9):
  a=await actual_step(d,vec(t,{"my":-1.0,"down":true}))
  ck(a.receipt.protectedTick and a.intent.vx==520.0 and a.intent.vy==0.0)
 ck(absf(actor.position.x-78.0)<.001 and not a.receipt.activeNext and a.receipt.reason=="expired")
 actual.append({"case":"actual_open_dash","distance":actor.position.x,"protectedTicks":9,"directionLocked":true})
 # Held input does not restart on cooldown expiry, a fresh edge does.
 for t in range(9,37):
  a=await actual_step(d,vec(t,{"down":true}))
  ck(not a.intent.started)
 a=await actual_step(d,vec(37,{"down":false}))
 a=await actual_step(d,vec(38,{"down":true,"ax":-1.0}))
 ck(a.intent.started and a.intent.vx==-520.0)
 actual.append({"case":"actual_hold_and_rearm","startsAt":38,"heldRejected":true})
 await bodysetup(true)
 d=Dash.new()
 a=await actual_step(d,vec(0,{"mx":1.0,"down":true}))
 ck(a.receipt.protectedTick)
 a=await actual_step(d,vec(1,{"mx":1.0,"down":true}))
 ck(a.blocked and a.collision>0 and a.receipt.reason=="wall" and not a.receipt.protectedTick and not a.receipt.activeNext)
 var wallpos=actor.position.x
 a=await actual_step(d,vec(2,{"mx":1.0,"down":true}))
 ck(not a.intent.dash and actor.position.x<=14.01)
 actual.append({"case":"actual_wall_cancels","wallX":wallpos,"blockedProtected":false,"nextDash":a.intent.dash})
 await bodysetup()
 d=Dash.new()
 a=await actual_step(d,vec(0,{"ax":0.0,"ay":-2.0,"down":true}))
 ck(a.intent.vx==0.0 and a.intent.vy==-520.0 and actor.position.y<0)
 actor.velocity=Vector2(-70,115)
 a=await actual_step(d,vec(1,{"override":true,"down":true}))
 ck(not a.intent.ownsVelocity and not a.receipt.protectedTick and not a.receipt.activeNext and absf(actor.velocity.x+70)<.001 and absf(actor.velocity.y-115)<.001)
 actual.append({"case":"actual_aim_and_external_impulse","movement":a.movement,"velocity":[actor.velocity.x,actor.velocity.y],"protected":a.receipt.protectedTick})
 await bodysetup()
 d=Dash.new()
 a=await actual_step(d,vec(0,{"mx":1.0,"my":1.0}))
 ck(absf(actor.velocity.length()-180.0)<.001)
 actual.append({"case":"actual_normalized_diagonal","speed":actor.velocity.length()})
 var f=FileAccess.open("res://native-receipt.json",FileAccess.WRITE)
 f.store_string(JSON.stringify({"checks":checks,"crossDecisionStatePairs":cross,"actualPhysics":actual},"  "))
 f.close()
 print(JSON.stringify({"checks":checks,"crossDecisionStatePairs":cross,"actualPhysics":actual}))
 world.queue_free()
 await process_frame
 quit()
