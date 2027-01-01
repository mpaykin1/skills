extends SceneTree
func _initialize():
	call_deferred("run")
func run():
	var actor := Node.new()
	var stats := StatsComponent.new()
	stats.name = "Stats"
	var strength := Stat.new()
	strength.stat_name = &"strength"
	strength.base_value = 10
	strength.max_value = 999
	stats.stat_definitions = [strength]
	actor.add_child(stats)
	var lev := LevelingComponent.new()
	lev.stats_component_path = NodePath("../Stats")
	lev.max_level = 12
	actor.add_child(lev)
	root.add_child(actor)
	var cost := []
	for i in range(2,13):
		cost.append(lev.get_xp_for_level(i))
	lev.add_xp(250)
	var valid = lev.get_save_data()
	var ok = lev.spend_stat_point(&"strength",2)
	assert(ok and lev.available_stat_points == 4 and stats.get_stat(&"strength").base_value == 12.0)
	var before = lev.get_save_data()
	lev.add_xp(-10)
	var negativeXP = lev.get_save_data()
	var negativeSpend = lev.spend_stat_point(&"strength",-2)
	var afterNeg = lev.get_save_data()
	assert(valid == {"level":3,"xp":0,"stat_points":6})
	assert(negativeXP.xp == -10 and negativeSpend and afterNeg.stat_points == 6 and stats.get_stat(&"strength").base_value == 10.0)
	lev.load_save_data({"level":999,"xp":-7,"stat_points":999})
	var malformed = lev.get_save_data()
	assert(malformed.level == 999 and malformed.xp == -7)
	print("SOURCE ",JSON.stringify({"cost":cost,"valid":valid,"before":before,"negativeXP":negativeXP,"negativeSpend":negativeSpend,"afterNeg":afterNeg,"malformed":malformed}))
	quit()
