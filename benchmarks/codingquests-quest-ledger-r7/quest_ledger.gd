extends RefCounted
# CQ R7 deterministic authority-sequenced objective ledger; no reward dispatch.
const TYPES = ["item_collected","enemy_killed","area_entered","npc_talked_to"]
var scope: String
var limit: int
var defs: Array
var history: Array = []
var states: Dictionary = {}
var valid := false
func _id(x: Variant) -> bool:
 if not x is String or x.length()<1 or x.length()>64 or x in ["__proto__","constructor","prototype"]: return false
 for c in x:
  if not c in "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789_.-": return false
 return true
func _integer(x: Variant, lo: int, hi: int) -> bool:
 return (x is int or (x is float and is_finite(x) and x==floor(x))) and x>=lo and x<=hi
func _init(s: Variant, d: Variant, cap: int=4096) -> void:
 if not _id(s) or not d is Array or d.size()<1 or d.size()>64 or not _integer(cap,1,4096): return
 scope=s;limit=cap;defs=d.duplicate(true)
 for q in defs:
  if not q is Dictionary or not _id(q.get("id")) or states.has(q.id) or not q.get("requires") is Array or not q.get("objectives") is Array or q.objectives.size()<1 or q.objectives.size()>32 or not q.get("auto") is bool: return
  var seen: Dictionary={}
  for r in q.requires:
   if not _id(r) or seen.has(r): return
   seen[r]=true
  var counts: Dictionary={}
  var required:=false
  for o in q.objectives:
   if not o is Dictionary or not _id(o.get("id")) or not _id(o.get("value")) or not o.get("type") is String or not o.get("type") in TYPES or not _integer(o.get("need"),1,1000000) or not o.get("optional") is bool or counts.has(o.id): return
   counts[o.id]=0
   if not o.optional: required=true
  if not required:return
  states[q.id]={"state":"unavailable","counts":counts}
 var todo:=defs.duplicate()
 var removed: Dictionary={}
 while not todo.is_empty():
  var before:=todo.size()
  for q in todo.duplicate():
   var allowed:=true
   for r in q.requires:
    if not removed.has(r):allowed=false
   if allowed:removed[q.id]=true;todo.erase(q)
  if todo.size()==before:return
 valid=true;_refresh()
func _refresh() -> void:
 for q in defs:
  if states[q.id].state!="unavailable":continue
  var ok:=true
  for r in q.requires:
   if states[r].state!="completed":ok=false
  if ok:states[q.id].state="available"
func _ready_q(q: Dictionary) -> bool:
 for o in q.objectives:
  if not o.optional and states[q.id].counts[o.id]<o.need:return false
 return true
func _finish(q: Dictionary) -> void:
 states[q.id].state="completed";_refresh()
func apply(e: Variant) -> bool:
 if not valid or not e is Dictionary or not e.get("scope") is String or e.get("scope")!=scope or not _integer(e.get("seq"),1,limit) or int(e.seq)!=history.size()+1:return false
 var kind: Variant=e.get("kind")
 if not kind is String:return false
 if kind=="start" or kind=="complete":
  if not _id(e.get("quest")):return false
  var q: Dictionary={}
  for d in defs:
   if d.id==e.get("quest"):q=d;break
  if q.is_empty():return false
  if kind=="start" and states[q.id].state=="available":states[q.id].state="active"
  elif kind=="complete" and states[q.id].state=="active" and _ready_q(q):_finish(q)
  else:return false
  history.append({"scope":scope,"seq":int(e.seq),"kind":kind,"quest":q.id});return true
 if kind!="event" or not e.get("type") is String or not e.get("type") in TYPES or not _id(e.get("value")) or not _integer(e.get("count"),1,1000000):return false
 var active: Array=[]
 for q in defs:
  if states[q.id].state!="active":continue
  active.append(q)
  for o in q.objectives:
   if o.type==e.type and o.value==e.value:states[q.id].counts[o.id]=mini(int(o.need),states[q.id].counts[o.id]+int(e.count))
 for q in active:
  if q.auto and _ready_q(q):_finish(q)
 history.append({"scope":scope,"seq":int(e.seq),"kind":kind,"type":e.type,"value":e.value,"count":int(e.count)});return true
func snapshot() -> Dictionary:
 var earned: Array=[]
 for q in defs:
  if states[q.id].state=="completed":earned.append(scope+":"+q.id)
 return {"version":1,"scope":scope,"cursor":history.size(),"states":states.duplicate(true),"earned":earned,"journal":history.duplicate(true)}
static func restore(s: Variant,d: Variant,save: Variant,cap: int=4096) -> RefCounted:
 var l=load("res://quest_ledger.gd").new(s,d,cap)
 if not l.valid or not save is Dictionary or not l._integer(save.get("version"),1,1) or not save.get("scope") is String or save.get("scope")!=s or not save.get("journal") is Array or not l._integer(save.get("cursor"),0,cap) or int(save.get("cursor"))!=save.journal.size():return null
 for e in save.journal:
  if not l.apply(e):return null
 # Variant JSON round trip preserves numeric semantics; compare normalized serialized dictionary via recursive equality.
 if not same(l.snapshot(),save):return null
 return l
static func same(a: Variant,b: Variant) -> bool:
 if a is Dictionary and b is Dictionary:
  if a.size()!=b.size():return false
  for k in a:
   if not b.has(k) or not same(a[k],b[k]):return false
  return true
 if a is Array and b is Array:
  if a.size()!=b.size():return false
  for i in a.size():
   if not same(a[i],b[i]):return false
  return true
 if (a is int or a is float) and (b is int or b is float):return a==b
 if typeof(a)!=typeof(b):return false
 return a==b
