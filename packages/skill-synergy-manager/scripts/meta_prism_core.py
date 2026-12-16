"""Original META Prism Core: exact module locks and impact planning, no network."""
import argparse
import hashlib
import json
from pathlib import Path
import re

PIN = re.compile(r"^(?:[0-9]+\.[0-9]+\.[0-9]+(?:-[0-9A-Za-z.-]+)?|[0-9a-f]{40})$")
SHA = re.compile(r"^[0-9a-f]{64}$")


def resolve(registry, roots):
    order, active, selected = [], set(), {}
    def visit(name, version):
        if not isinstance(version, str) or not PIN.fullmatch(version):
            raise ValueError(f"Unpinned version: {name}@{version}")
        if name in active:
            raise ValueError(f"Dependency cycle: {name}")
        if name in selected:
            if selected[name] != version:
                raise ValueError(f"Version conflict: {name}")
            return
        record = registry.get(name, {}).get(version)
        if record is None:
            raise ValueError(f"Missing module: {name}@{version}")
        if not SHA.fullmatch(record.get("sha256", "")):
            raise ValueError(f"Missing SHA256: {name}@{version}")
        active.add(name)
        for dep, pin in sorted(record.get("requires", {}).items()):
            visit(dep, pin)
        active.remove(name)
        selected[name] = version
        order.append({"name": name, "version": version, "sha256": record["sha256"]})
    for name, version in sorted(roots.items()):
        visit(name, version)
    return order


def lock(registry, project):
    modules = resolve(registry, project["roots"])
    by_name = {m["name"]: m for m in modules}
    for name, protected in project.get("protected", {}).items():
        if name not in by_name or by_name[name]["sha256"] != protected:
            raise ValueError(f"Protected module changed: {name}")
    return modules


def impact(registry, projects, module, old, new):
    if old == new:
        raise ValueError("Versions are identical")
    resolve(registry, {module: new})
    result = {}
    for name, project in sorted(projects.items()):
        try:
            baseline = lock(registry, project)
            if not any(m["name"] == module and m["version"] == old for m in baseline):
                continue
            roots = dict(project["roots"])
            if roots.get(module) != old:
                result[name] = {"status": "requires_parent_upgrade"}
                continue
            roots[module] = new
            candidate = lock(registry, {**project, "roots": roots})
            result[name] = {"status": "candidate", "baseline": baseline, "candidate": candidate}
        except ValueError as exc:
            result[name] = {"status": "blocked", "reason": str(exc)}
    return result


def snapshot(source, store):
    data = Path(source).read_bytes()
    digest = hashlib.sha256(data).hexdigest()
    store = Path(store)
    store.mkdir(parents=True, exist_ok=True)
    target = store / digest
    try:
        with target.open("xb") as handle:
            handle.write(data)
    except FileExistsError:
        if target.read_bytes() != data:
            raise ValueError("Snapshot integrity failure")
    return digest


def restore(store, digest, output):
    if not SHA.fullmatch(digest):
        raise ValueError("Invalid snapshot digest")
    data = (Path(store) / digest).read_bytes()
    if hashlib.sha256(data).hexdigest() != digest:
        raise ValueError("Snapshot integrity failure")
    with Path(output).open("xb") as handle:
        handle.write(data)


def main():
    parser = argparse.ArgumentParser()
    sub = parser.add_subparsers(dest="command", required=True)
    for name, args in {
        "lock": ["manifest", "project"],
        "impact": ["manifest", "module", "old", "new"],
        "snapshot": ["source", "store"],
        "restore": ["store", "digest", "output"],
    }.items():
        command = sub.add_parser(name)
        for arg in args:
            command.add_argument(arg)
    a = parser.parse_args()
    if a.command == "snapshot":
        print(snapshot(a.source, a.store))
    elif a.command == "restore":
        restore(a.store, a.digest, a.output)
    else:
        manifest = json.loads(Path(a.manifest).read_text(encoding="utf-8"))
        registry, projects = manifest["modules"], manifest["projects"]
        result = lock(registry, projects[a.project]) if a.command == "lock" else impact(
            registry, projects, a.module, a.old, a.new)
        print(json.dumps(result, indent=2, ensure_ascii=False))


if __name__ == "__main__":
    main()
