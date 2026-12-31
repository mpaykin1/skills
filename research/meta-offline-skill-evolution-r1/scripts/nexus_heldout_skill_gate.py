#!/usr/bin/env python3
"""Stage a bounded SKILL.md proposal against frozen train/validation/test replay.
No optimizer/model calls, no session discovery, no adoption or Git writes.
Wraps the existing Nexus measured-artifact gate; observations remain caller-supplied.
"""
import argparse, difflib, hashlib, json, pathlib, re, sys
import nexus_evolution_gate as existing

SHA=re.compile(r'^[0-9a-f]{64}$')
SPLITS=('train','validation','test')
SCOPES={'actual_native','actual_cpu','physical_device','synthetic'}
def digest(p): return hashlib.sha256(p.read_bytes()).hexdigest()
def require(cond,msg):
    if not cond: raise ValueError(msg)
def sha(s): return isinstance(s,str) and SHA.fullmatch(s) is not None
def file(root,rel,expected=None):
    require(isinstance(rel,str) and rel and not pathlib.PurePosixPath(rel).is_absolute(),'relative artifact path required')
    require('..' not in pathlib.PurePosixPath(rel).parts,'path traversal')
    p=root/rel
    require(p.resolve().is_relative_to(root.resolve()) and p.is_file() and not p.is_symlink(),'missing/escaped artifact')
    require(not any(a.is_symlink() for a in p.parents if a!=root and a.is_relative_to(root)),'symlinked artifact')
    if expected is not None:require(sha(expected) and digest(p)==expected,'artifact hash mismatch')
    return p
def name(s):
    m=re.match(r'---\s*\nname:\s*([^\n]+)\n',s)
    require(m is not None,'missing SKILL.md name');return m.group(1).strip()
def load(p): return existing.load(p)
def validate_manifest(m):
    require(m.get('schema')==1 and m.get('mode') in ('real','synthetic'),'invalid manifest')
    require(sha(m.get('baseline_skill_sha256')),'baseline SHA missing')
    require(type(m.get('max_edit_lines')) is int and 0<m['max_edit_lines']<=100,'invalid edit ceiling')
    require(isinstance(m.get('protected_blocks'),list) and m['protected_blocks'] and all(isinstance(x,str) and len(x)>=12 for x in m['protected_blocks']),'protected block list required')
    ids=set(); hashes=set(); groups={};cases={}
    require(set(m.get('splits',{}))==set(SPLITS),'need explicit train/validation/test')
    for split in SPLITS:
        rows=m['splits'][split];require(isinstance(rows,list) and len(rows)>=2,'at least 2 independent tasks per split')
        for c in rows:
            cid=c.get('id'); inp=c.get('input_sha256'); group=c.get('group'); scope=c.get('scope')
            require(isinstance(cid,str) and cid and cid not in ids,'duplicate/invalid case ID')
            require(sha(inp) and inp not in hashes,'input SHA crosses split or duplicated')
            require(isinstance(group,str) and group and (group not in groups or groups[group]==split),'group leaks across split')
            require(scope in SCOPES,'invalid required evidence scope')
            require(m['mode']=='synthetic' and scope=='synthetic' or m['mode']=='real' and scope!='synthetic','synthetic cannot satisfy real study')
            require(isinstance(c.get('target'),str) and c['target'],'target required')
            ids.add(cid);hashes.add(inp);groups[group]=split;cases[cid]=(split,c)
    return cases
