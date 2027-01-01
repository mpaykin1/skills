extends Resource
class_name InventorySlot
## One slot: an item and how many of it. Emits item_changed whenever either
## changes, which is what the slot's UI listens to.

signal item_changed

@export var item: Item = null
@export var quantity: int = 0

func set_item(new_item: Item, new_quantity: int = 1) -> void:
	item = new_item
	quantity = new_quantity
	item_changed.emit()
	
func add_quantity(amount: int) -> int:
	# Returns overflow amount if exceeds max stack
	if not item or not item.stackable:
		return amount
		
	var space_left = item.max_stack - quantity
	if amount <= space_left:
		quantity += amount
		item_changed.emit()
		return 0
	else:
		quantity = item.max_stack
		item_changed.emit()
		return amount - space_left
		
func remove_quantity(amount: int) -> int:
	# Returns actual amount removed
	var removed = min(quantity, amount)
	quantity -= removed
	if quantity <= 0:
		clear()
	else:
		item_changed.emit()
	return removed
	
func clear() -> void:
	item = null
	quantity = 0
	item_changed.emit()
	
func is_empty() -> bool:
	return item == null or quantity <= 0
	
func can_merge_with(other_slot: InventorySlot) -> bool:
	if is_empty() or other_slot.is_empty():
		return true
	if item != other_slot.item:
		return false
	if not item.stackable:
		return false
	return quantity < item.max_stack
	
func merge_with(other_slot: InventorySlot) -> void:
	if is_empty():
		set_item(other_slot.item, other_slot.quantity)
		other_slot.clear()
	elif other_slot.item == item and item.stackable:
		var overflow = add_quantity(other_slot.quantity)
		other_slot.quantity = overflow
		if overflow == 0:
			other_slot.clear()
		else:
			other_slot.item_changed.emit()
