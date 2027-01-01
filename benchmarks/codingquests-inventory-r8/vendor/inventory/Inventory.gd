extends Node
class_name Inventory
## The inventory's data: a fixed number of slots, stacking, adding and removing
## items, and saving. It knows nothing about the UI; InventoryUI listens to
## inventory_changed and redraws.

signal inventory_changed
signal item_added(item: Item, quantity: int)
signal item_removed(item: Item, quantity: int)

@export var inventory_size: int = 20
var slots: Array[InventorySlot] = []

# Slots are created when the node enters the tree, before any _ready() runs,
# so a sibling can add items in its own _ready() whatever the node order is.
func _enter_tree() -> void:
	if not slots.is_empty():
		return
	for i in inventory_size:
		var slot = InventorySlot.new()
		slot.item_changed.connect(_on_slot_changed)
		slots.append(slot)
		
func _on_slot_changed() -> void:
	inventory_changed.emit()
	
func add_item(item: Item, quantity: int = 1) -> int:
	# Returns the amount that couldn't be added
	if not item:
		return quantity
		
	var remaining = quantity
	
	# First, try to stack with existing items
	if item.stackable:
		for slot in slots:
			if slot.item == item and slot.quantity < item.max_stack:
				remaining = slot.add_quantity(remaining)
				if remaining == 0:
					item_added.emit(item, quantity)
					return 0
					
	# Then, add to empty slots
	for slot in slots:
		if slot.is_empty():
			if item.stackable:
				var to_add = min(remaining, item.max_stack)
				slot.set_item(item, to_add)
				remaining -= to_add
			else:
				slot.set_item(item, 1)
				remaining -= 1
				
			if remaining == 0:
				item_added.emit(item, quantity - remaining)
				return 0
				
	# Return overflow
	if quantity - remaining > 0:
		item_added.emit(item, quantity - remaining)
	return remaining
	
func remove_item(item: Item, quantity: int = 1) -> int:
	# Returns the amount actually removed
	var total_removed = 0
	
	for slot in slots:
		if slot.item == item:
			var removed = slot.remove_quantity(quantity - total_removed)
			total_removed += removed
			if total_removed >= quantity:
				break
				
	if total_removed > 0:
		item_removed.emit(item, total_removed)
	return total_removed
	
func get_item_count(item: Item) -> int:
	var count = 0
	for slot in slots:
		if slot.item == item:
			count += slot.quantity
	return count
	
func has_item(item: Item, quantity: int = 1) -> bool:
	return get_item_count(item) >= quantity
	
func get_slot(index: int) -> InventorySlot:
	if index >= 0 and index < slots.size():
		return slots[index]
	return null
	
func swap_slots(index1: int, index2: int) -> void:
	if index1 < 0 or index1 >= slots.size():
		return
	if index2 < 0 or index2 >= slots.size():
		return
		
	var temp = slots[index1]
	slots[index1] = slots[index2]
	slots[index2] = temp
	inventory_changed.emit()
	
func clear() -> void:
	for slot in slots:
		slot.clear()
	inventory_changed.emit()
	
func get_all_items() -> Array:
	var items = []
	for slot in slots:
		if not slot.is_empty():
			items.append({"item": slot.item, "quantity": slot.quantity})
	return items
	
func save_data() -> Dictionary:
	var data = {}
	data["size"] = inventory_size
	data["slots"] = []
	
	for slot in slots:
		if slot.is_empty():
			data["slots"].append(null)
		else:
			data["slots"].append({
				"item_path": slot.item.resource_path,
				"quantity": slot.quantity
			})
	return data
	
func load_data(data: Dictionary) -> void:
	clear()
	if data.has("slots"):
		for i in min(data["slots"].size(), slots.size()):
			if data["slots"][i] != null:
				var item = load(data["slots"][i]["item_path"]) as Item
				if item:
					slots[i].set_item(item, data["slots"][i]["quantity"])
