# Autoload that manages quest lifecycle and objective tracking.
# Quest states: UNAVAILABLE -> AVAILABLE -> ACTIVE -> COMPLETED/FAILED.
# Objectives auto-advance by listening to GameEvents (enemy_killed, item_collected, etc.)
# via tag matching (e.g. "enemy_killed:goblin"). Supports auto-complete and
# prerequisite-based availability checks.
extends Node

## Manages quest states, objective tracking, and quest progression.

# Signals
signal quest_state_changed(quest_id: StringName, old_state: Quest.State, new_state: Quest.State)
signal quest_started(quest_id: StringName)
signal quest_completed(quest_id: StringName)
signal quest_failed(quest_id: StringName)
signal objective_progress_updated(quest_id: StringName, objective_id: StringName, current: int, required: int)
signal objective_completed(quest_id: StringName, objective_id: StringName)

# Quest database (id -> Quest resource)
var _quest_database: Dictionary = {}

# Runtime quest states (quest_id -> Quest.State)
var _quest_states: Dictionary = {}

# Objective progress (quest_id -> { objective_id -> current_count })
var _objective_progress: Dictionary = {}

# References
var _game_events: Node
var _dialogue_manager: Node


func _ready() -> void:
	_game_events = get_node_or_null("/root/GameEvents")
	_dialogue_manager = get_node_or_null("/root/DialogueManager")

	# Connect to game events for automatic objective tracking
	if _game_events:
		_game_events.enemy_killed.connect(_on_enemy_killed)
		_game_events.item_collected.connect(_on_item_collected)
		_game_events.area_entered.connect(_on_area_entered)
		_game_events.npc_talked_to.connect(_on_npc_talked_to)
		_game_events.custom_event.connect(_on_custom_event)


## Registers a quest resource.
func register_quest(quest: Quest) -> void:
	if quest and not quest.id.is_empty():
		_quest_database[quest.id] = quest
		if not _quest_states.has(quest.id):
			_quest_states[quest.id] = Quest.State.UNAVAILABLE
			_objective_progress[quest.id] = {}


## Gets a registered quest by ID.
func get_quest(quest_id: StringName) -> Quest:
	return _quest_database.get(quest_id, null)


## Gets the current state of a quest.
func get_quest_state(quest_id: StringName) -> Quest.State:
	return _quest_states.get(quest_id, Quest.State.UNAVAILABLE)


## Sets the state of a quest (internal use primarily).
func set_quest_state(quest_id: StringName, state: Quest.State) -> void:
	var old_state: Quest.State = _quest_states.get(quest_id, Quest.State.UNAVAILABLE)
	if old_state == state:
		return

	_quest_states[quest_id] = state
	quest_state_changed.emit(quest_id, old_state, state)

	# Emit specific signals
	match state:
		Quest.State.ACTIVE:
			quest_started.emit(quest_id)
			if _game_events:
				_game_events.quest_started.emit(quest_id)
		Quest.State.COMPLETED:
			quest_completed.emit(quest_id)
			if _game_events:
				_game_events.quest_completed.emit(quest_id)
		Quest.State.FAILED:
			quest_failed.emit(quest_id)
			if _game_events:
				_game_events.quest_failed.emit(quest_id)


## Checks and updates quest availability based on prerequisites.
func update_quest_availability() -> void:
	var context := _create_context()

	for quest_id in _quest_database:
		var quest: Quest = _quest_database[quest_id]
		var current_state: Quest.State = _quest_states.get(quest_id, Quest.State.UNAVAILABLE)

		# Only update UNAVAILABLE quests
		if current_state == Quest.State.UNAVAILABLE:
			if quest.check_prerequisites(context):
				set_quest_state(quest_id, Quest.State.AVAILABLE)
				if _game_events:
					_game_events.quest_available.emit(quest_id)


## Starts a quest.
func start_quest(quest_id: StringName) -> bool:
	var quest := get_quest(quest_id)
	if not quest:
		push_error("QuestManager: Quest '%s' not found" % quest_id)
		return false

	var current_state := get_quest_state(quest_id)
	if current_state != Quest.State.AVAILABLE and current_state != Quest.State.UNAVAILABLE:
		push_warning("QuestManager: Quest '%s' cannot be started from state %s" % [quest_id, Quest.State.keys()[current_state]])
		return false

	# Initialize objective progress
	_objective_progress[quest_id] = {}
	for objective in quest.objectives:
		_objective_progress[quest_id][objective.id] = 0

	set_quest_state(quest_id, Quest.State.ACTIVE)

	# Execute start effects
	var context := _create_context()
	quest.execute_start_effects(context)

	return true


## Advances an objective's progress.
func advance_objective(quest_id: StringName, objective_id: StringName, amount: int = 1) -> void:
	var quest := get_quest(quest_id)
	if not quest:
		return

	if get_quest_state(quest_id) != Quest.State.ACTIVE:
		return

	if not _objective_progress.has(quest_id):
		return

	var progress: Dictionary = _objective_progress[quest_id]
	if not progress.has(objective_id):
		return

	# Find the objective
	var objective: QuestObjective = null
	for obj in quest.objectives:
		if obj.id == objective_id:
			objective = obj
			break

	if not objective:
		return

	var old_count: int = progress[objective_id]
	var new_count: int = mini(old_count + amount, objective.required_count)

	if new_count != old_count:
		progress[objective_id] = new_count
		objective_progress_updated.emit(quest_id, objective_id, new_count, objective.required_count)

		if _game_events:
			_game_events.quest_objective_updated.emit(quest_id, objective_id, new_count, objective.required_count)

		# Check if objective completed
		if new_count >= objective.required_count:
			objective_completed.emit(quest_id, objective_id)
			if _game_events:
				_game_events.quest_objective_completed.emit(quest_id, objective_id)

			# Check if quest should auto-complete
			if quest.auto_complete and _check_quest_completable(quest_id):
				complete_quest(quest_id)


