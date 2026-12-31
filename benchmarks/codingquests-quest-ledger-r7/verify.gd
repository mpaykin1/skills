extends SceneTree
const Ledger=preload("res://quest_ledger.gd")
class NeverCondition extends DialogueCondition:
 func evaluate(_context: DialogueRuntimeContext) -> bool:return false
var checks:=0
func check(v: bool) -> void:
 checks+=1
 if not v:push_error("bad check "+str(checks));quit(1);assert(v)
func _initialize() -> void:call_deferred("run")
func run() -> void:
 var qman=get_root().get_node("QuestManager")
 var bus=get_root().get_node("GameEvents")
 var q=Quest.new(&"original")
 var o=QuestObjective.new(&"key");o.required_count=3;o.tracking_tags=PackedStringArray(["item_collected:key"]);q.objectives.append(o);q.prerequisites.append(NeverCondition.new());q.auto_complete=false
 qman.register_quest(q);qman.update_quest_availability();check(qman.get_quest_state(&"original")==Quest.State.UNAVAILABLE)
 # Actual upstream permits direct start without satisfied prerequisites, identical events and premature complete.
 check(qman.start_quest(&"original"));bus.emit_item_collected(&"key",1);bus.emit_item_collected(&"key",1)
 check(qman.get_objective_progress(&"original",&"key")==2);check(qman.complete_quest(&"original"));check(qman.get_quest_state(&"original")==Quest.State.COMPLETED)
 var f=JSON.parse_string(FileAccess.get_file_as_string("res://fixtures.json"))
 var l=Ledger.new(f.scope,f.defs);check(l.valid)
 var traces:Array=[]
 for row in f.events:
  var e=row.duplicate();var expected=e.ok;e.erase("ok");e.scope=f.scope
  var before=l.snapshot();check(l.apply(e)==expected)
  if not expected:check(Ledger.same(l.snapshot(),before))
  traces.append(l.snapshot())
 check(l.snapshot().earned==["fixture-campaign:find","fixture-campaign:gate"])
 var parsed=JSON.parse_string(JSON.stringify(l.snapshot()))
 var restored=Ledger.restore(f.scope,f.defs,parsed);check(restored!=null and Ledger.same(restored.snapshot(),l.snapshot()))
 for k in ["cursor","version","earned","scope"]:
  var bad=parsed.duplicate(true);bad[k]=99;check(Ledger.restore(f.scope,f.defs,bad)==null)
 var bad=parsed.duplicate(true);bad.states.find.counts.keys=0;check(Ledger.restore(f.scope,f.defs,bad)==null)
 var malformed=[null,3,{},{"scope":3,"seq":8,"kind":"start","quest":"gate"},{"scope":f.scope,"seq":8,"kind":7},{"scope":f.scope,"seq":8,"kind":"start","quest":99},{"scope":f.scope,"seq":8,"kind":"event","type":99,"value":"key","count":1},{"scope":f.scope,"seq":8,"kind":"event","type":"item_collected","value":"key","count":"1"}]
 for bad_event in malformed:
  var before=l.snapshot();check(not l.apply(bad_event));check(Ledger.same(before,l.snapshot()))
 for invalid_save in [null,[],{},{"version":"1","scope":f.scope,"journal":[],"cursor":0},{"version":1,"scope":5,"journal":[],"cursor":0},{"version":1,"scope":f.scope,"journal":[],"cursor":"0"}]:check(Ledger.restore(f.scope,f.defs,invalid_save)==null)
 var js=JSON.parse_string(FileAccess.get_file_as_string("res://js-receipt.json"));check(Ledger.same(traces,js.traces))
 var from_js=Ledger.restore(f.scope,f.defs,js.traces[-1]);check(from_js!=null and Ledger.same(from_js.snapshot(),l.snapshot()))
 for j in 200:
  var z=Ledger.new("stress",f.defs,2);check(z.apply({"scope":"stress","seq":1,"kind":"start","quest":"find"}));check(z.apply({"scope":"stress","seq":2,"kind":"event","type":"item_collected","value":"key","count":1000000}));check(z.snapshot().states.find.counts.keys==3);check(not z.apply({"scope":"stress","seq":3,"kind":"start","quest":"gate"}));check(z.snapshot().cursor==2)
 var out=FileAccess.open("res://native-receipt.json",FileAccess.WRITE);out.store_string(JSON.stringify({"checks":checks,"traces":traces,"upstream":{"bypassPrerequisite":true,"duplicateSignalsCount":2,"prematureCompletion":true},"crossRuntimeExact":true}));out.close()
 print("Native checks ",checks," cross-runtime exact");quit()
