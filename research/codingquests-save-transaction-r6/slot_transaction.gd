# Original META adaptation of CodingQuests MIT source slot/persist/version pattern.
# Single writer; two validated complete generations, no deletion of active data.
extends RefCounted

const FORMAT := 1
const MAX_REV := 1000000000
const MAX_BYTES := 131072
var root: String
var busy := false

func _init(folder: String = "user://meta_save_r6") -> void:
 root = folder
 assert(root.begins_with("user://") and not root.contains(".."))

func _valid_slot(slot: int) -> bool:
 return slot >= 1 and slot <= 9999

func _path(slot: int, gen: String) -> String:
 return "%s/slot_%04d/%s.json" % [root, slot, gen]

func _integer_range(x: Variant, low: int, high: int) -> bool:
 if typeof(x) != TYPE_INT and typeof(x) != TYPE_FLOAT:
  return false
 return is_finite(float(x)) and float(x) == floor(float(x)) and x >= low and x <= high

func _json_safe(x: Variant, depth: int, count: Array[int]) -> bool:
 count[0] += 1
 if depth > 10 or count[0] > 4096:
  return false
 match typeof(x):
  TYPE_NIL, TYPE_BOOL:
   return true
  TYPE_INT, TYPE_FLOAT:
   return is_finite(float(x)) and abs(float(x)) <= 9007199254740991.0
  TYPE_STRING:
   return x.to_utf8_buffer().size() <= 4096
  TYPE_ARRAY:
   for v in x:
    if not _json_safe(v, depth + 1, count):
     return false
   return true
  TYPE_DICTIONARY:
   for k in x:
    if typeof(k) != TYPE_STRING or k in ["__proto__", "prototype", "constructor"] or k.to_utf8_buffer().size() > 256:
     return false
    if not _json_safe(x[k], depth + 1, count):
     return false
   return true
 return false

func _state_valid(state: Variant) -> bool:
 if typeof(state) != TYPE_DICTIONARY or not _json_safe(state, 0, [0]):
  return false
 var removed: Variant = state.get("removed_nodes", [])
 if typeof(removed) != TYPE_ARRAY or removed.size() > 1024:
  return false
 var seen := {}
 for id in removed:
  if typeof(id) != TYPE_STRING or id.is_empty() or id.to_utf8_buffer().size() > 256 or seen.has(id):
   return false
  seen[id] = true
 return true

func _parse(text: String) -> Variant:
 var parser := JSON.new()
 if parser.parse(text) != OK:
  return null
 return parser.data

func _decode(text: String, slot: int) -> Dictionary:
 if text.to_utf8_buffer().size() > MAX_BYTES:
  return {}
 var outer: Variant = _parse(text)
 if typeof(outer) != TYPE_DICTIONARY or outer.size() != 4 or not _integer_range(outer.get("format"), FORMAT, FORMAT) or not _integer_range(outer.get("revision"), 1, MAX_REV):
  return {}
 var payload: Variant = outer.get("payload")
 var digest: Variant = outer.get("sha256")
 if typeof(payload) != TYPE_STRING or typeof(digest) != TYPE_STRING or digest.length() != 64 or payload.sha256_text() != digest:
  return {}
 var data: Variant = _parse(payload)
 if typeof(data) != TYPE_DICTIONARY or data.size() != 7:
  return {}
 if not _integer_range(data.get("version"), FORMAT, FORMAT) or not _integer_range(data.get("slot"), slot, slot) or not _integer_range(data.get("revision"), int(outer["revision"]), int(outer["revision"])):
  return {}
 if not _integer_range(data.get("created_unix"), 0, 9007199254740991) or not _integer_range(data.get("updated_unix"), int(data["created_unix"]), 9007199254740991):
  return {}
 if typeof(data.get("summary")) != TYPE_STRING or data["summary"].to_utf8_buffer().size() > 512 or not _state_valid(data.get("state")):
  return {}
 return {"revision": int(outer["revision"]), "data": data, "digest": digest}

func _read_generation(slot: int, gen: String) -> Dictionary:
 var path := _path(slot, gen)
 if not FileAccess.file_exists(path):
  return {"present": DirAccess.dir_exists_absolute(path), "valid": false}
 var file := FileAccess.open(path, FileAccess.READ)
 if file == null:
  return {"present": true, "valid": false}
 if file.get_length() > MAX_BYTES:
  file.close()
  return {"present": true, "valid": false}
 var decoded := _decode(file.get_as_text(), slot)
 file.close()
 if decoded.is_empty():
  return {"present": true, "valid": false}
 decoded["gen"] = gen
 decoded["present"] = true
 decoded["valid"] = true
 return decoded

