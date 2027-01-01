extends RefCounted
## Original bounded fixed-60Hz jump intent. Real contact and ownership from caller, no physics writes.
var s: Dictionary = {"nextTick":0,"lastGround":-1,"bufferTick":-1,"bufferReleased":false,"launchTick":-1,"sawAir":false,"ownsRise":false,"cutDone":false}

func snapshot() -> Dictionary:
	return s.duplicate(true)

func output(accepted: bool, kind: String, velocity_y: Variant, reason: String) -> Dictionary:
	return {"accepted":accepted,"kind":kind,"velocityY":velocity_y,"reason":reason}

func step(v: Variant) -> Dictionary:
	var invalid=output(false,"none",null,"invalid_or_stale_tick")
	if not v is Dictionary or not v.has_all(["tick","floor","press","release","blocked","external","vy"]):
		return invalid
	if not (typeof(v.tick)==TYPE_INT or typeof(v.tick)==TYPE_FLOAT) or not is_finite(float(v.tick)) or float(v.tick)!=floorf(float(v.tick)) or v.tick!=s.nextTick or v.tick<0 or v.tick>=2147483647:
		return invalid
	for k in ["floor","press","release","blocked","external"]:
		if typeof(v[k])!=TYPE_BOOL:
			return invalid
	if not (typeof(v.vy)==TYPE_INT or typeof(v.vy)==TYPE_FLOAT) or not is_finite(float(v.vy)) or absf(float(v.vy))>1e6:
		return invalid
	var t: int=int(v.tick)
	s.nextTick+=1
	if s.launchTick>=0:
		if not v.floor:
			s.sawAir=true
		elif s.sawAir or (t>s.launchTick and v.vy>=0):
			s.launchTick=-1
			s.sawAir=false
			s.ownsRise=false
			s.cutDone=false
	if v.floor and s.launchTick<0:
		s.lastGround=t
	if v.blocked or v.external or v.vy>=0:
		s.ownsRise=false
	if v.press:
		s.bufferTick=t
		s.bufferReleased=v.release
	elif v.release and s.bufferTick>=0:
		s.bufferReleased=true
	if s.bufferTick>=0 and t-s.bufferTick>6:
		s.bufferTick=-1
		s.bufferReleased=false
	if not v.blocked and not v.external and s.bufferTick>=0 and s.launchTick<0 and s.lastGround>=0 and t-s.lastGround<=6:
		var short: bool=s.bufferReleased
		s.bufferTick=-1
		s.bufferReleased=false
		s.lastGround=-1
		s.launchTick=t
		s.sawAir=false
		s.ownsRise=true
		s.cutDone=short
		return output(true,"jump",-300.0*.45 if short else -300.0,"buffered_short_jump" if short else ("ground" if v.floor else "coyote"))
	if not v.blocked and not v.external and v.release and s.ownsRise and not s.cutDone and v.vy<0:
		s.cutDone=true
		return output(true,"cut",float(v.vy)*.45,"owned_rise")
	return output(true,"none",null,"no_jump_intent")
