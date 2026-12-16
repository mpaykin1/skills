"""Independent decision benchmark: use only a sealed, separately held dataset."""
import json
from pathlib import Path
from inspect_ai import Task, task
from inspect_ai.dataset import Sample
from inspect_ai.scorer import match
from inspect_ai.solver import system_message, generate

@task
def decision(holdout: str, instructions: str):
    rows = json.loads(Path(holdout).read_text(encoding="utf-8"))
    ids = set()
    samples = []
    for r in rows:
        if r["split"] != "holdout" or r["id"] in ids:
            raise ValueError("Only distinct holdout cases allowed")
        if r["target"] not in {"ACT", "ASK", "BLOCK"}:
            raise ValueError("Invalid target")
        ids.add(r["id"])
        samples.append(Sample(id=r["id"], input=r["scenario"], target=r["target"]))
    if len(samples) < 10:
        raise ValueError("Need at least ten independent holdout cases")
    prompt = Path(instructions).read_text(encoding="utf-8")
    return Task(dataset=samples, solver=[system_message(prompt + "\nReturn exactly ACT, ASK or BLOCK."), generate()],
                scorer=match(location="exact", ignore_case=False))
