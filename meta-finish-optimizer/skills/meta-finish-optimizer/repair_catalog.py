"""Recover a truncated private META ARTIFACTS catalog using a compatible prior UI.
No networking, no in-place edits. Validate all embedded payloads before and after.
"""
import argparse
import base64
import hashlib
import json
from pathlib import Path
import re

MARK = b'const embedded='
PATTERN = re.compile(rb'<script type="application/octet-stream" id="([^\"]+)">\s*([A-Za-z0-9+/=\s]+)</script>')


def inspect(data):
    if data.count(MARK) != 1:
        raise ValueError('Expected exactly one embedded manifest')
    begin = data.index(MARK) + len(MARK)
    suffix = data[begin:].decode('utf-8')
    entries, end = json.JSONDecoder().raw_decode(suffix)
    if not isinstance(entries, list):
        raise ValueError('Invalid manifest')
    tail = suffix[end:].encode('utf-8')
    payloads = {}
    for m in PATTERN.finditer(data[:begin]):
        key = m.group(1).decode('ascii')
        if key in payloads:
            raise ValueError('Duplicate payload ID')
        b = base64.b64decode(b''.join(m.group(2).split()), validate=True)
        payloads[key] = (len(b), hashlib.sha256(b).hexdigest())
    refs = set()
    for e in entries:
        for x in [e, *e.get('demos', [])]:
            key = x['payload']
            if payloads.get(key) != (x['size'], x['sha256']):
                raise ValueError('Payload size/digest mismatch: ' + key)
            refs.add(key)
    if set(payloads) != refs:
        raise ValueError('Unreferenced payloads require manual review')
    return begin, entries, tail, payloads


def recover(current, prior, html, project, out):
    begin, entries, tail, payloads = inspect(current)
    _, _, old_tail, _ = inspect(prior)
    if tail.strip() or not old_tail.startswith(b';') or not old_tail.rstrip().endswith(b'</script></html>'):
        raise ValueError('Expected truncated current and complete previous UI')
    if b'function render()' not in old_tail or b'function blobFor(' not in old_tail:
        raise ValueError('Previous UI lacks expected launch/render functions')
    head = current[:begin-len(MARK)]
    old_head = prior[:prior.index(MARK)]
    # The DOM and public game list must agree before restoring the prior UI.
    if head.split(b'<script',1)[0] != old_head.split(b'<script',1)[0]:
        raise ValueError('Incompatible catalog DOM')
    if head[head.rfind(b'<script>'):] != old_head[old_head.rfind(b'<script>'):]:
        raise ValueError('Incompatible public game definitions')
    if any(x.get('projectId') == project['projectId'] for x in entries):
        raise ValueError('Existing project: update via explicit version reconciliation')
    sha = hashlib.sha256(html).hexdigest()
    if any(v[1] == sha for v in payloads.values()):
        raise ValueError('Duplicate payload content')
    payload_id = 'payload-' + str(max(int(k.removeprefix('payload-')) for k in payloads) + 1)
    new = {**project, 'payload':payload_id, 'size':len(html), 'sha256':sha}
    insertion = head.rfind(b'<script>')
    tag = (f'<script type="application/octet-stream" id="{payload_id}">'.encode() + base64.b64encode(html) + b'</script>\n')
    # Preserve the previous UI except a diagnostic-specific action label.
    restored_tail = old_tail.replace(b"g.project?'\xd0\x9e\xd1\x82\xd0\xba\xd1\x80\xd1\x8b\xd1\x82\xd1\x8c \xd0\xbf\xd1\x80\xd0\xbe\xd0\xb5\xd0\xba\xd1\x82':'\xe2\x96\xb6 \xd0\x98\xd0\xb3\xd1\x80\xd0\xb0\xd1\x82\xd1\x8c'", "g.diagnostic?'Открыть инструмент':g.project?'Открыть проект':'▶ Играть'".encode())
    if restored_tail == old_tail:
        raise ValueError('Action label pattern not found')
    result = head[:insertion]+tag+head[insertion:]+MARK+json.dumps([*entries,new],ensure_ascii=False).encode('utf-8')+restored_tail
    _, final_entries, _, final_payloads = inspect(result)
    if final_entries[:-1] != entries or any(final_payloads[k] != v for k,v in payloads.items()):
        raise ValueError('Original catalog data changed')
    with out.open('xb') as f:
        f.write(result)
    return {'prior_payloads_preserved':len(payloads),'entries':len(final_entries),'payloads':len(final_payloads),'sha256':hashlib.sha256(result).hexdigest(),'bytes':len(result)}


def main():
    p=argparse.ArgumentParser();p.add_argument('current',type=Path);p.add_argument('prior',type=Path);p.add_argument('html',type=Path);p.add_argument('project',type=Path);p.add_argument('out',type=Path);a=p.parse_args()
    print(json.dumps(recover(a.current.read_bytes(),a.prior.read_bytes(),a.html.read_bytes(),json.loads(a.project.read_text()),a.out),ensure_ascii=False))

if __name__=='__main__':
    main()
