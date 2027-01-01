extends SceneTree
const Ledger = preload("res://inventory_ledger.gd")
func _initialize() -> void:
	call_deferred("run")
func run() -> void:
	# Actual pinned upstream behavior under malformed command and same-slot merge.
	var item := Item.new()
	item.stackable = false
	item.max_stack = 1
	var stock := Inventory.new()
	stock.inventory_size = 3
	root.add_child(stock)
	var signal_count := [0]
	stock.inventory_changed.connect(func(): signal_count[0] += 1)
	var overflow := stock.add_item(item,0)
	var stock_zero := {"overflow":overflow,"count":stock.get_item_count(item),"signals":signal_count[0]}
	assert(overflow == -3 and stock.get_item_count(item) == 3)
	var removed := stock.remove_item(item,-2)
	assert(removed == -2 and stock.get_item_count(item) == 5)
	var stock_negative := {"removed":removed,"count":stock.get_item_count(item)}
	var stack := Item.new()
	stack.stackable = true
	stack.max_stack = 5
	var src := InventorySlot.new()
	src.set_item(stack,2)
	src.merge_with(src)
	assert(src.quantity == 0 and src.item == null)
	var stock_self := {"count":src.quantity,"empty":src.is_empty()}
	stock.clear()
	assert(stock.add_item(stack,17) == 2)
	assert(stock.get_item_count(stack) == 15)
	var positive_before: Array = []
	for cell in stock.slots: positive_before.append(cell.quantity)
	assert(stock.remove_item(stack,7) == 7)
	var positive_after: Array = []
	for cell in stock.slots: positive_after.append(cell.quantity)
	var positive := {"size":3,"before":positive_before,"after":positive_after}
	var stock_valid = Ledger.new(3,{"potion":5})
	var valid_add: Dictionary = stock_valid.apply({"expected":0,"op":"add","id":"potion","qty":17,"partial":true})
	assert(valid_add.moved == 15 and valid_add.overflow == 2)
	assert(stock_valid.apply({"expected":1,"op":"remove","id":"potion","qty":7,"partial":true}).moved == 7)
	var ledger_after: Array = []
	for cell in stock_valid.snapshot().slots: ledger_after.append(0 if cell == null else cell.qty)
	assert(ledger_after == positive_after)
	var detached: Dictionary = stock_valid.snapshot()
	detached.slots[1].qty = 99
	assert(stock_valid.snapshot().slots[1].qty == 3)
	stock.queue_free()
	var fixtures: Dictionary = JSON.parse_string(FileAccess.get_file_as_string("res://fixtures.json"))
	var l = Ledger.new(int(fixtures.size),fixtures.catalog)
	var rows: Array = []
	var checks := 0
	for k in fixtures.cases:
		var before: Dictionary = l.snapshot()
		var result: Variant
		var after: Dictionary
		if k.kind == "apply":
			result = l.apply(k.t)
			after = l.snapshot()
			if not result.ok:
				assert(after == before)
			else:
				assert(after.rev == before.rev+1)
				var totals_b := tally(before,fixtures.catalog)
				var totals_a := tally(after,fixtures.catalog)
				if k.t.op == "add" or k.t.op == "remove":
					totals_b[k.t.id] += result.moved * (1 if k.t.op == "add" else -1)
					assert(result.moved+result.overflow == int(k.t.qty))
				assert(totals_b == totals_a)
		else:
			result = l.restore(k.s)
			after = l.snapshot()
			if not result: assert(after == before)
		checks += 1
		rows.append({"res":result,"state":after})
	var f := FileAccess.open("res://native-receipt.json",FileAccess.WRITE)
	f.store_string(JSON.stringify({"checks":checks,"rows":rows,"final":l.snapshot(),"upstream":{"zeroAdd":stock_zero,"negativeRemove":stock_negative,"selfMerge":stock_self,"validStackOverflow":positive}}))
	f.close()
	print("Native checks ",checks," stock ",stock_zero," ",stock_negative," ",stock_self)
	quit()
func tally(s: Dictionary, c: Dictionary) -> Dictionary:
	var v := {"potion":0,"axe":0,"herb":0}
	for x in s.slots:
		if x != null:
			assert(x.qty > 0 and x.qty <= c[x.id])
			v[x.id] += x.qty
	return v
