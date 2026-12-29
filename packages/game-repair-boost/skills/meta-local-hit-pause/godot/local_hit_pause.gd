extends RefCounted
## Source-derived from CodingQuests GameFeel MIT; the shared token/deadline
## pattern is adapted to independent actor leases. Never owns Engine.time_scale.
const MAX_PAUSE_US: int = 200000
var _until: Dictionary[int, int] = {}
var _last_us: int = -1

func _clock(now_us: int) -> bool:
	if now_us < 0 or now_us < _last_us:
		return false
	_last_us = now_us
	return true

func begin(ids: Array[int], duration_us: int, now_us: int) -> bool:
	if ids.is_empty() or duration_us <= 0 or duration_us > MAX_PAUSE_US or now_us < 0 or now_us < _last_us:
		return false
	for id in ids:
		if id <= 0:
			return false
	if not _clock(now_us):
		return false
	for id in ids:
		_until[id] = maxi(_until.get(id, 0), now_us + duration_us)
	return true

func advance(now_us: int) -> bool:
	if not _clock(now_us):
		return false
	for id in _until.keys():
		if int(_until[id]) <= now_us:
			_until.erase(id)
	return true

func frozen(id: int) -> bool:
	return _until.has(id)

func cancel_actor(id: int) -> void:
	_until.erase(id)

func active_count() -> int:
	return _until.size()

func clear() -> void:
	_until.clear()

## Call before each host movement/animation step; VFX and outside actors
## continue on their existing clocks. Retain velocity, clip position and
## collisions in the host; do not change world clock or globally pause.
