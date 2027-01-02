extends Node
const SRC = preload("res://vendor/scripts/Player.gd")
const DT = 1.0 / 60.0
var world: Node2D
var p: CharacterBody2D
var rows = []
var checks = 0
func _ready():
 call_deferred("run")
func require(v:bool,msg:String):
 checks += 1
 if not v:
  push_error(msg)
  get_tree().quit(1)
  assert(v,msg)
func setup(wall:bool):
 if is_instance_valid(world):
  world.queue_free()
  await get_tree().process_frame
 for a in ["move_left","move_right","move_up","move_down","dash"]:
  if not InputMap.has_action(a): InputMap.add_action(a)
  Input.action_release(a)
 world=Node2D.new()
 add_child(world)
 if wall:
  var b=StaticBody2D.new()
  b.position=Vector2(25,0)
  var c=CollisionShape2D.new()
  var r=RectangleShape2D.new()
  r.size=Vector2(10,200)
  c.shape=r
  b.add_child(c)
  world.add_child(b)
 p=CharacterBody2D.new()
 p.set_script(SRC)
 p.motion_mode=CharacterBody2D.MOTION_MODE_FLOATING
 var pc=CollisionShape2D.new()
 var r2=RectangleShape2D.new()
 r2.size=Vector2(12,12)
 pc.shape=r2
 p.add_child(pc)
 var sprite=Sprite2D.new()
 sprite.name="Sprite2D"
 var im=Image.create_empty(8,8,false,Image.FORMAT_RGBA8)
 im.fill(Color.WHITE)
 sprite.texture=ImageTexture.create_from_image(im)
 p.add_child(sprite)
 var weapon=Node2D.new()
 weapon.name="WeaponPivot"
 p.add_child(weapon)
 world.add_child(p)
 p.set_physics_process(false)
 await get_tree().physics_frame
 await get_tree().physics_frame
func step(pressed:String="",released:String=""):
 if pressed!="":Input.action_press(pressed)
 if released!="":Input.action_release(released)
 await get_tree().physics_frame
 p.call("_physics_process",DT)
 return {"dash":p.get("_is_dashing"),"invincible":p.get("is_invincible"),"pos":[p.position.x,p.position.y],"velocity":[p.velocity.x,p.velocity.y],"collisions":p.get_slide_collision_count(),"cooldown":p.get("_dash_cd_timer")}
func run():
 await setup(false)
 Input.action_press("move_right")
 Input.action_press("move_down")
 var a=await step()
 require(absf(p.velocity.length()-180)<.001,"original diagonal normalization")
 rows.append({"source":"actual_diagonal","speed":p.velocity.length()})
 await setup(false)
 Input.action_press("move_right")
 var b=await step("dash")
 require(b.dash and b.invincible and absf(p.velocity.x-520)<.001,"source dash start")
 var start=p.position.x
 Input.action_release("move_right")
 Input.action_press("move_up")
 var frames=1
 var locked=true
 while b.dash and frames<20:
  b=await step()
  if b.dash:
   locked=locked and absf(p.velocity.x-520)<.001 and absf(p.velocity.y)<.001
  frames+=1
 require(locked and not b.invincible,"source direction lock and expiry")
 rows.append({"source":"actual_open_dash","ticksUntilEnd":frames,"locked":locked,"startXAfterFirstTick":start,"finalX":p.position.x,"cooldown":b.cooldown})
 await setup(true)
 Input.action_press("move_right")
 var c=await step("dash")
 var blockedAt=-1
 var protectedBlocked=0
 var t=0
 while c.dash and t<20:
  if c.collisions>0:
   if blockedAt<0:blockedAt=t
   if c.invincible:protectedBlocked+=1
  t+=1
  c=await step()
 require(blockedAt>=0 and protectedBlocked>0,"actual source dash keeps i-frames after collision")
 rows.append({"source":"actual_blocking_wall","wallTick":blockedAt,"protectedBlockedTicks":protectedBlocked,"dashTicks":t,"endX":p.position.x,"endInvincible":c.invincible})
 var f=FileAccess.open("res://source-receipt.json",FileAccess.WRITE)
 f.store_string(JSON.stringify({"checks":checks,"rows":rows},"  "))
 f.close()
 print(JSON.stringify(rows))
 world.queue_free()
 await get_tree().process_frame
 get_tree().quit()
