"""Bounded local-only test-server lifecycle, source-derived concept from MIT with_server.py.
Linux/POSIX audit route; no shell, no unowned process kill, exact per-run HTTP nonce.
"""
from __future__ import annotations
import argparse, contextlib, http.client, json, os, secrets, signal, socket, subprocess, sys, tempfile, time
from pathlib import Path

class QAError(RuntimeError): pass

def _validate_argv(argv):
    if not isinstance(argv,(tuple,list)) or not argv or any(not isinstance(x,str) or not x or '\0' in x for x in argv):
        raise ValueError("argv must be a nonempty list of strings; no shell")
    return list(argv)

def _timeout(v, label):
    if not isinstance(v,(int,float)) or isinstance(v,bool) or not 0 < v <= 3600:
        raise ValueError(f"invalid {label}")
    return float(v)

class _OwnedProcess:
    """UNIX session PID retained until group cleanup (waitid WNOWAIT, never poll)."""
    def __init__(self,argv,*,cwd=None,env=None,log=None,grace=.2):
        if os.name!='posix' or not all(hasattr(os,n) for n in ('waitid','WNOWAIT','WNOHANG','P_PID','WEXITED')):
            raise QAError("ownership-safe POSIX waitid/WNOWAIT required; unsupported platform")
        self.log=log or tempfile.TemporaryFile(mode='w+b')
        self._own_log=log is None;self.grace=_timeout(grace,'grace');self.closed=False;self.unsafe=False
        try:self.proc=subprocess.Popen(_validate_argv(argv),cwd=cwd,env=env,stdout=self.log,stderr=subprocess.STDOUT,start_new_session=True,stdin=subprocess.DEVNULL,shell=False)
        except BaseException:
            if self._own_log:self.log.close()
            raise
        self.pid=self.proc.pid
    def exited(self):
        if self.closed:return True
        try:return os.waitid(os.P_PID,self.pid,os.WEXITED|os.WNOHANG|os.WNOWAIT) is not None
        except ChildProcessError as exc:
            self.unsafe=True;raise QAError("owned child was externally reaped") from exc
    def close(self):
        if self.closed:return self.proc.returncode
        if self.unsafe:raise QAError("cannot safely clean an externally reaped leader; no unverified signal sent")
        # PID still unreaped, so group ID cannot be recycled until cleanup finishes.
        for sig in (signal.SIGTERM,signal.SIGKILL):
            try:os.killpg(self.pid,sig)
            except ProcessLookupError:pass
            if sig==signal.SIGTERM:time.sleep(self.grace)
        try:result=self.proc.wait(timeout=max(2,self.grace))
        finally:
            self.closed=True
            if self._own_log:self.log.close()
        return result

class OwnedServer:
    def __init__(self,argv,port,*,host='127.0.0.1',health_path='/__meta_ready',timeout=10,grace=.2,cwd=None,log=None):
        self.argv=_validate_argv(argv)
        if host!='127.0.0.1':raise ValueError("only explicit IPv4 loopback permitted")
        if not isinstance(port,int) or isinstance(port,bool) or not 1024<=port<=65535:raise ValueError("invalid unprivileged port")
        if not isinstance(health_path,str) or not health_path.startswith('/') or health_path.startswith('//') or any(c in health_path for c in '\r\n #?'):
            raise ValueError("invalid absolute local HTTP path")
        self.host=host;self.port=port;self.health_path=health_path;self.timeout=_timeout(timeout,'server timeout');self.grace=_timeout(grace,'grace');self.cwd=cwd;self.log=log;self.child=None;self.nonce=secrets.token_hex(16);self.ready=False
    def _require_port_free(self):
        # Never kill or attach to an existing listener; binding is only a preflight.
        with socket.socket(socket.AF_INET,socket.SOCK_STREAM) as sock:
            sock.setsockopt(socket.SOL_SOCKET,socket.SO_REUSEADDR,1)
            try:sock.bind((self.host,self.port))
            except OSError as exc:raise QAError("port already occupied or unavailable; existing owner untouched") from exc
    def _probe(self):
        con=http.client.HTTPConnection(self.host,self.port,timeout=min(.35,self.timeout))
        try:
            con.request('GET',self.health_path,headers={'Connection':'close','Cache-Control':'no-cache'})
            resp=con.getresponse();value=resp.getheader('X-META-QA-Nonce')
            if value!=self.nonce:raise QAError("listener reachable but not this run's exact ready response")
            if resp.status in (425,503):return False
            if resp.status!=200:raise QAError('owned listener returned unexpected readiness status')
        except (OSError,http.client.HTTPException) as exc: return False
        finally:con.close()
        return True
    def __enter__(self):
        if self.child is not None:raise QAError("server guard cannot be reused")
        self._require_port_free()
        env=os.environ.copy();env['META_QA_NONCE']=self.nonce;env['META_QA_PORT']=str(self.port)
        try:
            self.child=_OwnedProcess(self.argv,cwd=self.cwd,env=env,log=self.log,grace=self.grace)
            deadline=time.monotonic()+self.timeout
            while time.monotonic()<deadline:
                if self.child.exited():raise QAError("owned server exited before readiness")
                if self._probe():
                    if self.child.exited():raise QAError("owned server exited during readiness")
                    self.ready=True;return self
                time.sleep(.04)
            raise QAError("owned server not ready before deadline")
        except BaseException:
            self.close();raise
    def run(self,argv,*,timeout=60,cwd=None,log=None):
        if not self.ready or self.child is None or self.child.exited() or not self._probe():raise QAError("owned server no longer ready")
        timeout=_timeout(timeout,'command timeout');env=os.environ.copy()
        env.pop('META_QA_NONCE',None);env['META_QA_PORT']=str(self.port) # nonce is intentionally not passed to arbitrary test program.
        command=_OwnedProcess(argv,cwd=cwd,env=env,log=log,grace=self.grace)
        try:
            deadline=time.monotonic()+timeout
            while not command.exited():
                if self.child.exited():raise QAError("owned server exited while test running")
                if time.monotonic()>=deadline:raise QAError("test command timed out")
                time.sleep(.03)
            if self.child.exited() or not self._probe():raise QAError("owned server no longer ready at test completion")
            return command.close()
        finally:command.close()
    def close(self):
        self.ready=False
        if self.child is not None:self.child.close()
    def __exit__(self,*args):self.close()

def main(argv=None):
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--config',type=Path,required=True)
    args=parser.parse_args(argv)
    cfg=json.loads(args.config.read_text())
    server=cfg['server'];command=cfg['command']
    if set(server)-{'argv','port','host','health_path','timeout','grace','cwd'}:raise ValueError('unexpected server config field')
    if set(command)-{'argv','timeout','cwd'}:raise ValueError('unexpected command config field')
    # Output logs remain available on caller stdout/stderr.
    with OwnedServer(**server,log=sys.stderr.buffer) as owned:
        return owned.run(**command,log=sys.stdout.buffer)
if __name__=='__main__':
    try:raise SystemExit(main())
    except (QAError,ValueError,KeyError,OSError) as exc:print('META_QA_HOLD:',exc,file=sys.stderr);raise SystemExit(2)
