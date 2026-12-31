@tool
class_name QuestObjective
extends Resource

## Represents a single objective within a quest.

## Unique identifier for this objective within the quest
@export var id: StringName = &""

## Display description of the objective
@export var description: String = ""

## How many times the objective must be completed
@export var required_count: int = 1

## Whether this objective is optional for quest completion
@export var is_optional: bool = false

## Tags for event matching (e.g., "enemy_killed:goblin", "item_collected:key")
@export var tracking_tags: PackedStringArray = []


func _init(p_id: StringName = &"") -> void:
	id = p_id
