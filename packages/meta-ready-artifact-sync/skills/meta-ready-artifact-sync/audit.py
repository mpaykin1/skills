"""Audit exact artifact identity and verified remote receipts. Never writes remotely."""
import argparse, hashlib, json, pathlib, re, subprocess
from collections import defaultdict

REPOS={'mpaykin1/skills','mpaykin1/meta6-lab','mpaykin1/meta6','mpaykin1/World_server'}
HEX40=re.compile(r'^[a-f0-9]{40}$')
HEX64=re.compile(r'^[a-f0-9]{64}$')
def identities(path):
    p=pathlib.Path(path)
    if p.is_symlink() or not p.is_file(): raise ValueError('not regular file')
    data=p.read_bytes()
    if not data: raise ValueError('empty artifact')
    # Additional manual provenance and secret inspection is required for archives/binary.
    if re.search(rb'-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----|gh[pousr]_[A-Za-z0-9]{36,}|sk-proj-[A-Za-z0-9_-]{25,}', data):
        raise ValueError('secret pattern')
    return {'bytes':len(data),'sha256':hashlib.sha256(data).hexdigest(),'blob':hashlib.sha1(b'blob '+str(len(data)).encode()+b'\0'+data).hexdigest()}
def classify(candidate, observations, complete=False):
    p=candidate.get('path','')
    try: ident=identities(p)
    except (ValueError,OSError) as e: return {'status':'HOLD','reason':str(e)}
    result=dict(ident)
    if candidate.get('provenance')!='CLEARED' or not candidate.get('proof_scope') or not candidate.get('evidence'):
        return dict(result,status='HOLD',reason='publication provenance or working evidence missing')
    obs=[x for x in observations if x.get('blob')==ident['blob'] and x.get('repo') in REPOS]
    verified=[x for x in obs if x.get('readback_sha256')==ident['sha256'] and x.get('bytes')==ident['bytes'] and HEX40.fullmatch(x.get('commit','')) and x.get('path') and x.get('ref_exists') is True]
    for status, types in [('ARCHIVED_MAIN',{'main'}),('ARCHIVED_BRANCH',{'branch','open_pr'}),('CLOSED_PR_ONLY',{'closed_pr'})]:
        matches=[x for x in verified if x.get('ref_type') in types]
        if matches:return dict(result,status=status,locations=matches)
    if any(x.get('present') is True for x in obs):return dict(result,status='BLOB_ONLY')
    return dict(result,status='PENDING_TRANSFER' if complete and REPOS <= {x.get('repo') for x in obs if x.get('present') is False and x.get('search_complete') is True} else 'UNKNOWN')
def local_observations(repo, directory, ref, paths):
    """Read bytes at a specified local Git ref, not merely working tree files."""
    if repo not in REPOS:raise ValueError('unregistered repo')
    def git(*args):return subprocess.check_output(['git','-C',str(directory),*args],stderr=subprocess.DEVNULL)
    commit=git('rev-parse','--verify',ref+'^{commit}').decode().strip()
    for path in paths:
        if not path or path.startswith('/') or '..' in pathlib.PurePosixPath(path).parts:raise ValueError('unsafe path')
        try:
            blob=git('rev-parse',commit+':'+path).decode().strip()
            content=git('cat-file','blob',blob)
        except subprocess.CalledProcessError:continue
        yield {'repo':repo,'path':path,'commit':commit,'blob':blob,'present':True,'ref_exists':True,'ref_type':'main' if ref in {'main','master','refs/heads/main','refs/heads/master'} else 'branch','bytes':len(content),'readback_sha256':hashlib.sha256(content).hexdigest()}
def audit(candidates, obs, complete=False):
    results=[]; seen={}
    for c in candidates:
        x=classify(c,obs,complete)
        if x.get('sha256') in seen and x['status']!='HOLD':
            x['duplicate_of']=seen[x['sha256']]
        elif x.get('sha256'):seen[x['sha256']]=c.get('name',c['path'])
        results.append(dict(name=c.get('name',c.get('path')),**x))
    return results
if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('input',type=pathlib.Path); args=p.parse_args()
    j=json.loads(args.input.read_text()); print(json.dumps(audit(j['candidates'],j['observations'],j.get('coverage_complete',False)),ensure_ascii=False,indent=2))
