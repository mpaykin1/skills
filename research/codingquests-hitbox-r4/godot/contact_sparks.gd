extends Node2D
## CodingQuests impact.gd MIT source parameters, original bounded fixed-tick
## state and world-space contact adapter. No time_scale changes or gameplay force.
const COUNT := 14
const MAX_PARTICLES := 224
const HZ := 120
const LIFE_TICKS := 60
const SPREAD := .62
const MIN_SPEED := 90.0
const MAX_SPEED := 280.0
const GRAVITY := 260.0
var enabled := true
var reduced_motion := false
var _last_id := -1
var _tick := 0
var _particles: Array[Dictionary] = []

func _fraction(id: int, i: int, lane: int) -> float:
 # Small deterministic integer hash, exactly representable in JS too.
 var v: int = (id % 65521 + (i+1)*193 + lane*991) % 65521
 v = (v*25173+13849)%65521
 v = (v*25173+13849)%65521
 return float(v)/65521.0

func emit_contact(id: int, contact_world: Vector2, strike_dir: Vector2) -> bool:
 if not enabled or reduced_motion or id < 0 or id > 9007199254740991 or id <= _last_id or not contact_world.is_finite() or maxf(absf(contact_world.x),absf(contact_world.y))>1e7 or not strike_dir.is_finite() or not is_finite(strike_dir.length()) or strike_dir.length()>1e15 or strike_dir.length_squared() < 1e-8:
  return false
 if _particles.size()+COUNT > MAX_PARTICLES:
  return false
 _last_id=id
 var axis:=strike_dir.normalized()
 for i in range(COUNT):
  var a:=lerpf(-SPREAD,SPREAD,_fraction(id,i,1))
  var speed:=lerpf(MIN_SPEED,MAX_SPEED,_fraction(id,i,2))
  var v:=axis.rotated(a)*speed
  _particles.append({"p":contact_world,"v":v,"d":lerpf(120.0,260.0,_fraction(id,i,3)),"size":lerpf(1.5,3.5,_fraction(id,i,4)),"born":_tick,"id":id})
 queue_redraw()
 return true

func advance(tick: int) -> bool:
 if tick < _tick or tick > 9007199254740991: return false
 if not enabled or reduced_motion:
  _particles.clear()
 elif tick - _tick >= LIFE_TICKS:
  _particles.clear()
 else:
  for t in range(_tick+1,tick+1):
   var keep: Array[Dictionary]=[]
   for p in _particles:
    if t-int(p.born)>=LIFE_TICKS: continue
    var v: Vector2=p.v
    v+=Vector2(0,GRAVITY)/HZ
    v=v.move_toward(Vector2.ZERO,float(p.d)/HZ)
    p.v=v
    p.p+=v/HZ
    keep.append(p)
   _particles=keep
 _tick=tick
 queue_redraw()
 return true

func set_effect_enabled(value: bool) -> void:
 enabled=value
 if not enabled: _particles.clear()
 queue_redraw()

func reset(tick: int=0) -> void:
 _tick=maxi(0,tick)
 _last_id=-1
 _particles.clear()
 queue_redraw()

func snapshot() -> Array[Dictionary]:
 return _particles.duplicate(true)

func _draw() -> void:
 if not enabled or reduced_motion: return
 for p in _particles:
  var t:=clampf(float(_tick-int(p.born))/LIFE_TICKS,0.,1.)
  var c:=Color(1,.96,.75,1).lerp(Color(.78,.32,.15,0),t)
  var head:=to_local(p.p)
  var tail:=to_local(p.p-p.v*.026)
  draw_line(tail,head,c,float(p.size),true)
