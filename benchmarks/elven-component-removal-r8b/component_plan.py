"""Plan complete connected-component removals, fail closed on unknown evidence."""
def plan(labels, candidates, contacts):
    if not labels or any(type(x) is not int or x < 0 for x in labels):
        raise ValueError("invalid component labels")
    if len(candidates) != len(set(candidates)) or not set(candidates) <= set(labels):
        raise ValueError("unknown or duplicate candidate")
    if set(contacts) != set(candidates):
        raise ValueError("missing or extra evidence")
    eligible = set()
    for c in candidates:
        x = contacts[c]
        if set(x) != {"architecture", "plants", "moving"}:
            raise ValueError("missing contact domain")
        if any(type(v) is not int or v < 0 for v in x.values()):
            raise ValueError("invalid contact")
        if not any(x.values()):
            eligible.add(c)
    runs=[];removed=0
    for i,c in enumerate(labels):
        if c not in eligible:continue
        removed+=1
        if runs and i==runs[-1][0]+runs[-1][1]:runs[-1][1]+=1
        else:runs.append([i,1])
    return {"eligible":sorted(eligible),"runs":runs,"sourceCount":len(labels),"removed":removed}
