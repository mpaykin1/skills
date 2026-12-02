from pathlib import Path
import sys,hashlib,re
src=Path(sys.argv[1]).read_bytes(); s=src.decode('utf-8')
assert hashlib.sha256(src).hexdigest()=='c8da54cc8877164551e7e7c52d667f61be0683af7649f518c6594b944b7547d0'
def swap(a,b):
 global s
 assert s.count(a)==1,a
 s=s.replace(a,b,1)
swap('function checkpointData(){if(loadingSave||','let restartPending=false;\nfunction checkpointData(){if(restartPending||loadingSave||')
swap("if(!confirm('Начать новую игру? Текущий прогресс будет удалён.'))return;try{localStorage.removeItem(SAVE_KEY)","if(restartPending||!confirm('Начать новую игру? Текущий прогресс будет удалён.'))return;restartPending=true;clearInput();try{localStorage.removeItem(SAVE_KEY)")
swap('NOCTURNE · Android Consciousness 0.10','NOCTURNE · Android Consciousness 0.11')
assert re.findall(r'data:[^"\n]+',src.decode())==re.findall(r'data:[^"\n]+',s)
Path(sys.argv[2]).write_bytes(s.encode())
print('bytes',len(src),len(s.encode()),'sha256',hashlib.sha256(s.encode()).hexdigest())
