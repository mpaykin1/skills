extends SceneTree
const Store = preload("res://slot_transaction.gd")
func _initialize() -> void:
 var s := Store.new("user://meta_r6_test")
 var r := s.inspect(3)
 var ok: bool = r["ok"] and r["revision"] == 1 and r["data"]["summary"] == "JS→Godot" and r["data"]["state"]["player"]["position"]["x"] == -1.125 and r["data"]["state"]["player"]["hp"] == 87 and r["data"]["state"]["removed_nodes"] == ["world:节点:3"]
 var own := s.inspect(2)
 var own_ok: bool = own["ok"] and own["revision"] == 2 and own["data"]["state"]["player"]["hp"] == 93 and own["data"]["summary"] == "fresh"
 print(JSON.stringify({"crossLanguageFixtureActualGodotRead": ok, "nativeRestartReadExact": own_ok, "state": r}))
 quit(0 if ok and own_ok else 1)
