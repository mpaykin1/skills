@tool
class_name DialogueEffect
extends Resource

## Base class for all dialogue/quest effects.
## Subclass this to create custom effects.

## Human-readable description for the editor
@export var editor_description: String = ""


## Override this method in subclasses to implement effect logic.
func execute(context: DialogueRuntimeContext) -> void:
	push_warning("DialogueEffect.execute() called on base class - override in subclass")


## Returns a human-readable description of this effect.
## Override in subclasses for better editor UX.
func get_description() -> String:
	if not editor_description.is_empty():
		return editor_description
	return "Base Effect"


## Returns the effect type name for the editor.
static func get_effect_name() -> String:
	return "Base Effect"
