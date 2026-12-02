from pathlib import Path
import argparse, hashlib, re
p=argparse.ArgumentParser();p.add_argument('stop_parent',type=Path);p.add_argument('restart_parent',type=Path);p.add_argument('output',type=Path);a=p.parse_args()
def load(path,expected):
 b=path.read_bytes();assert hashlib.sha256(b).hexdigest()==expected, 'unexpected parent';return b.decode()
s=load(a.stop_parent,'fdfc19be40eb899a1689a70ee71bca55e6461e2e186e3a23e429c615380d64b8');r=load(a.restart_parent,'035baafad77a669badaf64ca85311a266dfd8c9c2346c38f063f50720d6c8f21')
def once(old,new):
 global s
 assert s.count(old)==1, old[:100];s=s.replace(old,new,1)
# Transfer the exact existing restart behavior; no geometry/physics changes.
once('function checkpointData(){if(loadingSave||','let restartPending=false;\nfunction checkpointData(){if(restartPending||loadingSave||')
old=re.search(r'^function restartGame\(\)\{.*\}$',s,re.M)[0];new=re.search(r'^function restartGame\(\)\{.*\}$',r,re.M)[0];assert 'restartPending=true;clearInput();' in new;once(old,new)
once("window.GAME_VERSION='0.13.0'","window.GAME_VERSION='0.14.0'");once('Android Consciousness 0.13</title>','Android Consciousness 0.14</title>')
assert re.findall(r'data:[^\s"\'<>]+',s)==re.findall(r'data:[^\s"\'<>]+',a.stop_parent.read_text())
a.output.write_bytes(s.encode());print(len(s.encode()),hashlib.sha256(s.encode()).hexdigest())
