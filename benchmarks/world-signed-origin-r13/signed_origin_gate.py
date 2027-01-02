"""Validate measured board/arrival pairs, not synthetic teleports."""
def gate(rows, axes=('x','y','z'), orientations=('L','P'), origin=(0,0,0), sign=-1):
    if sign not in (-1,1) or len(set(axes))!=len(axes):raise ValueError('route policy')
    result={}
    for orientation in orientations:
        for axis in axes:
            j='xyz'.index(axis);target=list(origin);target[j]+=sign;target=tuple(target)
            keys=[(tuple(origin),target,axis,sign),(target,tuple(origin),axis,-sign)]
            matches=[]
            for a,b,k,s in keys:
                found=[r for r in rows if r['orientation']==orientation and tuple(r['from'])==a and tuple(r['to'])==b and r['axis']==k and r['sign']==s and r['real_input'] is True and r['contexts']==1 and r['host_error'] is None]
                if not found:raise ValueError(f'missing independent origin edge {orientation} {axis} {s}')
                matches.append(found[0])
            if matches[0]['edge']!=matches[1]['edge']:raise ValueError('edge identity differs')
            result[f'{orientation}/{axis}']=True
    return result
