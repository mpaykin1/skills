"""Run Mechflow as an advisory model alongside a real game evaluation.
Never substitutes model output for observed game metrics or correctness.
"""
import json, subprocess, sys, pathlib, tempfile

def call(argv, cwd, timeout, data=None):
    if not isinstance(argv, list) or not argv or not all(isinstance(a,str) and a for a in argv):
        raise ValueError('Expected explicit argv')
    p=subprocess.run(argv,cwd=cwd,input=None if data is None else json.dumps(data),text=True,capture_output=True,timeout=timeout,check=True,shell=False)
    return json.loads(p.stdout)

def evaluate(config, request):
    cwd=pathlib.Path(config['game_copy']).resolve(strict=True)
    timeout=config.get('timeout_seconds',30)
    if type(timeout) is not int or not 1<=timeout<=120: raise ValueError('Invalid timeout')
    mapping=config['parameter_map']; params=request['parameters']
    if set(mapping)!=set(params) or len(set(mapping.values()))!=len(mapping): raise ValueError('Parameter mapping mismatch')
    options=dict(config['model_options']); options['seed']=request['seed']; options['parameters']={mapping[k]:v for k,v in params.items()}
    runner=pathlib.Path(__file__).resolve().with_name('runner.mjs')
    with tempfile.TemporaryDirectory() as d:
        opts=pathlib.Path(d)/'options.json'; opts.write_text(json.dumps(options,allow_nan=False))
        model=call(['node',str(runner),str(pathlib.Path(config['mechflow_repo']).resolve(strict=True)),str(pathlib.Path(config['model_file']).resolve(strict=True)),str(opts)],cwd,timeout)
    if model.get('status')!='model_completed' or type(model.get('model_ok')) is not bool: raise ValueError('Incomplete model execution')
    real=call(config['game_adapter_command'],cwd,timeout,request)
    if real.get('status')!='completed' or type(real.get('hard_ok')) is not bool or not isinstance(real.get('metrics'),dict): raise ValueError('Incomplete actual game observation')
    # Deliberately keep model metrics out of Optuna's observed-game objective.
    # Optional hard model gate only on explicitly calibrated/approved model.
    if config.get('enforce_model_guard',False) is True:
        if config.get('approved_model_sha256')!=model.get('model_sha256') or not config.get('calibration_reference'): raise ValueError('Unapproved model guard')
        real['hard_ok']=real['hard_ok'] and model['model_ok']
    real['model_advisory']={'model_ok':model['model_ok'],'model_sha256':model['model_sha256'],'analysis':model['analysis']['summary'],'simulation':model['simulation']}
    return real

if __name__=='__main__':
    config=json.loads(pathlib.Path(sys.argv[1]).read_text()); request=json.load(sys.stdin)
    print(json.dumps(evaluate(config,request),allow_nan=False))
