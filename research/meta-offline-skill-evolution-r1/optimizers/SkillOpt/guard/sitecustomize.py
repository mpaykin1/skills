# CPU-only synthetic test guard; prevent any outbound model/network connection.
import socket

def deny(*a,**k):raise RuntimeError('CPU_OFFLINE_NETWORK_DENIED')
socket.socket.connect=deny
socket.socket.connect_ex=deny
socket.create_connection=deny
import sys,os

def audit(event,args):
 if event.startswith('subprocess.') or event in ('os.system','os.posix_spawn','os.exec'):
  raise RuntimeError('CPU_OFFLINE_SUBPROCESS_DENIED')
 if event in ('open','os.listdir','os.scandir','os.walk') and args and isinstance(args[0],(str,bytes,os.PathLike)):
  p=os.fsdecode(args[0]).replace('\\','/')
  if any(x in p for x in ('/.codex/sessions','/.codex/archived_sessions','/.claude/projects','/.cursor/chats','/.cursor/projects')):
   raise RuntimeError('PRIVATE_TRANSCRIPT_PATH_DENIED')
sys.addaudithook(audit)
