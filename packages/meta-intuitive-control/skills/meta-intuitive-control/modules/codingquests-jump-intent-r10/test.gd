extends SceneTree

const Intent = preload("res://jump_intent.gd")
const DT=1.0/60.0
var checks:=0
var world: Node2D
var p: CharacterBody2D
var j: RefCounted
var tick:=0
var actual: Array=[]
func _initialize():
	call_deferred("run")
func require(v:bool,msg:String):
	checks+=1
	if not v:
		push_error(msg)
		quit(1)
		assert(v,msg)
func equal(a:Variant,b:Variant)->bool:
	if a is Dictionary and b is Dictionary:
		if a.size()!=b.size():return false
		for key in a:
			if not b.has(key) or not equal(a[key],b[key]):return false
		return true
	if a is Array and b is Array:
		if a.size()!=b.size():return false
		for i in range(a.size()):
			if not equal(a[i],b[i]):return false
		return true
	if (typeof(a)==TYPE_FLOAT or typeof(a)==TYPE_INT) and (typeof(b)==TYPE_FLOAT or typeof(b)==TYPE_INT):
		return absf(float(a)-float(b))<=1e-10
	return a==b
func verify_cross():
	var data=JSON.parse_string(FileAccess.get_file_as_string("res://js-vectors.json"))
	var total=0
	var s=Intent.new()
	for sc in data.scenarios:
		s=Intent.new()
		for row in sc.rows:
			var a=s.step(row.v)
			require(equal(a,row.d),"decision mismatch "+str(sc.name)+" "+str(row.v))
			require(equal(s.snapshot(),row.state),"state mismatch "+str(sc.name))
			total+=1
	s=Intent.new()
	for row in data.rows:
		var a=s.step(row.v)
		require(equal(a,row.d),"random decision mismatch "+str(row.v.tick))
		require(equal(s.snapshot(),row.state),"random state mismatch "+str(row.v.tick))
		if int(row.v.tick)%23==0:
			var before=s.snapshot()
			require(not s.step(row.v).accepted,"stale tick accepted")
			require(equal(before,s.snapshot()),"stale mutated")
		total+=1
	var bad=Intent.new()
	var snapshot=bad.snapshot()
	for v in [null,{},{"tick":1,"floor":true,"press":true,"release":false,"blocked":false,"external":false,"vy":0},{"tick":0,"floor":true,"press":1,"release":false,"blocked":false,"external":false,"vy":0},{"tick":0,"floor":true,"press":true,"release":false,"blocked":false,"external":false,"vy":NAN},{"tick":0,"floor":true,"press":true,"release":false,"blocked":false,"external":false,"vy":INF}]:
		require(not bad.step(v).accepted,"bad accepted")
		require(equal(snapshot,bad.snapshot()),"bad mutated")
	return total
func setup(x:float=0,y:float=-35):
	if world:
		world.queue_free()
		await process_frame
	world=Node2D.new()
	root.add_child(world)
	var floor_body=StaticBody2D.new()
	var fs=CollisionShape2D.new()
	var rect=RectangleShape2D.new()
	rect.size=Vector2(120,20)
	fs.shape=rect
	floor_body.position=Vector2(0,10)
	floor_body.add_child(fs)
	world.add_child(floor_body)
	p=CharacterBody2D.new()
	var col=CollisionShape2D.new()
	var sh=RectangleShape2D.new()
	sh.size=Vector2(12,20)
	col.shape=sh
	p.add_child(col)
	p.position=Vector2(x,y)
	world.add_child(p)
	j=Intent.new()
	tick=0
	await physics_frame
	await physics_frame
func step(press:bool=false,release:bool=false,blocked:bool=false,external:bool=false,speed:float=0.0)->Dictionary:
	await physics_frame
	var floor=p.is_on_floor()
	p.velocity.x=speed
	if blocked:
		p.velocity.y=0
	elif not floor:
		p.velocity.y+=980*DT
	var d=j.step({"tick":tick,"floor":floor,"press":press,"release":release,"blocked":blocked,"external":external,"vy":p.velocity.y})
	require(d.accepted,"actual invalid tick")
	tick+=1
	var before=p.velocity.y
	if d.kind!="none":
		p.velocity.y=float(d.velocityY)
	p.move_and_slide()
	return {"decision":d,"wasFloor":floor,"floor":p.is_on_floor(),"beforeVy":before,"vy":p.velocity.y,"p":[p.position.x,p.position.y]}
func land():
	for i in range(80):
		await step()
		if p.is_on_floor():
			return
	require(false,"no floor")
func walk_off():
	for i in range(150):
		await step(false,false,false,false,130.0)
		if not p.is_on_floor():
			return
	require(false,"did not leave real floor")
func run():
	var cross_count=verify_cross()
	await setup()
	await land()
	await walk_off()
	await step(false,false,false,false,130)
	var d=await step(true,false,false,false,130)
	require(d.decision.kind=="jump" and p.velocity.y<-290,"actual coyote didn't jump")
	actual.append({"case":"actual_coyote","frame":d})
	await setup()
	await land()
	await walk_off()
	for i in range(10):
		await step(false,false,true,false,340)
	d=await step(true,false,false,false,130)
	require(d.decision.kind=="none" and p.velocity.y>=0,"stale grace survived dash")
	actual.append({"case":"actual_dash_grace_expired","airTicks":11,"frame":d})
	await setup(0,-32)
	var requested=false
	var released=false
	for i in range(80):
		if not requested and p.position.y>-19 and not p.is_on_floor():
			d=await step(true)
			requested=true
		elif requested and not released:
			d=await step(false,true)
			released=true
		else:
			d=await step()
		if d.decision.kind=="jump":break
	require(requested and released and d.decision.kind=="jump" and d.decision.velocityY==-135 and d.wasFloor,"real landing buffered release failed")
	actual.append({"case":"actual_buffered_short_landing","frame":d})
	await setup(0,-100)
	p.velocity.y=-250
	d=await step(false,true,false,true)
	require(d.decision.kind=="none" and d.vy==d.beforeVy and d.vy<-200,"external impulse cut")
	actual.append({"case":"actual_external_velocity_preserved","frame":d})
	var peaks=[]
	for short in [false,true]:
		await setup()
		await land()
		var floor_y=p.position.y
		d=await step(true)
		require(d.decision.kind=="jump","ground actual")
		var peak=p.position.y
		var cut=false
		for i in range(80):
			d=await step(false,short and i==2)
			if d.decision.kind=="cut":cut=true
			peak=min(peak,p.position.y)
			if p.is_on_floor():break
		require(cut==short,"actual cut ownership")
		peaks.append(floor_y-peak)
	require(peaks[0]>peaks[1]+5 and peaks[1]>0,"actual short hop not lower")
	actual.append({"case":"actual_variable_jump_height","fullHeight":peaks[0],"shortHeight":peaks[1]})
	var receipt={"checks":checks,"crossDecisionStatePairs":cross_count,"actualPhysics":actual,"scope":"real native CharacterBody2D contacts, collision and step integration; fixed60Hz jump intent only; no production full controller/game/device claim"}
	var out=FileAccess.open("res://native-receipt.json",FileAccess.WRITE)
	out.store_string(JSON.stringify(receipt))
	print("NATIVE PASS ",JSON.stringify(receipt))
	quit()
