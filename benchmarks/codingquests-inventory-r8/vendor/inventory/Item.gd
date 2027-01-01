extends Resource
class_name Item
## An item definition. Make one .tres per item (see items/) and the same
## resource is shared by every slot that holds it, so slots compare items with ==.

@export var name: String = "Item"
@export var icon: Texture2D
@export_multiline var description: String = ""
@export var stackable: bool = true
@export var max_stack: int = 99
@export_enum("Common", "Uncommon", "Rare", "Epic", "Legendary") var rarity: int = 0
@export var value: int = 0
@export_enum("Consumable", "Equipment", "Material", "Quest") var item_type: int = 0

# Equipment properties (optional)
@export_group("Equipment Stats")
@export var attack_bonus: int = 0
@export var defense_bonus: int = 0
@export var speed_bonus: int = 0

## Called when the player uses the item. Extend Item and override this for
## item-specific behaviour (heal, equip, read a note).
func use() -> void:
	pass
	
func get_rarity_color() -> Color:
	match rarity:
		0: return Color.WHITE # Common
		1: return Color.GREEN # Uncommon
		2: return Color.BLUE # Rare
		3: return Color.PURPLE # Epic
		4: return Color.ORANGE # Legendary
		_: return Color.WHITE