def evaluate(root,manifest_path,manifest_sha,baseline,candidate,candidate_sha,observations_path,profiles_path):
    require(sha(manifest_sha) and digest(manifest_path)==manifest_sha,'frozen manifest hash mismatch')
    m=load(manifest_path);cases=validate_manifest(m)
    a=file(root,baseline,m['baseline_skill_sha256']);b=file(root,candidate,candidate_sha)
    require(a.name==b.name=='SKILL.md' and a!=b,'two separate SKILL.md snapshots required')
    old,new=a.read_text(),b.read_text();require(name(old)==name(new),'skill identity changed')
    for protected in m['protected_blocks']:
        require(old.count(protected)==1 and new.count(protected)==1,'protected block changed/duplicated')
    op=difflib.SequenceMatcher(a=old.splitlines(),b=new.splitlines(),autojunk=False).get_opcodes()
    edits=sum(max(i2-i1,j2-j1) for t,i1,i2,j1,j2 in op if t!='equal')
    require(0<edits<=m['max_edit_lines'],'empty/excessive skill edit')
    evidence=load(observations_path);require(evidence.get('manifest_sha256')==manifest_sha and evidence.get('baseline_skill_sha256')==digest(a) and evidence.get('candidate_skill_sha256')==candidate_sha,'observations not bound to frozen study and candidate')
    obs=evidence.get('cases');require(isinstance(obs,dict) and set(obs)==set(cases),'missing/extra case observation')
    profiles=load(profiles_path)['profiles']
    results={};summary={}
    # Test is final only; do not evaluate it when validation fails.
    for split in SPLITS:
        count={'ACCEPT':0,'NO_GAIN':0,'REJECT':0,'BLOCKED':0}
        for cid,(s,c) in cases.items():
            if s!=split:continue
            r=obs[cid]
            try:
                require(r.get('scope')==c['scope'],'evidence scope mismatch')
                # An explicit independent receipt is required for each A/B; hash is checked.
                proof=file(root,r['proof_path'],r['proof_sha256'])
                require(proof.stat().st_size>0,'empty evidence')
                baseline_snap=dict(r['baseline']); candidate_snap=dict(r['candidate'])
                require(baseline_snap.get('context',{}).get('input_sha256')==c['input_sha256'],'task input mismatch')
                require(baseline_snap.get('target')==c['target'],'wrong target/profile')
                for snap in (baseline_snap,candidate_snap):
                    p=file(root,snap['artifact'],snap['sha256']);snap['artifact']=str(p)
                result=existing.compare(baseline_snap,candidate_snap,profiles)
            except (KeyError,ValueError,TypeError,OSError,OverflowError) as exc:
                result={'status':'BLOCKED','reason':str(exc)}
            results[cid]=result;count[result['status']]+=1
        summary[split]=count
        if count['REJECT'] or count['BLOCKED']:
            return {'status':'REJECT' if count['REJECT'] else 'BLOCKED','at':split,'summary':summary,'cases':results,'adopted':False,'manifest_sha256':manifest_sha,'candidate_sha256':candidate_sha,'edit_lines':edits}
        if split in ('validation','test') and count['ACCEPT']==0:
            return {'status':'NO_GAIN','at':split,'summary':summary,'cases':results,'adopted':False,'manifest_sha256':manifest_sha,'candidate_sha256':candidate_sha,'edit_lines':edits}
    return {'status':'SYNTHETIC_GATE_PASS' if m['mode']=='synthetic' else 'STAGED_REVIEW','summary':summary,'cases':results,'adopted':False,'edit_lines':edits,'manifest_sha256':manifest_sha,'baseline_sha256':digest(a),'candidate_sha256':candidate_sha,'observation_limit':'Caller-provided case metrics and receipts; independently checks identity, hashes and Nexus gate. Never proves LLM training, native rendering, or permission to adopt by itself.'}
def main():
    p=argparse.ArgumentParser()
    p.add_argument('--root',required=True);p.add_argument('--manifest',required=True);p.add_argument('--manifest-sha',required=True)
    p.add_argument('--baseline-skill',required=True);p.add_argument('--candidate-skill',required=True);p.add_argument('--candidate-sha',required=True)
    p.add_argument('--observations',required=True);p.add_argument('--profiles',default=str(pathlib.Path(__file__).resolve().parent.parent/'assets/evolution-profiles.json'))
    args=p.parse_args()
    try:
        root=pathlib.Path(args.root).resolve();require(root.is_dir(),'root missing')
        r=evaluate(root,file(root,args.manifest,args.manifest_sha),args.manifest_sha,args.baseline_skill,args.candidate_skill,args.candidate_sha,file(root,args.observations),pathlib.Path(args.profiles))
    except (ValueError,KeyError,TypeError,OSError,OverflowError) as e:r={'status':'BLOCKED','reason':str(e),'adopted':False}
    print(json.dumps(r,ensure_ascii=False,sort_keys=True))
    return 0 if r['status'] in ('STAGED_REVIEW','SYNTHETIC_GATE_PASS') else 1
if __name__=='__main__':sys.exit(main())
