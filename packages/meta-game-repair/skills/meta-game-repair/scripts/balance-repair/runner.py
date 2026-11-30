"""Bounded offline tuning of an actual game's existing numeric parameters."""
import argparse
import json
import math
import pathlib
import subprocess
import sys
import optuna


def finite(x):
    return type(x) in (float, int) and math.isfinite(x)


def require(cond, msg):
    if not cond:
        raise ValueError(msg)


def optimize(c, evaluate):
    require(optuna.__version__ == '4.8.0', 'Unexpected Optuna version')
    specs, baseline = c['parameters'], c['baseline']
    require(0 < len(specs) <= 8 and set(specs) == set(baseline), 'Parameter allowlist mismatch')
    for name, s in specs.items():
        lo, hi, x = s['low'], s['high'], baseline[name]
        require(all(map(finite, (lo, hi, x))) and lo < hi and lo <= x <= hi, f'Invalid bounds: {name}')
        require(s['type'] in ('int','float'), f'Invalid type: {name}')
        if s['type'] == 'int':
            require(all(type(v) is int for v in (lo, hi, x)), f'Integer parameter: {name}')
    train, holdout = c['train_seeds'], c['holdout_seeds']
    require(all(isinstance(a,list) and 2 <= len(a) <= 6 and len(set(a)) == len(a) and all(type(x) is int for x in a) for a in (train,holdout)), 'Invalid seed lists')
    require(not set(train) & set(holdout), 'Holdout leakage')
    n = c.get('trials', 12)
    require(type(n) is int and 2 <= n <= 30, 'Trials must be 2..30')
    targets, guards = c['targets'], c['guards']
    require(isinstance(targets,dict) and 1 <= len(targets) <= 8, 'Targets required')
    require(isinstance(guards,dict) and bool(guards), 'Independent hard guards required')
    for k,s in targets.items():
        require(all(finite(s[x]) for x in ('low','high','scale','weight')) and s['low'] <= s['high'] and s['scale'] > 0 and s['weight'] > 0, f'Invalid target {k}')
    for k,s in guards.items():
        require(set(s) <= {'min','max'} and bool(s) and all(finite(v) for v in s.values()) and s.get('min',-math.inf)<=s.get('max',math.inf),f'Invalid guard {k}')
    def measure(params, seeds):
        scores = []
        for seed in seeds:
            result = evaluate(dict(params),seed)
            require(isinstance(result,dict) and result.get('status') == 'completed', 'Incomplete simulation; abort tuning')
            require(type(result.get('hard_ok')) is bool, 'Missing independent correctness verdict')
            metrics = result['metrics']
            require(all(k in metrics and finite(metrics[k]) for k in set(targets)|set(guards)), 'Missing/nonfinite observed metrics')
            if not result['hard_ok'] or any(not s.get('min',-math.inf)<=metrics[k]<=s.get('max',math.inf) for k,s in guards.items()):
                return None
            score = sum(s['weight']*max(s['low']-metrics[k],0,metrics[k]-s['high'])/s['scale'] for k,s in targets.items())
            require(finite(score), 'Nonfinite score')
            scores.append(score)
        return sum(scores)/len(scores)
    base_train = measure(baseline,train)
    require(base_train is not None,'Baseline violates hard guards; repair game first')
    study = optuna.create_study(direction='minimize', sampler=optuna.samplers.TPESampler(seed=c.get('sampler_seed',123),n_startup_trials=5))
    def objective(trial):
        params = {k: (trial.suggest_int(k,s['low'],s['high']) if s['type']=='int' else trial.suggest_float(k,s['low'],s['high'])) for k,s in specs.items()}
        value = measure(params,train)
        if value is None:
            raise optuna.TrialPruned('Hard gameplay guard failed')
        return value
    study.optimize(objective,n_trials=n,n_jobs=1)
    completed = [t for t in study.trials if t.state==optuna.trial.TrialState.COMPLETE]
    result = {'status':'no_candidate','baseline_train':base_train,'trials':len(study.trials)}
    if not completed or study.best_value >= base_train:
        return result
    candidate = study.best_params
    b = measure(baseline,holdout)
    require(b is not None,'Baseline failed independent holdout; repair game first')
    v = measure(candidate,holdout)
    result.update(baseline_holdout=b,candidate_holdout=v,candidate_train=study.best_value)
    if v is not None and v < b:
        result.update(status='candidate_requires_game_review',parameters=candidate)
    return result


def main():
    p=argparse.ArgumentParser(); p.add_argument('config'); args=p.parse_args()
    c=json.loads(pathlib.Path(args.config).read_text())
    command=c['adapter_command']; cwd=pathlib.Path(c['game_copy']).resolve(strict=True)
    require(isinstance(command,list) and bool(command) and all(isinstance(x,str) and x for x in command),'Expected exact adapter argv')
    require(cwd.is_dir(),'Expected authorized game copy')
    timeout=c.get('timeout_seconds',30)
    require(type(timeout) is int and 1<=timeout<=120,'Timeout must be 1..120 seconds')
    def evaluate(params,seed):
        proc=subprocess.run(command,cwd=cwd,input=json.dumps({'parameters':params,'seed':seed}),text=True,capture_output=True,timeout=timeout,check=True,shell=False)
        return json.loads(proc.stdout)
    optuna.logging.set_verbosity(optuna.logging.WARNING)
    print(json.dumps(optimize(c,evaluate),allow_nan=False))


if __name__=='__main__':
    main()
