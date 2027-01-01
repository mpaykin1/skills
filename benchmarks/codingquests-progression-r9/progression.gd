extends RefCounted
const LIMIT := 2147483647
var _cost: Array
var _prices: Array
var _caps: Array
var _points: int
var _state: Array
var _ready_policy := false
var _restored := false
func integer(n: Variant,lo: int=0,hi: int=LIMIT) -> bool:
	return typeof(n)==TYPE_INT and n>=lo and n<=hi
func configure(cost: Array,points: Variant,prices: Array,caps: Array) -> bool:
	if _ready_policy or cost.size()<1 or cost.size()>100 or not integer(points,1,1000) or prices.size()!=caps.size() or prices.size()<1 or prices.size()>32:return false
	for n in cost:
		if not integer(n,1):return false
	for n in prices:
		if not integer(n,1,1000):return false
	for n in caps:
		if not integer(n,0,100000):return false
	_cost=cost.duplicate();_prices=prices.duplicate();_caps=caps.duplicate();_points=points
	var counts: Array=[];counts.resize(prices.size());counts.fill(0)
	_state=[1,0,1,0,0,counts];_ready_policy=true
	return true
func snapshot() -> Array:
	return _state.duplicate(true)
func valid(s: Variant) -> bool:
	if not _ready_policy or not (s is Array) or s.size()!=6 or not integer(s[0],1,1) or not integer(s[1]) or not integer(s[2],1,_cost.size()+1) or not integer(s[3]) or not integer(s[4]) or not (s[5] is Array) or s[5].size()!=_prices.size():return false
	if (s[2]==_cost.size()+1 and s[3]!=0) or (s[2]<=_cost.size() and s[3]>=_cost[s[2]-1]):return false
	var spent: int=0
	for i in _prices.size():
		if not integer(s[5][i],0,_caps[i]):return false
		spent+=s[5][i]*_prices[i]
	return spent+s[4]==(s[2]-1)*_points
func apply(revision: Variant,kind: Variant,amount: Variant,stat: Variant=-1) -> bool:
	if not _ready_policy or not integer(revision) or revision!=_state[1] or revision==LIMIT or not integer(amount,1) or not integer(kind,0,1):return false
	var s: Array=snapshot()
	if kind==0:
		if s[2]==_cost.size()+1:return false
		var xp: int=s[3]+amount
		while s[2]<=_cost.size() and xp>=_cost[s[2]-1]:
			xp-=_cost[s[2]-1];s[2]+=1;s[4]+=_points
		s[3]=0 if s[2]==_cost.size()+1 else xp
	else:
		if not integer(stat,0,_prices.size()-1) or amount>_caps[stat]-s[5][stat] or amount*_prices[stat]>s[4]:return false
		s[4]-=amount*_prices[stat];s[5][stat]+=amount
	s[1]+=1
	if not valid(s):return false
	_state=s
	return true
func restore_initial(s: Variant) -> bool:
	if not _ready_policy or _restored or _state[1]!=0 or not valid(s):return false
	_state=s.duplicate(true)
	_restored=true
	return true
