#!/usr/bin/env python3
"""Linux opt-in, fail-closed child network sandbox. No permissions escalation."""
import ctypes as C, errno, os, sys
if len(sys.argv)<2: raise SystemExit("usage: offline-run.py program [args..]")
l=C.CDLL("libseccomp.so.2",use_errno=True)
l.seccomp_init.argtypes=[C.c_uint32]; l.seccomp_init.restype=C.c_void_p
l.seccomp_syscall_resolve_name.argtypes=[C.c_char_p]; l.seccomp_syscall_resolve_name.restype=C.c_int
l.seccomp_rule_add.argtypes=[C.c_void_p,C.c_uint32,C.c_int,C.c_uint]
l.seccomp_rule_add.restype=C.c_int
l.seccomp_load.argtypes=[C.c_void_p]; l.seccomp_load.restype=C.c_int
l.seccomp_release.argtypes=[C.c_void_p]
ctx=l.seccomp_init(0x7fff0000)  # default allow; add only restrictions
if not ctx: raise SystemExit("seccomp unavailable")
for name in (b"socket",b"socketpair",b"connect",b"bind",b"listen",b"accept",b"accept4",b"sendto",b"sendmsg",b"sendmmsg",b"recvfrom",b"recvmsg",b"recvmmsg"):
    n=l.seccomp_syscall_resolve_name(name)
    if n>=0 and l.seccomp_rule_add(ctx,0x00050000|errno.EPERM,n,0)!=0: raise SystemExit("seccomp rule failed")
if l.seccomp_load(ctx)!=0: raise SystemExit("seccomp load failed")
l.seccomp_release(ctx)
# Confirm no socket creation is allowed in this process; children inherit restrictions.
import socket
try:
    socket.socket()
except PermissionError: pass
else: raise SystemExit("seccomp did not block socket")
# Close inherited nonstandard file descriptors, including any sockets.
for item in os.listdir("/proc/self/fd"):
    try:
        fd=int(item)
        if fd>=3: os.close(fd)
    except OSError: pass
os.execvp(sys.argv[1],sys.argv[1:])
