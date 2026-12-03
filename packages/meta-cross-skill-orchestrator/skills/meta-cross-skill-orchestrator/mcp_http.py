#!/usr/bin/env python3
"""Owner-local MCP HTTP sidecar matching World_server's 2026-07-28 wire contract.
No public bind, cloud execution, arbitrary project paths or remote publication.
"""
import argparse
import hmac
import json
import os
import re
from http.server import BaseHTTPRequestHandler, HTTPServer
from mcp_stdio import Bridge, RpcError, TOOLS

VERSION = '2026-07-28'
INFO = {'name': 'meta-cross-skill-orchestrator-private', 'version': '0.1.9'}
MAX_BODY = 16384
TOKEN_ENV = 'META_CROSS_SKILL_TOKEN'


def failure(ident, code, message):
    return {'jsonrpc': '2.0', 'id': ident, 'error': {'code': code, 'message': message}}


def success(ident, value):
    return {'jsonrpc': '2.0', 'id': ident, 'result': {
        'resultType': 'complete', **value, '_meta': {'io.modelcontextprotocol/serverInfo': INFO}}}


def tool_result(ident, value, error=False):
    return success(ident, {'content': [{'type': 'text', 'text': json.dumps(value, ensure_ascii=False)}],
                          'structuredContent': value, 'isError': error})


def dispatch(bridge, request, headers):
    if not isinstance(request, dict) or request.get('jsonrpc') != '2.0' or not isinstance(request.get('method'), str):
        return 400, failure(None, -32600, 'Invalid request')
    ident = request.get('id')
    if 'id' in request and type(ident) not in (str, int):
        return 400, failure(None, -32600, 'Invalid ID')
    params = request.get('params')
    if not isinstance(params, dict):
        return 400, failure(ident, -32602, 'Object params required')
    meta = params.get('_meta')
    if not isinstance(meta, dict):
        return 400, failure(ident, -32602, 'Missing metadata')
    version = meta.get('io.modelcontextprotocol/protocolVersion')
    if headers.get('mcp-protocol-version') != version or not isinstance(version, str):
        return 400, failure(ident, -32020, 'HeaderMismatch: version')
    if version != VERSION:
        return 400, failure(ident, -32022, 'Unsupported protocol version')
    if not isinstance(meta.get('io.modelcontextprotocol/clientCapabilities'), dict):
        return 400, failure(ident, -32602, 'Missing capabilities')
    method = request['method']
    if headers.get('mcp-method') != method:
        return 400, failure(ident, -32020, 'HeaderMismatch: method')
    if method == 'tools/call' and headers.get('mcp-name') != params.get('name'):
        return 400, failure(ident, -32020, 'HeaderMismatch: name')
    if 'id' not in request:
        return 202, None  # notifications never execute operations
    if method == 'server/discover':
        return 200, success(ident, {'supportedVersions': [VERSION], 'capabilities': {'tools': {}},
                                    'instructions': 'Private, preconfigured, offline HTML pipeline only.'})
    if method == 'tools/list':
        if params.get('cursor') is not None:
            return 400, failure(ident, -32602, 'No pagination cursor')
        return 200, success(ident, {'tools': TOOLS})
    if method == 'tools/call':
        name = params.get('name')
        if name not in ('meta_cross_skill_status', 'meta_cross_skill_run') or params.get('arguments', {}) != {}:
            return 200, tool_result(ident, {'error': 'Unknown tool or unexpected arguments'}, True)
        try:
            value = bridge.status() if name == 'meta_cross_skill_status' else bridge.execute()
            error = name == 'meta_cross_skill_run' and (len(value['jobs']) != len(value['available_adapters']) or any(j['status'] != 'saved_local' for j in value['jobs'].values()))
        except Exception as exc:
            return 200, tool_result(ident, {'status': 'blocked', 'error_type': type(exc).__name__}, True)
        return 200, tool_result(ident, value, error)
    return 404, failure(ident, -32601, 'Method not found')


class Handler(BaseHTTPRequestHandler):
    protocol_version = 'HTTP/1.0'
    def setup(self):
        super().setup()
        self.connection.settimeout(10)

    def log_message(self, *_args):
        pass  # no request bodies, paths, hashes or credentials in logs

    def respond(self, status, value):
        raw = b'' if value is None else json.dumps(value, ensure_ascii=False).encode('utf8')
        self.send_response(status)
        self.send_header('Content-Type', 'application/json; charset=utf-8')
        self.send_header('Cache-Control', 'no-store')
        self.send_header('X-Content-Type-Options', 'nosniff')
        self.send_header('Connection', 'close')
        self.send_header('Content-Length', str(len(raw)))
        self.end_headers()
        if raw:
            self.wfile.write(raw)
        self.close_connection = True

    def do_POST(self):
        expected_host = f'127.0.0.1:{self.server.server_port}'
        if self.headers.get('Host') != expected_host or self.headers.get('Origin') is not None:
            return self.respond(403, failure(None, -32001, 'Forbidden host or origin'))
        token = self.headers.get('Authorization', '')
        if not hmac.compare_digest(token.encode('utf8'), ('Bearer ' + self.server.token).encode('utf8')):
            return self.respond(401, failure(None, -32001, 'Unauthorized'))
        if self.path != '/meta-games/private-cross-skill/mcp':
            return self.respond(404, failure(None, -32601, 'Not found'))
        accept = self.headers.get('Accept', '')
        if 'application/json' not in accept or 'text/event-stream' not in accept:
            return self.respond(406, failure(None, -32600, 'Accept must allow JSON and event-stream'))
        if self.headers.get_content_type() != 'application/json':
            return self.respond(415, failure(None, -32600, 'JSON required'))
        lengths = self.headers.get_all('Content-Length', [])
        if self.headers.get('Transfer-Encoding') or len(lengths) != 1 or not re.fullmatch(r'[0-9]{1,6}', lengths[0]):
            return self.respond(400, failure(None, -32600, 'Invalid content length'))
        size = int(lengths[0])
        if size > MAX_BODY:
            return self.respond(413, failure(None, -32600, 'Body exceeds limit'))
        try:
            raw = self.rfile.read(size)
            if len(raw) != size:
                raise ValueError('short body')
            request = json.loads(raw.decode('utf8'))
        except (ValueError, UnicodeError, TimeoutError, RecursionError):
            return self.respond(400, failure(None, -32700, 'Invalid JSON'))
        self.respond(*dispatch(self.server.bridge, request, self.headers))

    def do_GET(self):
        self.respond(405, failure(None, -32600, 'POST required'))

    do_OPTIONS = do_GET
    do_DELETE = do_GET


def main():
    p = argparse.ArgumentParser(description=__doc__)
    for k in ('html', 'source-sha256', 'work-root', 'library', 'run-id', 'project-id'):
        p.add_argument('--' + k, required=True)
    p.add_argument('--registry')
    p.add_argument('--port', type=int, default=0)
    a = p.parse_args()
    token = os.environ.get(TOKEN_ENV, '')
    if not re.fullmatch(r'[A-Za-z0-9_-]{43,256}', token) or not 0 <= a.port <= 65535:
        p.error('configure a random URL-safe bearer token of at least 43 characters and valid port')
    bridge = Bridge(a)
    with HTTPServer(('127.0.0.1', a.port), Handler) as server:
        server.token, server.bridge = token, bridge
        print(json.dumps({'port': server.server_port, 'protocol': VERSION}), flush=True)
        server.serve_forever()

if __name__ == '__main__':
    main()