## Gets the current progress of an objective.
func get_objective_progress(quest_id: StringName, objective_id: StringName) -> int:
	if _objective_progress.has(quest_id):
		return _objective_progress[quest_id].get(objective_id, 0)
	return 0


## Checks if a quest can be completed (all required objectives done).
func _check_quest_completable(quest_id: StringName) -> bool:
	var quest := get_quest(quest_id)
	if not quest:
		return false

	var progress: Dictionary = _objective_progress.get(quest_id, {})

	for objective in quest.objectives:
		if objective.is_optional:
			continue

		var current: int = progress.get(objective.id, 0)
		if current < objective.required_count:
			return false

	return true


## Completes a quest.
func complete_quest(quest_id: StringName) -> bool:
	var quest := get_quest(quest_id)
	if not quest:
		return false

	if get_quest_state(quest_id) != Quest.State.ACTIVE:
		return false

	set_quest_state(quest_id, Quest.State.COMPLETED)

	# Execute rewards
	var context := _create_context()
	quest.execute_rewards(context)

	# Check if any quests become available
	update_quest_availability()

	return true


## Fails a quest.
func fail_quest(quest_id: StringName) -> bool:
	var quest := get_quest(quest_id)
	if not quest or not quest.can_fail:
		return false

	if get_quest_state(quest_id) != Quest.State.ACTIVE:
		return false

	set_quest_state(quest_id, Quest.State.FAILED)

	var context := _create_context()
	quest.execute_fail_effects(context)

	return true


## Gets all quests with a specific state.
func get_quests_by_state(state: Quest.State) -> Array[Quest]:
	var result: Array[Quest] = []
	for quest_id in _quest_states:
		if _quest_states[quest_id] == state:
			var quest := get_quest(quest_id)
			if quest:
				result.append(quest)
	return result


## Gets all active quests.
func get_active_quests() -> Array[Quest]:
	return get_quests_by_state(Quest.State.ACTIVE)


# Event handlers for automatic objective tracking

func _on_enemy_killed(enemy_id: StringName, enemy_type: StringName, _location: Vector3) -> void:
	_process_event(&"enemy_killed", {&"enemy_id": enemy_id, &"enemy_type": enemy_type})


func _on_item_collected(item_id: StringName, count: int) -> void:
	_process_event(&"item_collected", {&"item_id": item_id, &"count": count})


func _on_area_entered(area_id: StringName) -> void:
	_process_event(&"area_entered", {&"area_id": area_id})


func _on_npc_talked_to(npc_id: StringName) -> void:
	_process_event(&"npc_talked_to", {&"npc_id": npc_id})


func _on_custom_event(event_name: StringName, data: Dictionary) -> void:
	_process_event(event_name, data)


## Processes an event and updates matching objectives.
func _process_event(event_type: StringName, data: Dictionary) -> void:
	for quest_id in _quest_database:
		if get_quest_state(quest_id) != Quest.State.ACTIVE:
			continue

		var quest: Quest = _quest_database[quest_id]
		for objective in quest.objectives:
			if _objective_matches_event(objective, event_type, data):
				# Collecting 3 at once counts as 3.
				advance_objective(quest_id, objective.id, maxi(int(data.get(&"count", 1)), 1))


## Checks if an objective's tracking tags match an event.
func _objective_matches_event(objective: QuestObjective, event_type: StringName, data: Dictionary) -> bool:
	for tag in objective.tracking_tags:
		var parts: PackedStringArray = tag.split(":")
		if parts.size() >= 1 and parts[0] == event_type:
			if parts.size() == 1:
				return true  # Just event type match
			elif parts.size() >= 2:
				# Match specific value (e.g., "enemy_killed:goblin")
				var key := parts[0]
				var value := parts[1]
				match key:
					"enemy_killed":
						if data.get(&"enemy_type", &"") == value or data.get(&"enemy_id", &"") == value:
							return true
					"item_collected":
						if data.get(&"item_id", &"") == value:
							return true
					"area_entered":
						if data.get(&"area_id", &"") == value:
							return true
					"npc_talked_to":
						if data.get(&"npc_id", &"") == value:
							return true
					_:
						# Generic match for custom events
						for data_key in data:
							if str(data[data_key]) == value:
								return true
	return false


func _create_context() -> DialogueRuntimeContext:
	var inventory: Node = get_node_or_null("/root/Inventory")
	var flags: Dictionary = _dialogue_manager.get_game_flags() if _dialogue_manager else {}

	var context := DialogueRuntimeContext.new(
		self,
		_game_events,
		inventory,
		flags
	)
	context.set_dialogue_manager(_dialogue_manager)
	return context


## Serializes quest state for saving.
func serialize() -> Dictionary:
	return {
		"quest_states": _quest_states.duplicate(),
		"objective_progress": _objective_progress.duplicate(true)
	}


## Deserializes quest state for loading. Works with data that went through
## JSON too: JSON hands back String keys and float numbers, and the manager keys
## off StringName and compares int enum values, so rebuild it cleanly.
func deserialize(data: Dictionary) -> void:
	_quest_states.clear()
	var states: Dictionary = data.get("quest_states", {})
	for quest_id in states:
		_quest_states[StringName(quest_id)] = int(states[quest_id])
	_objective_progress.clear()
	var progress: Dictionary = data.get("objective_progress", {})
	for quest_id in progress:
		var inner: Dictionary = {}
		for objective_id in progress[quest_id]:
			inner[StringName(objective_id)] = int(progress[quest_id][objective_id])
		_objective_progress[StringName(quest_id)] = inner
