extends SceneTree

const Stock = preload("res://upstream/save_system/SaveManager.gd")
const Utils = preload("res://upstream/save_system/SaveUtils.gd")
const Store = preload("res://slot_transaction.gd")
var checks := 0
var failures: Array[String] = []

func check(x: bool, label: String) -> void:
 checks += 1
 if not x:
  failures.append(label)

func equivalent(a: Variant, b: Variant) -> bool:
 if (typeof(a) == TYPE_INT or typeof(a) == TYPE_FLOAT) and (typeof(b) == TYPE_INT or typeof(b) == TYPE_FLOAT):
  return float(a) == float(b)
 if typeof(a) != typeof(b):
  return false
 if typeof(a) == TYPE_DICTIONARY:
  if a.size() != b.size():
   return false
  for k in a:
   if not b.has(k) or not equivalent(a[k], b[k]):
    return false
  return true
 if typeof(a) == TYPE_ARRAY:
  if a.size() != b.size():
   return false
  for i in range(a.size()):
   if not equivalent(a[i], b[i]):
    return false
  return true
 return a == b

func write(path: String, text: String) -> void:
 var f := FileAccess.open(path, FileAccess.WRITE)
 assert(f != null)
 f.store_string(text)
 f.close()

func _initialize() -> void:
 call_deferred("run")

