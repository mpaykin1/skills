@tool
class_name DialogueCondition
extends Resource

## Base class for all dialogue/quest conditions.
## Subclass this to create custom conditions.

## Human-readable description for the editor
@export var editor_description: String = ""


## Override this method in subclasses to implement condition logic.
## Returns true if the condition is met.
func evaluate(context: DialogueRuntimeContext) -> bool:
	push_warning("DialogueCondition.evaluate() called on base class - override in subclass")
	return true


## Returns a human-readable description of this condition.
## Override in subclasses for better editor UX.
func get_description() -> String:
	if not editor_description.is_empty():
		return editor_description
	return "Base Condition"


## Returns the condition type name for the editor.
static func get_condition_name() -> String:
	return "Base Condition"
