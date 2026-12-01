#!/usr/bin/env python3
"""Read-only DNS and HTTPS preflight for META SKILLS."""
import argparse
import json
import os
import re
import subprocess
import sys
import tempfile
from urllib.parse import urlsplit

DEFAULT_HOSTS = ("registry.npmjs.org", "github.com", "api.github.com")
HOST = re.compile(r"(?=.{1,253}$)(?:(?!-)[a-z0-9-]{1,63}(?<!-)\.)+(?!-)[a-z0-9-]{1,63}(?<!-)", re.I)


def run(command, timeout):
    try:
        result = subprocess.run(command, capture_output=True, text=True, timeout=timeout)
        return result.returncode, result.stdout.strip(), result.stderr
    except FileNotFoundError:
        return 127, "", ""
    except subprocess.TimeoutExpired:
        return 124, "", ""


def lookup(host, timeout):
    # Isolate getaddrinfo so an unresponsive resolver cannot hang Nexus.
    code = """
import socket, sys
try:
    socket.getaddrinfo(sys.argv[1], 443, type=socket.SOCK_STREAM)
except socket.gaierror as error:
    print({socket.EAI_AGAIN: 'EAI_AGAIN', socket.EAI_NONAME: 'EAI_NONAME'}.get(error.errno, 'resolver_error'))
else:
    print('resolved')
"""
    status, output, _ = run([sys.executable, "-c", code, host], timeout)
    return output if status == 0 else "timeout" if status == 124 else "resolver_error"


def https(host, timeout):
    code, output, _ = run([
        "curl", "-q", "--silent", "--head", "--max-time", str(timeout),
        "--output", os.devnull, "--write-out", "%{http_code} %{http_connect}",
        f"https://{host}/",
    ], timeout + 1)
    http, tunnel = map(int, output.split()) if re.fullmatch(r"\d{3} \d{3}", output) else (0, 0)
    result = {
        0: "http_response", 5: "proxy_dns", 6: "destination_dns",
        7: "connect_failed", 28: "timeout", 35: "tls_failed",
        56: "receive_failed", 60: "tls_untrusted", 97: "proxy_handshake_failed",
        124: "timeout", 127: "curl_missing",
    }.get(code, "transport_error")
    return {"result": "proxy_rejected" if tunnel >= 400 else result,
            "http": http or None, "proxy_connect": tunnel or None, "curl_exit": code}


def npm_ping(timeout):
    with tempfile.TemporaryDirectory(prefix="nexus-npm-") as cache:
        config, registry, _ = run(["npm", "config", "get", "registry"], timeout)
        try:
            host = urlsplit(registry).hostname if config == 0 else None
        except ValueError:
            host = None
        code, _, error = run([
            "npm", "ping", "--cache", cache, "--loglevel=error", "--fetch-retries=0",
            f"--fetch-timeout={timeout * 1000}",
        ], timeout + 3)
    match = re.search(r"(?:npm (?:error|ERR!) code) ([A-Z][A-Z0-9_]+)", error)
    state = {0: "ok", 124: "timeout", 127: "npm_missing"}.get(code, "failed")
    return {"registry_host": host if host and HOST.fullmatch(host) else None,
            "result": state, "error": match.group(1) if match else None}


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--host", action="append", default=[], help="Additional HTTPS hostname, without URL or credentials")
    parser.add_argument("--timeout", type=int, default=5, help="Timeout per operation in seconds")
    parser.add_argument("--npm", action="store_true", help="Also ping npm's configured registry")
    args = parser.parse_args(argv)
    if not 1 <= args.timeout <= 30 or len(args.host) > 10 or any(not HOST.fullmatch(h) for h in args.host):
        parser.error("use 1–30 seconds and at most 10 bare DNS hostnames")
    proxy = {key: bool(os.environ.get(key)) for key in
             ("HTTP_PROXY", "HTTPS_PROXY", "ALL_PROXY", "NO_PROXY",
              "http_proxy", "https_proxy", "all_proxy", "no_proxy")}
    targets = []
    for host in dict.fromkeys((*DEFAULT_HOSTS, *args.host)):
        dns = lookup(host, args.timeout)
        http = https(host, args.timeout)
        targets.append({"host": host, "dns": dns, "https": http})
    npm = npm_ping(args.timeout) if args.npm else None
    print(json.dumps({"schema": "meta-network-preflight/v1", "proxy_present": proxy,
                      "targets": targets, "npm": npm}, indent=2))
    return int(any(r["https"]["result"] != "http_response" for r in targets)
               or (npm is not None and npm["result"] != "ok"))


if __name__ == "__main__":
    sys.exit(main())
