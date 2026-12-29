extends SceneTree
const Src=preload("res://upstream-game-feel.gd")
func _initialize() -> void:
	call_deferred("run")
func run() -> void:
	var core=Src.new()
	root.add_child(core)
	Engine.time_scale=0.65
	core.hit_stop(0.15)
	await create_timer(0.04,true,false,true).timeout
	core.hit_stop(0.02)
	await create_timer(0.04,true,false,true).timeout
	var premature: bool=not core.frozen
	var changed: bool=is_equal_approx(Engine.time_scale,1.0)
	if not premature or not changed:
		printerr("expected upstream standalone incompatibility not observed")
		quit(1)
	else:
		var out={"status":"EXPECTED_NEGATIVE","source_scope":"Standalone baseline latest-hit behavior and default world time restoration; unsuitable for existing external clock without adapter.","premature_relative_to_longer_prior_lease":premature,"external_world_scale_reset":changed,"before":0.65,"after":Engine.time_scale}
		var f=FileAccess.open("res://upstream-negative.json",FileAccess.WRITE)
		f.store_string(JSON.stringify(out,"  "))
		print(JSON.stringify(out))
		quit(0)
