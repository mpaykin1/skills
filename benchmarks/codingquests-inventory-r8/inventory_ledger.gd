extends RefCounted
# Source-inspired fixed slot transaction, no signals inside mutation.
var size: int
var catalog: Dictionary
var rev: int = 0
var slots: Array
func _init(n: int, c: Dictionary) -> void:
	assert(n >= 1 and n <= 128 and c.size() <= 1024)
	var re := RegEx.new()
	re.compile("^[a-z0-9_-]{1,48}$")
	for k in c:
		assert(k is String and re.search(k) != null and whole(c[k],1,100000))
	size = n
	catalog = c.duplicate(true)
	slots = []
	slots.resize(size)
func whole(x: Variant, lo: int, hi: int) -> bool:
	return (x is int or x is float) and is_finite(float(x)) and x == floor(x) and x >= lo and x <= hi
func valid_item(id: Variant) -> bool:
	return id is String and catalog.has(id)
func snapshot() -> Dictionary:
	return {"version":1,"rev":rev,"slots":slots.duplicate(true)}
func restore(s: Variant) -> bool:
	if not s is Dictionary or not whole(s.get("version"),1,1) or not whole(s.get("rev"),0,1000000000) or not s.get("slots") is Array or s.slots.size() != size:
		return false
	var next: Array = []
	for x in s.slots:
		if x == null:
			next.append(null)
		elif not x is Dictionary or not valid_item(x.get("id")) or not whole(x.get("qty"),1,int(catalog[x.id])):
			return false
		else:
			next.append({"id":x.id,"qty":int(x.qty)})
	slots = next
	rev = int(s.rev)
	return true
func fail(code: String) -> Dictionary:
	return {"ok":false,"code":code,"rev":rev,"moved":0,"overflow":0}
func apply(t: Variant) -> Dictionary:
	if not t is Dictionary or not whole(t.get("expected"),rev,rev) or rev >= 1000000000:
		return fail("stale")
	var s: Array = slots.duplicate(true)
	var moved := 0
	var overflow := 0
	if t.get("op") == "add" or t.get("op") == "remove":
		if not valid_item(t.get("id")) or not whole(t.get("qty"),1,100000) or not t.get("partial") is bool:
			return fail("invalid")
		var left := int(t.qty)
		if t.op == "add":
			for x in s:
				if left == 0: break
				if x != null and x.id == t.id:
					var n: int = min(left,int(catalog[t.id])-int(x.qty))
					x.qty += n
					left -= n
			for i in range(size):
				if left == 0: break
				if s[i] == null:
					var n: int = min(left,int(catalog[t.id]))
					s[i] = {"id":t.id,"qty":n}
					left -= n
		else:
			for i in range(size):
				if left == 0: break
				var x: Variant = s[i]
				if x != null and x.id == t.id:
					var n: int = min(left,int(x.qty))
					x.qty -= n
					left -= n
					if x.qty == 0: s[i] = null
		if left > 0 and not t.partial: return fail("capacity")
		moved = int(t.qty)-left
		overflow = left
	elif t.get("op") == "move":
		if not whole(t.get("from"),0,size-1) or not whole(t.get("to"),0,size-1) or t.from == t.to or s[int(t.from)] == null:
			return fail("invalid")
		var f: int = int(t.from)
		var to: int = int(t.to)
		var a: Dictionary = s[f]
		var b: Variant = s[to]
		if b == null:
			s[to] = a
			s[f] = null
			moved = a.qty
		elif a.id == b.id:
			moved = min(int(a.qty),int(catalog[a.id])-int(b.qty))
			b.qty += moved
			a.qty -= moved
			if a.qty == 0: s[f] = null
		else:
			s[to] = a
			s[f] = b
			moved = a.qty
	else:
		return fail("invalid")
	if moved == 0: return fail("no_change")
	slots = s
	rev += 1
	return {"ok":true,"code":"ok","rev":rev,"moved":moved,"overflow":overflow}
