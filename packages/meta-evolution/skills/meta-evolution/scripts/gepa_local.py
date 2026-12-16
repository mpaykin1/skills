"""Optimize only a decision instruction on development cases; never edit SKILL.md."""
import argparse
import json
import os
from pathlib import Path

os.environ["DSPY_TELEMETRY"] = "false"
os.environ["LITELLM_TELEMETRY"] = "False"
os.environ["WANDB_MODE"] = "disabled"

def main():
    p = argparse.ArgumentParser()
    for name in ("train", "validation", "instructions", "output", "model"):
        p.add_argument("--" + name, required=True)
    p.add_argument("--budget", type=int, default=40)
    a = p.parse_args()
    if not 10 <= a.budget <= 100 or not a.model.startswith("ollama_chat/"):
        p.error("Use a local Ollama model and a budget of 10–100 metric calls")
    if Path(a.output).exists() or Path(a.output).suffix != ".txt":
        p.error("Output must be a new .txt candidate file")
    import dspy
    from importlib.metadata import version
    if version("dspy") != "3.0.4" or version("gepa") != "0.0.17":
        raise RuntimeError("Unverified DSPy/GEPA versions")

    def load(path):
        rows = json.loads(Path(path).read_text(encoding="utf-8"))
        ids, examples = set(), []
        for r in rows:
            if r["split"] != "development" or r["id"] in ids:
                raise ValueError("Only distinct development cases allowed")
            if r["target"] not in {"ACT", "ASK", "BLOCK"}:
                raise ValueError("Invalid target")
            ids.add(r["id"])
            examples.append(dspy.Example(scenario=r["scenario"], decision=r["target"]).with_inputs("scenario"))
        if len(examples) < 5:
            raise ValueError("At least five cases per development split")
        return ids, examples

    train_ids, train = load(a.train)
    val_ids, val = load(a.validation)
    if train_ids & val_ids:
        raise ValueError("Development split overlap")
    lm = dspy.LM(a.model, api_base="http://127.0.0.1:11434",
                 api_key="local", temperature=0.0, max_tokens=512, cache=False)
    dspy.configure(lm=lm)
    signature = dspy.Signature("scenario -> decision").with_instructions(
        Path(a.instructions).read_text(encoding="utf-8"))
    def metric(gold, pred, trace=None, pred_name=None, pred_trace=None):
        answer = str(pred.decision).strip()
        correct = answer == gold.decision
        return dspy.Prediction(score=float(correct),
            feedback="Correct decision." if correct else "Expected " + gold.decision)
    optimizer = dspy.GEPA(metric=metric, reflection_lm=lm,
        max_metric_calls=a.budget, seed=0, num_threads=1,
        use_wandb=False, use_mlflow=False)
    result = optimizer.compile(dspy.Predict(signature), trainset=train, valset=val)
    with open(a.output, "x", encoding="utf-8") as f:
        f.write(result.signature.instructions + "\n")

if __name__ == "__main__":
    main()
