extends SceneTree

const SRC = preload("res://vendor/scripts/player.gd")
var world: Node2D
var p: CharacterBody2D
var checks := 0
var rows: Array = []
const DT = 1.0/60.0

func _initialize():
	call_deferred("run")

func require(v: bool, msg: String):
	checks += 1
	if not v:
		push_error(msg)
		quit(1)
		assert(v,msg)

func setup(x: float = 0.0, y: float = -35.0):
	if world:
		world.queue_free()
		await process_frame
	for a in ["move_left","move_right","jump","dash"]:
		if not InputMap.has_action(a):
			InputMap.add_action(a)
		Input.action_release(a)
	world = Node2D.new()
	root.add_child(world)
	var floor_body = StaticBody2D.new()
	var fs = CollisionShape2D.new()
	var rect = RectangleShape2D.new()
	rect.size = Vector2(120,20)
	fs.shape = rect
	floor_body.position = Vector2(0,10)
	floor_body.add_child(fs)
	world.add_child(floor_body)
	p = CharacterBody2D.new()
	p.set_script(SRC)
	p.set("max_air_jumps",0)
	var col = CollisionShape2D.new()
	var sh = RectangleShape2D.new()
	sh.size = Vector2(12,20)
	col.shape = sh
	p.add_child(col)
	var anim = AnimatedSprite2D.new()
	anim.name = "AnimatedSprite2D"
	anim.sprite_frames = SpriteFrames.new()
	for n in ["wall_jump","double_jump","jump","fall","run","idle"]:
		anim.sprite_frames.add_animation(n)
	p.add_child(anim)
	p.position = Vector2(x,y)
	world.add_child(p)
	p.set_physics_process(false)
	await physics_frame
	await physics_frame

func step(press: String = "", release: String = ""):
	if press != "":
		Input.action_press(press)
	if release != "":
		Input.action_release(release)
	await physics_frame
	if press!="" or release!="":
		print("INPUT ",press," ",release," jp ",Input.is_action_just_pressed("jump")," jr ",Input.is_action_just_released("jump")," floor ",p.is_on_floor()," coy ",p.get("coyote_timer")," v ",p.velocity)
	p.call("_physics_process",DT)
	if press!="" or release!="":print("AFTER ",p.velocity," coy ",p.get("coyote_timer")," buffer ",p.get("jump_buffer_timer"))

func land():
	for i in range(80):
		await step()
		if p.is_on_floor():
			return
	require(false,"no actual floor contact")

func walk_off():
	Input.action_press("move_right")
	for i in range(150):
		await step()
		if not p.is_on_floor():
			return
	require(false,"failed to walk off actual platform")

func run():
	await setup()
	await land()
	require(p.is_on_floor(),"floor")
	await walk_off()
	await step()
	await step("jump")
	require(p.velocity.y < -290,"source actual short coyote should jump")
	rows.append({"source":"valid_coyote","vy":p.velocity.y})
	await setup()
	await land()
	await walk_off()
	var ticks=0
	await step("dash")
	ticks+=1
	await step("","dash")
	ticks+=1
	while p.get("is_dashing") and ticks<40:
		await step()
		ticks+=1
	require(ticks>6,"actual dash exceeded source coyote duration")
	var residual: float=p.get("coyote_timer")
	await step("jump")
	require(p.velocity.y < -290,"source stale coyote reproduced")
	rows.append({"source":"dash_stale_coyote","air_ticks":ticks+1,"remaining_coyote":residual,"vy":p.velocity.y})
	await setup(0,-31)
	var pressed=false
	for i in range(80):
		if not pressed and p.position.y > -19 and not p.is_on_floor():
			await step("jump")
			pressed=true
		else:
			await step()
		if pressed and p.velocity.y < -290:
			break
	require(pressed and p.velocity.y < -290,"source actual landing buffer")
	rows.append({"source":"valid_landing_buffer","vy":p.velocity.y})
	await setup(0,-100)
	p.velocity.y=-250
	Input.action_press("jump")
	await step("","jump")
	require(p.velocity.y > -180,"source unrelated upward velocity clipped")
	rows.append({"source":"external_upward_release","vy":p.velocity.y})
	var out=FileAccess.open("res://source-receipt.json",FileAccess.WRITE)
	out.store_string(JSON.stringify({"checks":checks,"rows":rows,"upstream":"unchanged player.gd on actual CharacterBody2D, real collision, engine input"}))
	print("SOURCE PASS ",JSON.stringify(rows))
	quit()
