# Global signal bus (autoload) for decoupled cross-system
# communication. Systems emit events here; QuestManager and other listeners
# react without direct references. Covers combat, inventory, world, NPC,
# quest, dialogue, and custom extensibility events.
extends Node

## Global event bus for game-wide communication.
## Allows decoupled systems to react to game events.

# Combat events
signal enemy_killed(enemy_id: StringName, enemy_type: StringName, location: Vector3)
signal enemy_damaged(enemy_id: StringName, damage: float, source: StringName)
signal player_damaged(damage: float, source: StringName)
signal player_died

# Inventory events
signal item_collected(item_id: StringName, count: int)
signal item_used(item_id: StringName)
signal item_dropped(item_id: StringName, count: int)

# World events
signal area_entered(area_id: StringName)
signal area_exited(area_id: StringName)
signal object_interacted(object_id: StringName, interaction_type: StringName)

# NPC events
signal npc_talked_to(npc_id: StringName)
signal npc_gift_given(npc_id: StringName, item_id: StringName)

# Quest events (emitted by QuestManager, listened to by other systems)
signal quest_available(quest_id: StringName)
signal quest_started(quest_id: StringName)
signal quest_completed(quest_id: StringName)
signal quest_failed(quest_id: StringName)
signal quest_objective_updated(quest_id: StringName, objective_id: StringName, current: int, required: int)
signal quest_objective_completed(quest_id: StringName, objective_id: StringName)

# Dialogue events (emitted by DialogueManager)
signal dialogue_started(dialogue_id: StringName, npc_id: StringName)
signal dialogue_ended(dialogue_id: StringName)

# Custom events (for extensibility)
signal custom_event(event_name: StringName, data: Dictionary)


## Helper to emit enemy killed with quest objective tracking.
func emit_enemy_killed(enemy_id: StringName, enemy_type: StringName, location: Vector3 = Vector3.ZERO) -> void:
	enemy_killed.emit(enemy_id, enemy_type, location)


## Helper to emit item collected with quest objective tracking.
func emit_item_collected(item_id: StringName, count: int = 1) -> void:
	item_collected.emit(item_id, count)


## Helper to emit area entered.
func emit_area_entered(area_id: StringName) -> void:
	area_entered.emit(area_id)


## Helper to emit NPC talked to.
func emit_npc_talked_to(npc_id: StringName) -> void:
	npc_talked_to.emit(npc_id)