func run() -> void:
 var stock := Stock.new()
 root.add_child(stock)
 check(Utils.dict_to_vec3(Utils.vec3_to_dict(Vector3(1.25, -2, 3.5))) == Vector3(1.25, -2, 3.5), "actual source vector conversion")
 check(stock.save_slot(31, {"player": {"value": 1}, "removed_nodes": ["/root/Item"]}, "old") == OK, "actual stock save")
 check(stock.load_slot(31)["state"]["player"]["value"] == 1, "actual stock load")
 # Only isolated fixture directory. Actual source updates state before meta; force failed meta rename.
 var meta := "user://saves/slot_0031/meta.json"
 check(DirAccess.remove_absolute(meta) == OK, "fixture old meta remove")
 check(DirAccess.make_dir_recursive_absolute(meta) == OK, "fixture meta path blocked by directory")
 var err := stock.save_slot(31, {"player": {"value": 2}}, "new")
 var after := stock.load_slot(31)
 check(err != OK and after["ok"] and after["state"]["player"]["value"] == 2, "actual stock half-commit reproduction")
 check(stock.save_slot(32, {"player": {"value": 1}}, "old") == OK, "actual stock future fixture")
 write("user://saves/slot_0032/state.json", JSON.stringify({"version": 999, "data": {"player": {"value": 999}}}))
 var future := stock.load_slot(32)
 check(future["ok"] and future["state"]["player"]["value"] == 999, "actual stock unknown version accepted")
 root.remove_child(stock)
 stock.free()
 var store := Store.new("user://meta_r6_test")
 var a := {"player": {"position": {"x": 1.25, "y": -2.0, "z": 3.5}, "hp": 100}, "removed_nodes": ["world:A:item:1"]}
 var b := {"player": {"position": {"x": 2.0, "y": 3.0, "z": -4.0}, "hp": 93}, "removed_nodes": ["world:A:item:1", "world:B:item:2"]}
 check(not store.inspect(1)["ok"] and store.inspect(1)["reason"] == "empty", "empty")
 check(store.commit(1, a, "A", 0, 100)["ok"], "generation A commit")
 var first := store.inspect(1)
 check(first["ok"] and first["revision"] == 1 and equivalent(first["data"]["state"], a) and first["data"]["summary"] == "A", "A state+meta coherent")
 check(first["active"] == "a" and first["data"]["created_unix"] == 100, "initial data")
 check(not store.commit(1, b, "stale", 0, 101)["ok"], "stale CAS rejected")
 for f in ["after_tmp", "after_inactive_remove", "before_rename"]:
  check(not store.commit(1, b, "B", 1, 101, f)["ok"], "precommit failure " + f)
  check(store.inspect(1)["revision"] == 1 and equivalent(store.inspect(1)["data"]["state"], a), "last committed unchanged " + f)
 check(store.commit(1, b, "B", 1, 102, "after_rename")["ok"], "commit boundary")
 var second := store.inspect(1)
 check(second["revision"] == 2 and second["active"] == "b" and equivalent(second["data"]["state"], b) and second["data"]["summary"] == "B" and second["data"]["created_unix"] == 100, "B coherent")
 for f in ["after_tmp", "after_inactive_remove", "before_rename"]:
  check(not store.commit(1, a, "C", 2, 103, f)["ok"], "existing inactive slot fault " + f)
  check(store.inspect(1)["revision"] == 2 and equivalent(store.inspect(1)["data"]["state"], b), "B kept despite inactive removal " + f)
 check(store.commit(1, a, "C", 2, 104)["ok"] and store.inspect(1)["revision"] == 3, "A reuse")
 write("user://meta_r6_test/slot_0001/a.json", "broken")
 var rec := store.inspect(1)
 check(rec["ok"] and rec["revision"] == 2 and rec["recovered"] and equivalent(rec["data"]["state"], b), "corrupt newest fallback")
 check(store.commit(1, a, "C2", 2, 105)["ok"] and store.inspect(1)["revision"] == 3, "recovered repair")
 check(not store.commit(1, {"removed_nodes": ["same","same"]}, "", 3, 106)["ok"], "duplicate tombstones")
 check(not store.commit(1, {"removed_nodes": null}, "", 3, 106)["ok"], "null tombstones rejected")
 check(not store.commit(1, {"x": INF}, "", 3, 106)["ok"], "nonfinite rejected")
 check(not store.commit(1, {"x": Vector3.ONE}, "", 3, 106)["ok"], "unsafe native object rejected")
 check(not store.commit(1, {"x":"z".repeat(5000)}, "", 3, 106)["ok"], "too long value rejected")
 check(not store.commit(1, a, "", 3, 103)["ok"], "timestamp regression")
 check(not store.commit(0, a, "", 0, 100)["ok"], "invalid slot")
 check(store.inspect(1)["revision"] == 3, "all negatives no mutation")
 write("user://meta_r6_test/slot_0001/a.json", "broken")
 write("user://meta_r6_test/slot_0001/b.json", "broken")
 check(not store.inspect(1)["ok"] and store.inspect(1)["reason"] == "corrupt", "both corrupt fail closed")
 check(not store.commit(1, a, "", 0, 110)["ok"], "both corrupt not overwritten")
 # Cross-language fixture retained in isolated user data.
 check(store.commit(2, a, "跨语言 fixture", 0, 1000)["ok"], "fixture native")
 check(store.commit(2, b, "fresh", 1, 1001)["ok"], "fixture native revision2")
 # Genuine blocked inactive path: active generation remains untouched if rename cannot publish.
 check(store.commit(4, a, "good", 0, 1010)["ok"], "blocked path baseline")
 check(DirAccess.make_dir_recursive_absolute("user://meta_r6_test/slot_0004/b.json") == OK, "inactive path directory fixture")
 check(not store.commit(4, b, "bad", 1, 1011)["ok"], "actual inactive publish failure")
 check(store.inspect(4)["revision"] == 1 and equivalent(store.inspect(4)["data"]["state"], a), "actual blocked publication old exact")
 # Recomputed checksum does not permit unsupported version/slot. No apply occurs on inspect.
 check(store.commit(5, a, "version", 0, 1020)["ok"], "unknown version fixture")
 var fp := "user://meta_r6_test/slot_0005/a.json"
 var disk: Dictionary = JSON.parse_string(FileAccess.get_file_as_string(fp))
 var wrapped: Dictionary = JSON.parse_string(disk["payload"])
 wrapped["version"] = 999
 disk["payload"] = JSON.stringify(wrapped)
 disk["sha256"] = disk["payload"].sha256_text()
 write(fp, JSON.stringify(disk))
 check(not store.inspect(5)["ok"] and store.inspect(5)["reason"] == "corrupt", "adapted unknown version rejected")
 check(not store.commit(5, a, "", 0, 1021)["ok"], "unsupported version not overwritten")
 var out := {"checks": checks, "failures": failures, "actualStockPartialCommitError": err, "actualStockStateAfterFailedSave": after["state"], "actualStockFutureVersionAccepted": future["ok"], "fixture": store.inspect(2), "scope": "isolated actual Godot stock plus native slot transaction; process-stage faults, not power-loss or browser proof"}
 print(JSON.stringify(out))
 quit(0 if failures.is_empty() else 1)
