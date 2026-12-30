extends RefCounted
## Passive Area2D hitboxes and active hurtboxes from CodingQuests; host owns collision masks/shapes.
## Stable actor ID metadata and collider ID must be assigned once by the host, monotonically.
## Area2D reports overlap, not contact manifold: source-compatible center anchor and center strike axis.
## For exact surface-point effects, use a separately proven host shape/raycast contact position.
func collect(hurtboxes:Array,epochs:Dictionary)->Array:
 var out:Array=[]
 for h in hurtboxes:
  if not is_instance_valid(h) or not h is Area2D or not h.monitoring or not h.has_meta("actor"):continue
  for a in h.get_overlapping_areas():
   if not is_instance_valid(a) or not a is Area2D or not a.is_in_group("hitbox") or not a.has_meta("actor") or not a.has_meta("collider"):continue
   var source:Variant=a.get_meta("actor")
   var target:Variant=h.get_meta("actor")
   var collider:Variant=a.get_meta("collider")
   if not source is int or not target is int or not collider is int or not epochs.has(source):continue
   out.append({"attacker":source,"target":target,"epoch":epochs[source],"collider":collider,"contact":h.global_position,"dir":h.global_position-a.global_position})
 return out
