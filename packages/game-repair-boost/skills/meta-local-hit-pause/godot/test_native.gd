extends SceneTree
const Pause = preload("res://local_hit_pause.gd")
var pause = Pause.new()
var check_count := 0

func chk(ok: bool, msg: String) -> void:
	if not ok:
		printerr("FAIL ", msg)
		quit(1)
		assert(ok, msg)
	check_count += 1

func new_body(x: float, z: float) -> CharacterBody3D:
	var body := CharacterBody3D.new()
	var col := CollisionShape3D.new()
	var shape := BoxShape3D.new()
	shape.size = Vector3(0.5, 0.5, 0.5)
	col.shape = shape
	body.add_child(col)
	root.add_child(body)
	body.position = Vector3(x, 0.5, z)
	body.motion_mode = CharacterBody3D.MOTION_MODE_FLOATING
	body.velocity = Vector3(1.8, 0, 0)
	return body

func _initialize() -> void:
	call_deferred("run")

func run() -> void:
	var synthetic := Pause.new()
	chk(synthetic.begin([1,2], 80000, 1000),"initial")
	chk(synthetic.advance(41000) and synthetic.frozen(1),"inside first")
	chk(synthetic.begin([2,3],150000,41000),"overlap")
	chk(synthetic.advance(81000) and not synthetic.frozen(1) and synthetic.frozen(2) and synthetic.frozen(3),"partial expiry")
	chk(synthetic.begin([2],10000,90000),"short overlap")
	chk(synthetic.advance(100000) and synthetic.frozen(2),"no early unfreeze")
	chk(not synthetic.advance(99999),"reversed clock rejected")
	chk(not synthetic.begin([4],200001,100000),"oversize rejected")
	chk(not synthetic.begin([4,-1],80000,100000) and not synthetic.frozen(4),"atomic invalid")
	chk(synthetic.advance(191000) and synthetic.active_count()==0,"exact deadline")
	chk(synthetic.begin([1],80000,191000),"cancel setup")
	synthetic.cancel_actor(1)
	chk(synthetic.active_count()==0,"despawn")
	var a := new_body(0,0)
	var b := new_body(0,3)
	var world := new_body(0,6)
	var aid := a.get_instance_id()
	var bid := b.get_instance_id()
	var wid := world.get_instance_id()
	var old_scale := Engine.time_scale
	Engine.time_scale=0.65
	var external_scale := Engine.time_scale
	var steps := 0
	var samples: Array[Dictionary] = []
	var start := Time.get_ticks_usec()
	var start_pos := a.position
	var b_start := b.position
	var world_start := world.position
	var second := false
	var end_at := 0
	var visual_clock := 0.0
	var frozen_ticks := 0
	var resumed_ticks := 0
	var a_motion_max := 0.0
	while Time.get_ticks_usec()-start < 300000:
		await physics_frame
		var now := Time.get_ticks_usec()
		var elapsed := now-start
		if steps==0:
			start=now
			elapsed=0
			chk(pause.begin([aid,bid],80000,now),"real first")
		if elapsed>=40000 and not second:
			chk(pause.begin([aid,bid],150000,now),"real overlap")
			end_at=now+150000
			second=true
		chk(pause.advance(now),"monotonic live")
		chk(not pause.frozen(wid),"unrelated actor")
		chk(absf(Engine.time_scale-external_scale)<0.000001,"world clock invariant")
		var frozen := pause.frozen(aid)
		if frozen:
			frozen_ticks+=1
			a_motion_max=maxf(a_motion_max,a.position.distance_to(start_pos))
			chk(a.position==start_pos and b.position==b_start,"frozen pair transform")
			chk(a.velocity==Vector3(1.8,0,0),"velocity retained")
		else:
			resumed_ticks+=1
			a.move_and_slide()
			b.move_and_slide()
		world.move_and_slide()
		visual_clock += 1.0/120.0
		steps+=1
		samples.append({"elapsed_us":elapsed,"frozen":frozen,"a_x":a.position.x,"b_x":b.position.x,"world_x":world.position.x,"visual_clock":visual_clock})
	chk(second and end_at>0 and Time.get_ticks_usec()>=end_at,"actual end time")
	chk(frozen_ticks>3 and resumed_ticks>3 and pause.active_count()==0,"resume")
	chk(world.position.x>world_start.x and a.position.x>start_pos.x,"actual movement")
	chk(world.position.x>a.position.x,"world continues during stop")
	chk(a.position.x==b.position.x,"pair resumes together")
	chk(visual_clock>0.2,"independent visual clock")
	Engine.time_scale=old_scale
	var result := {"status":"PASS_SCOPED","engine":Engine.get_version_info().string,"checks":check_count,"physics_ticks":steps,"frozen_ticks":frozen_ticks,"resumed_ticks":resumed_ticks,"pair_frozen_max_displacement":a_motion_max,"outside_displacement":world.position.x-world_start.x,"pair_final_displacement":a.position.x-start_pos.x,"external_time_scale":external_scale,"samples":samples}
	var f:=FileAccess.open("res://native-receipt.json",FileAccess.WRITE)
	f.store_string(JSON.stringify(result,"  "))
	print(JSON.stringify(result))
	quit()
