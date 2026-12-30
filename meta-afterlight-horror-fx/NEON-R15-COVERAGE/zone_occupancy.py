"""A zone proxy, intentionally distinct from projected envelope area or physical glyph area."""
import math
def quotas(rows,target=.85):
 if not 0<target<=1:raise ValueError('target')
 out=[]
 for r in rows:
  n,o=r['eligibleZones'],r['occupiedZones']
  if type(n) is not int or type(o) is not int or not 0<=o<=n or n==0:raise ValueError('zone counts')
  out.append({'district':r['district'],'additional':max(0,math.ceil(target*n)-o),'ratio':o/n})
 return out
def verified_zone_candidates(plans,visible,nonmount):
 """Keep only unique source zones with actual visible light-mask pixels and zero nonmount contacts."""
 seen=set();out=[]
 if len({p['id']for p in plans})!=len(plans):raise ValueError('duplicate IDs')
 for p in plans:
  k=(p['district'],*p['zone'])
  if k in seen:raise ValueError('duplicate planned zone')
  seen.add(k)
  if visible.get(p['id'],0)>=3 and nonmount.get(p['id'])==0:
   out.append(p)
 return out
