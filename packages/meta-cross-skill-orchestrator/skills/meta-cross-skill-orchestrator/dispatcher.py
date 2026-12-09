"""Cross-skill dispatcher, local CPU-only, standard library.

The host supplies real skill adapters; SKILL.md is not an executable adapter.
Run on isolated project copies. No deployment or background scheduling.
"""
import hashlib, json, os, re, tempfile
from pathlib import Path

def digest(path):
    with path.open("rb") as f:
        return hashlib.file_digest(f, "sha256").hexdigest()

def dispatch(project, registry, adapters, library, run_id, max_jobs=8):
    """registry: {skill_name: revision}; adapters: {name: callable}.
    Adapter receives project context + phase ("assess"/"execute") + proposal.
    Assess returns None or {task, target, priority, ...}; execute returns
    {artifacts: [absolute paths], validated: True, ...}.
    The host is responsible for real domain validation and publication.
    """
    if not re.fullmatch(r"[a-zA-Z0-9_-]+", run_id):
        raise ValueError("invalid run_id")
    if not isinstance(max_jobs, int) or not 1 <= max_jobs <= 256:
        raise ValueError("invalid job budget")
    root = Path(library).resolve()
    state_path = root / "cross-skill" / run_id / "state.json"
    state_path.parent.mkdir(parents=True, exist_ok=True)
    lock = state_path.with_suffix(".lock")
    try:
        fd = os.open(lock, os.O_CREAT | os.O_EXCL | os.O_WRONLY, 0o600)
    except FileExistsError:
        raise RuntimeError("active or interrupted run: inspect lock before recovery")
    os.close(fd)
    def save(state):
        fd, name = tempfile.mkstemp(dir=state_path.parent)
        with os.fdopen(fd, "w", encoding="utf-8") as f:
            json.dump(state, f, ensure_ascii=False, indent=2)
        os.replace(name, state_path)
    try:
        if state_path.exists():
            state = json.loads(state_path.read_text())
            if state["project"] != project or state["registry"] != registry:
                raise ValueError("run identity changed")
        else:
            state = {"project": project, "registry": registry, "skills": {}, "jobs": {}}
        for name, revision in sorted(registry.items()):
            if name in state["skills"] and state["skills"][name]["status"] != "blocked":
                continue
            if name not in adapters:
                state["skills"][name] = {"status": "blocked", "reason": "adapter unavailable"}
                save(state)
                continue
            try:
                p = adapters[name](project, "assess", None)
                if p is None:
                    state["skills"][name] = {"status": "not_applicable"}
                elif not isinstance(p, dict) or not all(isinstance(p.get(k), str) and p[k].strip() for k in ("task", "target")) or type(p.get("priority", 0)) is not int:
                    raise ValueError("invalid proposal")
                else:
                    state["skills"][name] = {"status": "proposed", "proposal": p}
            except Exception as e:
                state["skills"][name] = {"status": "blocked", "reason": str(e)}
            save(state)
        candidates = [(name, s["proposal"]) for name, s in state["skills"].items() if s["status"] == "proposed"]
        candidates.sort(key=lambda x: (-int(x[1].get("priority", 0)), x[0]))
        used = set()
        count = 0
        for name, p in candidates:
            key = p["target"].strip().casefold()
            if key in used:
                continue
            previous = state["jobs"].get(key, {})
            if previous.get("status") in ("saved_local", "running"):
                continue
            if name not in adapters:
                continue
            if count >= max_jobs:
                break
            used.add(key)
            count += 1
            state["jobs"][key] = {"skill": name, "status": "running", "attempts": previous.get("attempts", 0) + 1}
            save(state)
            try:
                result = adapters[name](project, "execute", p)
                if result.get("validated") is not True or not result.get("artifacts"):
                    raise ValueError("no validated artifacts")
                entries = []
                staging = Path(project["staging"]).resolve(strict=True)
                for source in result["artifacts"]:
                    src = Path(source).resolve(strict=True)
                    if not src.is_relative_to(staging) or not src.is_file() or src.stat().st_size == 0:
                        raise ValueError("artifact outside staging or empty")
                    sha = digest(src)
                    dest = root / "objects" / sha[:2] / sha
                    dest.parent.mkdir(parents=True, exist_ok=True)
                    if not dest.exists():
                        fd, tmp = tempfile.mkstemp(dir=dest.parent)
                        with os.fdopen(fd, "wb") as f, src.open("rb") as inp:
                            import shutil
                            shutil.copyfileobj(inp, f)
                        if digest(Path(tmp)) != sha:
                            Path(tmp).unlink()
                            raise ValueError("artifact changed during copy")
                        os.replace(tmp, dest)
                    if digest(dest) != sha:
                        raise ValueError("library hash mismatch")
                    entries.append({"sha256": sha, "name": src.name, "path": str(dest.relative_to(root))})
                state["jobs"][key] = {"skill": name, "status": "saved_local", "attempts": previous.get("attempts", 0) + 1, "artifacts": entries}
            except Exception as e:
                state["jobs"][key] = {"skill": name, "status": "blocked", "attempts": previous.get("attempts", 0) + 1, "reason": str(e)}
            save(state)
        return state
    finally:
        lock.unlink(missing_ok=True)
