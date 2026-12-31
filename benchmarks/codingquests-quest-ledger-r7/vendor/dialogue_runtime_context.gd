class_name DialogueRuntimeContext
extends RefCounted

## Runtime context passed to conditions and effects during dialogue/quest evaluation.
## Acts as a facade to game systems, allowing conditions/effects to remain decoupled.

var _dialogue_manager: Node
var _quest_manager: Node
var _game_events: Node
var _inventory: Node
var _flags: Dictionary
var _custom_data: Dictionary


func _init(
	quest_manager: Node = null,
	game_events: Node = null,
	inventory: Node = null,
	flags: Dictionary = {}
) -> void:
	_quest_manager = quest_manager
	_game_events = game_events
	_inventory = inventory
	_flags = flags
	_custom_data = {}


## The dialogue manager is not a constructor argument, so whoever creates the
## context sets it here when it is needed.
func set_dialogue_manager(dialogue_manager: Node) -> void:
	_dialogue_manager = dialogue_manager


func get_dialogue_manager() -> Node:
	return _dialogue_manager


func get_quest_manager() -> Node:
	return _quest_manager


func get_game_events() -> Node:
	return _game_events


func get_inventory() -> Node:
	return _inventory


func get_flags() -> Dictionary:
	return _flags


## Set custom data that conditions/effects can access
func set_custom(key: StringName, value: Variant) -> void:
	_custom_data[key] = value


## Get custom data
func get_custom(key: StringName, default: Variant = null) -> Variant:
	return _custom_data.get(key, default)


## Get the current speaker (NPC) if in dialogue
func get_current_speaker() -> Node:
	return _custom_data.get(&"current_speaker", null)


## Set the current speaker
func set_current_speaker(speaker: Node) -> void:
	_custom_data[&"current_speaker"] = speaker
