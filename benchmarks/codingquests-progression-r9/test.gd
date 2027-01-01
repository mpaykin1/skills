extends SceneTree
const Prog=preload("res://progression.gd")
var checks:=0
var rng:=111
var costs: Array=[]
var prices: Array=[1,2,3]
var caps: Array=[12,10,8]
func next_num() -> int:
	rng=(rng*48271)%2147483647
	return rng
func ok(v: bool):
	checks+=1
	if not v:
		push_error("test failed at check "+str(checks))
		quit(1)
		assert(v)
func make():
	var p=Prog.new()
	ok(p.configure(costs,3,prices,caps))
	return p
func _initialize():
	for i in 11:
		costs.append(int(100*pow(1.5,i)))
	var rows: Array=[]
	for round in 8:
		var p=make()
		for j in 500:
			var b: Array=p.snapshot()
			var q:=next_num()
			var kind:=0 if q%7<4 else 1
			var amount:=next_num()%120+1
			var stat:=next_num()%5-1
			var accepted: bool=p.apply(b[1]+1 if q%9==0 else b[1],kind,-amount if q%11==0 else amount,stat)
			var s: Array=p.snapshot()
			if not accepted:ok(s==b)
			else:
				ok(s[1]==b[1]+1);ok(s[2]>=b[2])
				ok(s[4]+s[5][0]+s[5][1]*2+s[5][2]*3==(s[2]-1)*3)
				ok(s[3]==0 if s[2]==12 else s[3]<costs[s[2]-1])
				ok(s[5][0]>=0 and s[5][0]<=caps[0] and s[5][1]>=0 and s[5][1]<=caps[1] and s[5][2]>=0 and s[5][2]<=caps[2])
			rows.append([round,j,accepted,s])
			var m: Array=p.snapshot();m[5][0]=999;ok(s==p.snapshot())
	var p=make()
	ok(p.apply(0,0,250));ok(p.snapshot()==[1,1,3,0,6,[0,0,0]])
	ok(p.apply(1,1,2,0));ok(p.snapshot()==[1,2,3,0,4,[2,0,0]])
	for a in [[1,1,2,0],[2,1,-2,0],[2,1,5,0],[2,0,-1,-1],[2,0,NAN,-1],[2,1,1,4]]:
		var b: Array=p.snapshot();ok(not p.apply(a[0],a[1],a[2],a[3]));ok(b==p.snapshot())
	var snap: Array=p.snapshot();var rest=make()
	ok(rest.restore_initial(snap));ok(rest.snapshot()==snap);ok(not rest.restore_initial(snap));ok(not p.restore_initial(snap))
	ok(p.apply(2,0,2147483647));ok(p.snapshot()==[1,3,12,0,31,[2,0,0]]);ok(not p.apply(3,0,1))
	for bad in [[2,1,3,0,4,[2,0,0]],[1,1,999,0,0,[0,0,0]],[1,1,3,-7,4,[2,0,0]],[1,1,3,0,5,[2,0,0]],[1,1,3,225,4,[2,0,0]],[1,1,3,0,4,[2,0,999]],null,["x"]]:
		var t=make();ok(not t.restore_initial(bad));ok(t.snapshot()==[1,0,1,0,0,[0,0,0]])
	var f=FileAccess.open("res://native-decisions.json",FileAccess.WRITE)
	f.store_string(JSON.stringify(rows));f.close()
	print("NATIVE ",JSON.stringify({"checks":checks,"rows":rows.size(),"cost":costs}))
	quit()
