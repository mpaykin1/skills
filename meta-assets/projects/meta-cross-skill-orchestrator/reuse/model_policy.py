"""Model admission helper; only a root host calls the model. Ranking comes from live capabilities."""
DOWN = {'unsupported', 'unavailable-for-account'}
TERMINAL = {'quota', 'approval', 'denied'}
def choose_live(ranked, outcomes=None, pinned=None):
    outcomes = outcomes or {}
    ordered = list(dict.fromkeys(ranked))
    if pinned is not None:
        if pinned not in ordered:
            return {'status':'blocked','reason':'pinned-not-listed'}
        ordered=[pinned]
    for model in ordered:
        result = outcomes.get(model)
        if result in DOWN:
            continue
        if result in TERMINAL:
            return {'status':'blocked','reason':result,'model':model}
        if result in {'started','verified'}:
            return {'status':'in-use','model':model}
        if result is not None:
            return {'status':'blocked','reason':'unverified-outcome','model':model}
        return {'status':'attempt','model':model}
    return {'status':'blocked','reason':'no-supported-model'}