func inspect(slot: int) -> Dictionary:
 if not _valid_slot(slot):
  return {"ok": false, "reason": "invalid_slot"}
 var a := _read_generation(slot, "a")
 var b := _read_generation(slot, "b")
 var invalid: int = int(a["present"] and not a["valid"]) + int(b["present"] and not b["valid"])
 if not a["valid"] and not b["valid"]:
  return {"ok": false, "reason": "empty" if invalid == 0 else "corrupt", "invalid": invalid}
 if a["valid"] and b["valid"]:
  var delta: int = abs(int(a["revision"]) - int(b["revision"]))
  if (delta == 0 and a["digest"] != b["digest"]) or delta > 1:
   return {"ok": false, "reason": "revision_conflict", "invalid": invalid}
 var best: Dictionary = a if a["valid"] and (not b["valid"] or int(a["revision"]) >= int(b["revision"])) else b
 return {"ok": true, "revision": best["revision"], "data": best["data"], "active": best["gen"], "recovered": invalid > 0, "invalid": invalid}

func commit(slot: int, state: Dictionary, summary: String, expected: int, now: int, fault: String = "") -> Dictionary:
 if busy:
  return {"ok": false, "reason": "busy"}
 busy = true
 var out := _commit(slot, state, summary, expected, now, fault)
 busy = false
 return out

func _commit(slot: int, state: Dictionary, summary: String, expected: int, now: int, fault: String) -> Dictionary:
 if not _valid_slot(slot) or not _state_valid(state) or summary.to_utf8_buffer().size() > 512 or not _integer_range(expected, 0, MAX_REV - 1) or not _integer_range(now, 0, 9007199254740991):
  return {"ok": false, "reason": "invalid_input"}
 var prior := inspect(slot)
 if not prior["ok"] and prior["reason"] != "empty":
  return {"ok": false, "reason": prior["reason"]}
 var rev: int = int(prior.get("revision", 0))
 if rev != expected:
  return {"ok": false, "reason": "revision_cas"}
 var created: int = int(prior["data"]["created_unix"]) if prior["ok"] else now
 if now < created or (prior["ok"] and now < int(prior["data"]["updated_unix"])):
  return {"ok": false, "reason": "nonmonotonic_timestamp"}
 var data := {"version": FORMAT, "slot": slot, "revision": rev + 1, "created_unix": created, "updated_unix": now, "summary": summary, "state": state.duplicate(true)}
 var payload := JSON.stringify(data, "", true, true)
 var outer := JSON.stringify({"format": FORMAT, "revision": rev + 1, "payload": payload, "sha256": payload.sha256_text()}, "", true, true)
 if _decode(outer, slot).is_empty():
  return {"ok": false, "reason": "payload_limit"}
 var gen: String = "b" if prior.get("active", "") == "a" else "a"
 var path := _path(slot, gen)
 var temp := path + ".tmp"
 var dir := path.get_base_dir()
 var err := DirAccess.make_dir_recursive_absolute(dir)
 if err != OK:
  return {"ok": false, "reason": "mkdir"}
 var f := FileAccess.open(temp, FileAccess.WRITE)
 if f == null:
  return {"ok": false, "reason": "temp_open"}
 f.store_string(outer)
 f.flush()
 err = f.get_error()
 f.close()
 if err != OK:
  return {"ok": false, "reason": "temp_write"}
 if fault == "after_tmp":
  return {"ok": false, "reason": "simulated_precommit"}
 if FileAccess.file_exists(path):
  if DirAccess.remove_absolute(path) != OK:
   return {"ok": false, "reason": "inactive_remove"}
 if fault == "after_inactive_remove" or fault == "before_rename":
  return {"ok": false, "reason": "simulated_precommit"}
 if DirAccess.rename_absolute(temp, path) != OK:
  return {"ok": false, "reason": "publish_rename"}
 # Rename is the commit boundary. A process interrupted here has committed rev+1.
 var published := _read_generation(slot, gen)
 if not published["valid"] or published["revision"] != rev + 1 or published["digest"] != payload.sha256_text():
  return {"ok": false, "reason": "publication_unverified"}
 return {"ok": true, "revision": rev + 1, "active": gen, "simulated_after_commit": fault == "after_rename"}
