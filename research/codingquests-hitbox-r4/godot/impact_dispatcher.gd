extends RefCounted
## Only committed events feed existing local pause + sparks; duplicate event ID never replays feedback.
var last:int=0
func dispatch(events:Array,lease:RefCounted,sparks:Node,on_impact:Callable=Callable())->bool:
 for e in events:
  if not e is Dictionary or not e.get("event") is int or e.event<=last:continue
  last=e.event
  if e.pause>0:
   var ids:Array[int]=[e.attacker,e.target]
   lease.begin(ids,e.pause,roundi(e.tick*1000000.0/120.0))
  sparks.emit_contact(e.event,e.contact,e.dir)
  if on_impact.is_valid():on_impact.call(e)
 return true
