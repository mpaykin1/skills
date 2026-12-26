#!/usr/bin/env python3
"""Read-only Astra catalog discovery. Nothing is imported or executed automatically."""
import argparse, json, time, urllib.request, urllib.error, pathlib, re
ENDPOINT='https://astra-games.ycombinator.com/mcp/public'
RULES={1:r'monster|creature|beast|wyvern|dragon|zombie|demon|boss|alien|gorilla|kaiju|animal|insect|spider|ossuary|mutant',2:r'character|human|hero|people|person|rider|soldier|avatar',3:r'castle|fortress|palace|temple|ruin|citadel',4:r'house|building|city|town|architecture|street|village',5:r'mechanism|crane|machine|robot|factory|mechanical|excavator',6:r'tree|forest|foliage|plant|garden|nature',7:r'lantern|lamp|streetlight|light fixture',8:r'car|racing|vehicle|truck|driving|automobile'}
def rpc(name,args):
    request=urllib.request.Request(ENDPOINT,data=json.dumps({'jsonrpc':'2.0','id':1,'method':'tools/call','params':{'name':name,'arguments':args}}).encode(),headers={'Content-Type':'application/json','Accept':'application/json, text/event-stream'})
    with urllib.request.urlopen(request,timeout=35) as response:
        raw=response.read().decode(); typ=response.headers.get('Content-Type','')
    if 'text/event-stream' in typ: raw=next(l[5:].strip() for l in raw.splitlines() if l.startswith('data:') and '"result"' in l)
    body=json.loads(raw); r=body.get('result')
    if not r or r.get('isError'): raise RuntimeError(str(body)[:500])
    return r.get('structuredContent') or json.loads(r['content'][0]['text'])
def scan(tag='open-source',max_pages=100):
    games={};cursor=None;visited=set();pages=0
    while pages<max_pages:
        args={'sort':'liked'}
        if tag:args['tag']=tag
        if cursor:args['cursor']=cursor
        data=rpc('list_games',args);pages+=1
        for game in data['games']:
            games[str(game['id'])]=game
        cursor=data.get('next_cursor')
        if not cursor:break
        if cursor in visited:raise RuntimeError('Repeated pagination cursor')
        visited.add(cursor);time.sleep(1.1)
    result=[]
    for g in games.values():
        hay=' '.join(str(g.get(k) or '') for k in ('title','description','slug'))
        categories=[i for i,p in RULES.items() if re.search(p,hay,re.I)]
        result.append({**g,'category_hints':categories,'asset_license_status':'unverified','admission':'candidate_only'})
    result.sort(key=lambda x:(min(x['category_hints'],default=99),-x.get('likes',0),x['id']))
    return {'endpoint':ENDPOINT,'tag':tag,'pages':pages,'complete':not bool(cursor),'next_cursor':cursor,'count':len(result),'games':result}
def main():
    p=argparse.ArgumentParser();p.add_argument('output',type=pathlib.Path);p.add_argument('--all',action='store_true');p.add_argument('--max-pages',type=int,default=100);a=p.parse_args()
    result=scan(None if a.all else 'open-source',a.max_pages);a.output.parent.mkdir(parents=True,exist_ok=True);a.output.write_text(json.dumps(result,ensure_ascii=False,indent=2));print(f"Found {result['count']} entries ({result['pages']} pages, complete={result['complete']}). All import permissions pending.")
if __name__=='__main__': main()
