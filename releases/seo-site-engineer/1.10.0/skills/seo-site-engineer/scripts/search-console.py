#!/usr/bin/env python3
"""Read-only Search Console performance/inspection; requires authorized ADC."""
import argparse, datetime as dt, json, math, re, sys
from urllib.parse import urlsplit

SCOPE = 'https://www.googleapis.com/auth/webmasters.readonly'

def date(s):
    return dt.date.fromisoformat(s)

def query(service, site, root, start, end, dims, cap):
    rows=[]; offset=0
    while offset < cap:
        size=min(25000, cap-offset)
        body={'startDate':str(start),'endDate':str(end),'dimensions':dims,'type':'web','dataState':'final','rowLimit':size,'startRow':offset,'dimensionFilterGroups':[{'filters':[{'dimension':'page','operator':'includingRegex','expression':'^'+re.escape(root)}]}]}
        data=service.searchanalytics().query(siteUrl=site,body=body).execute(num_retries=2)
        batch=data.get('rows',[])
        if not isinstance(batch,list): raise ValueError('unexpected Search Analytics response')
        for row in batch:
            keys=row['keys']
            if len(keys)!=len(dims) or not keys[dims.index('page')].startswith(root): raise ValueError('out-of-scope row')
            if any(not isinstance(row[k],(float,int)) or not math.isfinite(row[k]) or row[k]<0 for k in ('clicks','impressions','ctr','position')): raise ValueError('invalid metrics')
        rows.extend(batch);offset+=len(batch)
        if len(batch)<size: return {'rows':rows,'cap_reached':False}
    return {'rows':rows,'cap_reached':True}

def main():
    p=argparse.ArgumentParser();p.add_argument('--site',required=True,help='exact verified property, URL prefix or sc-domain:');p.add_argument('--root',required=True,help='authorized HTTPS URL prefix ending /');p.add_argument('--end',type=date,default=dt.date.today()-dt.timedelta(days=4));p.add_argument('--days',type=int,default=28,choices=range(7,91));p.add_argument('--max-rows',type=int,default=5000);p.add_argument('--inspect',action='append',default=[]);a=p.parse_args()
    u=urlsplit(a.root)
    if u.scheme!='https' or not u.hostname or u.username or u.password or u.query or u.fragment or not a.root.endswith('/'): p.error('invalid root')
    if a.site.startswith('sc-domain:'):
        host=a.site[10:];h=u.hostname
        if not host or not(h==host or h.endswith('.'+host)): p.error('root is outside property')
    elif not a.site.startswith('https://') or not a.site.endswith('/') or not a.root.startswith(a.site): p.error('root is outside property')
    if a.end>dt.date.today()-dt.timedelta(days=3) or not 1<=a.max_rows<=25000 or len(a.inspect)>20: p.error('invalid date or budget')
    if any(not x.startswith(a.root) or urlsplit(x).query or urlsplit(x).fragment for x in a.inspect):p.error('inspection URL outside root or noncanonical')
    import google.auth
    from googleapiclient.discovery import build
    credentials,_=google.auth.default(scopes=[SCOPE]);service=build('searchconsole','v1',credentials=credentials,cache_discovery=False)
    start=a.end-dt.timedelta(days=a.days-1);prev_end=start-dt.timedelta(days=1);prev_start=prev_end-dt.timedelta(days=a.days-1)
    current=query(service,a.site,a.root,start,a.end,['page'],a.max_rows)
    previous=query(service,a.site,a.root,prev_start,prev_end,['page'],a.max_rows)
    terms=query(service,a.site,a.root,start,a.end,['page','query'],a.max_rows)
    opportunities=[{'page':r['keys'][0],'query':r['keys'][1],'impressions':r['impressions'],'clicks':r['clicks'],'ctr':r['ctr'],'position':r['position']} for r in terms['rows'] if r['impressions']>=30 and 4<=r['position']<=20]
    opportunities.sort(key=lambda x:-x['impressions'])
    inspection=[]
    for url in dict.fromkeys(a.inspect):
        response=service.urlInspection().index().inspect(body={'inspectionUrl':url,'siteUrl':a.site}).execute(num_retries=2)
        info=response['inspectionResult']['indexStatusResult'];inspection.append({'url':url,**{k:info[k] for k in ('verdict','coverageState','indexingState','pageFetchState','robotsTxtState','googleCanonical','userCanonical','lastCrawlTime') if k in info}})
    result={'source':'Google Search Console API; finalized reported rows only; not exhaustive','property':a.site,'root':a.root,'current_window':[str(start),str(a.end)],'previous_window':[str(prev_start),str(prev_end)],'current_pages':current,'previous_pages':previous,'query_row_count':len(terms['rows']),'query_cap_reached':terms['cap_reached'],'opportunity_candidates':opportunities[:50],'inspection':inspection,'status':'DATA_RETURNED' if current['rows'] else 'NO_REPORTED_DATA'}
    print(json.dumps(result,ensure_ascii=False,indent=2))

if __name__=='__main__':
    try: main()
    except Exception as e:
        print('BLOCKED: '+type(e).__name__+'; verify installed dependencies, authorized credentials, property access, network and quota',file=sys.stderr);sys.exit(2)
