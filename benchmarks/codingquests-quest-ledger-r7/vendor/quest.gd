@tool
class_name Quest
extends Resource

## Represents a complete quest with objectives, prerequisites, and rewards.

enum State {
	UNAVAILABLE,  ## Prerequisites not met
	AVAILABLE,    ## Can be started
	ACTIVE,       ## Currently in progress
	COMPLETED,    ## Successfully finished
	FAILED        ## Failed (if applicable)
}

## Unique identifier for this quest
@export var id: StringName = &""

## Display title
@export var title: String = ""

## Full description shown in quest log
@export_multiline var description: String = ""

## Short description for notifications
@export var short_description: String = ""

## Quest objectives
@export var objectives: Array[QuestObjective] = []

## Conditions that must be met for the quest to become AVAILABLE
@export var prerequisites: Array[DialogueCondition] = []

## Effects executed when the quest is started
@export var on_start_effects: Array[DialogueEffect] = []

## Effects executed when the quest is completed (rewards)
@export var rewards: Array[DialogueEffect] = []

## Effects executed when the quest fails
@export var on_fail_effects: Array[DialogueEffect] = []

## Whether this quest can fail
@export var can_fail: bool = false

## Whether to auto-complete when all required objectives are done
@export var auto_complete: bool = true

## Quest category for organization
@export var category: StringName = &"main"

## Sort priority within category
@export var priority: int = 0


func _init(p_id: StringName = &"") -> void:
	id = p_id


## Checks if prerequisites are met.
func check_prerequisites(context: DialogueRuntimeContext) -> bool:
	for condition in prerequisites:
		if condition and not condition.evaluate(context):
			return false
	return true


## Gets IDs of all required (non-optional) objectives.
func get_required_objective_ids() -> Array[StringName]:
	var ids: Array[StringName] = []
	for obj in objectives:
		if obj and not obj.is_optional:
			ids.append(obj.id)
	return ids


## Executes start effects.
func execute_start_effects(context: DialogueRuntimeContext) -> void:
	for effect in on_start_effects:
		if effect:
			effect.execute(context)


## Executes reward effects.
func execute_rewards(context: DialogueRuntimeContext) -> void:
	for effect in rewards:
		if effect:
			effect.execute(context)


## Executes fail effects.
func execute_fail_effects(context: DialogueRuntimeContext) -> void:
	for effect in on_fail_effects:
		if effect:
			effect.execute(context)
