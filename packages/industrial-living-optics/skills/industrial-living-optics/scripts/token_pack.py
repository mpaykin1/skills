"""Lossless token dictionary for embedded JS/source strings. No evaluation."""
import collections,re
TOKEN=re.compile(r'[A-Za-z_$][A-Za-z0-9_$]{5,}')
RESERVED=re.compile('[\ue000-\ue1ff]')
def pack_tokens(texts, limit=512):
    assert 0<=limit<=512 and all(isinstance(x,str) for x in texts)
    if any(RESERVED.search(x) for x in texts):raise ValueError('reserved token codepoint in input')
    counts=collections.Counter(w for s in texts for w in TOKEN.findall(s))
    ordered=sorted(counts,key=lambda w:(-(len(w)-3)*counts[w]+len(w)+3,w))
    dictionary=[w for w in ordered if (len(w)-3)*counts[w]-len(w)-3>80][:limit]
    lookup={w:chr(0xe000+i) for i,w in enumerate(dictionary)}
    result=[TOKEN.sub(lambda m:lookup.get(m[0],m[0]),s) for s in texts]
    assert restore_tokens(result,dictionary)==list(texts)
    return result,dictionary

def restore_tokens(texts,dictionary):
    if len(dictionary)>512 or len(set(dictionary))!=len(dictionary) or any(not isinstance(x,str) or not TOKEN.fullmatch(x) or RESERVED.search(x) for x in dictionary):
        raise ValueError('invalid token dictionary')
    def restore(m):
        i=ord(m[0])-0xe000
        if i>=len(dictionary):raise ValueError('invalid token index')
        return dictionary[i]
    return [RESERVED.sub(restore,x) for x in texts]

if __name__=='__main__':
    a=['function position(){return position.addScaledVector(material.position, 3);} // снег\n'*50,'const position=undefined; console.log("position функция",position);\n'*40]
    b,d=pack_tokens(a);assert restore_tokens(b,d)==a
    assert len(''.join(b).encode())+sum(len(x.encode()) for x in d)<len(''.join(a).encode())
    rejects=0
    for fn in [lambda:pack_tokens(['x\ue000']),lambda:restore_tokens(['\ue002'],['function']),lambda:restore_tokens(['\ue000'],['\ue000']),lambda:restore_tokens(['\ue000'],['function','function'])]:
        try:fn()
        except ValueError:rejects+=1
    assert rejects==4
    print('PASS exact token transform and 4 negative inputs, dictionary',len(d))
