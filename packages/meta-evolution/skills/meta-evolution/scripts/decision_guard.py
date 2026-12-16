"""Dependency-free decision guard. Structured facts only; never grants permissions."""
import json
import sys
from importlib.metadata import PackageNotFoundError, version
from shutil import which

PINS = {"dspy": "3.0.4", "gepa": "0.0.17", "inspect-ai": "0.3.297"}
FIELDS = ("authorized", "goal_known", "essential_context_known",
          "prerequisites_ready", "independent_fallback_ready")

def preflight():
    missing = {}
    for name, expected in PINS.items():
        try:
            actual = version(name)
        except PackageNotFoundError:
            actual = None
        if actual != expected:
            missing[name] = {"expected": expected, "actual": actual}
    ollama = which("ollama")
    return {"status": "BLOCKED" if missing or not ollama else "ENV_PRESENT",
            "missing_or_wrong_versions": missing, "ollama_cli": bool(ollama),
            "note": "ENV_PRESENT does not prove local model availability or inference."}

def decide(facts):
    if not isinstance(facts, dict) or any(type(facts.get(k)) is not bool for k in FIELDS):
        raise ValueError("All five facts must be verified booleans")
    if not facts["authorized"]:
        return {"decision": "BLOCK", "reason": "No authorization for requested operation"}
    if not facts["goal_known"] or not facts["essential_context_known"]:
        return {"decision": "ASK", "reason": "Essential context genuinely missing; recover existing context first"}
    if facts["prerequisites_ready"]:
        return {"decision": "ACT", "mode": "primary"}
    if facts["independent_fallback_ready"]:
        return {"decision": "ACT", "mode": "fallback", "reason": "Primary blocked; execute authorized independent atom"}
    return {"decision": "BLOCK", "reason": "Missing prerequisite and no authorized independent atom"}

if __name__ == "__main__":
    try:
        if sys.argv[1:] == ["--preflight"]:
            result = preflight()
        elif not sys.argv[1:]:
            result = decide(json.load(sys.stdin))
        else:
            raise ValueError("Use --preflight or provide verified JSON facts on stdin")
    except (ValueError, TypeError) as exc:
        result = {"decision": "BLOCK", "reason": str(exc)}
    print(json.dumps(result, ensure_ascii=False))
    sys.exit(1 if result.get("decision") == "BLOCK" or result.get("status") == "BLOCKED" else 0)
