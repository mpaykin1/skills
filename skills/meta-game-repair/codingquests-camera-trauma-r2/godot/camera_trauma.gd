extends RefCounted
# Adapted from CodingQuests shake.gd and game_feel.gd, MIT (see vendor/LICENSE).
# Output is presentation-only, never moves player, physics, or world time.
const MAX_OFFSET := 13.0
const MAX_ROLL := 0.046
const FREQUENCY := 24.0
const KICK := 11.0
const RECOVERY := 42.0
const DECAY := 1.5
var trauma := 0.0
var time_s := 0.0
var kick := Vector2.ZERO
var noise := FastNoiseLite.new()
var reduced_motion := false
var seen := {}
var order: Array[int] = []

func _init(seed_value: int = 515) -> void:
 noise.noise_type = FastNoiseLite.TYPE_SIMPLEX_SMOOTH
 noise.seed = seed_value
 noise.frequency = 1.0

func hit(event_id: int, direction: Vector2, strength: float = 0.42) -> bool:
 if event_id < 0 or seen.has(event_id) or not direction.is_finite() or not is_finite(strength) or strength <= 0.0:
  return false
 seen[event_id] = true
 order.push_back(event_id)
 if order.size() > 128:
  seen.erase(order.pop_front())
 var s := clampf(strength, 0.0, 1.0)
 trauma = minf(1.0, trauma + s)
 # Bounded source-direction impulse, additive rather than last event overwriting.
 kick = (kick + direction.normalized() * KICK * minf(1.0, s / 0.42)).limit_length(KICK)
 return true

func step(real_delta: float) -> bool:
 if not is_finite(real_delta) or real_delta < 0:
  return false
 time_s += real_delta
 trauma = maxf(0.0, trauma - DECAY * real_delta)
 kick = kick.move_toward(Vector2.ZERO, RECOVERY * real_delta)
 return true

func sample() -> Dictionary:
 if reduced_motion or (trauma <= 0.0 and kick == Vector2.ZERO):
  return {"offset": Vector2.ZERO, "roll": 0.0}
 var amount := trauma * trauma
 var t := time_s * FREQUENCY
 var out := Vector2(noise.get_noise_2d(t, 0.0), noise.get_noise_2d(t, 100.0)) * MAX_OFFSET * amount + kick
 return {"offset": out, "roll": noise.get_noise_2d(t, 200.0) * MAX_ROLL * amount}

func apply(camera: Camera2D, base_offset: Vector2, base_rotation: float) -> void:
 var s := sample()
 camera.offset = base_offset + s.offset
 camera.rotation = base_rotation + s.roll
 camera.force_update_scroll()
