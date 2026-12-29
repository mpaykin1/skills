#!/usr/bin/env python3
"""Fail-closed source-to-JS translator for selected pure scalar functions.
No evaluation, engine calls, reflection, external I/O, loops or user-defined calls.
"""
import argparse, ast, hashlib, json, re, textwrap
from pathlib import Path
NAME=re.compile(r'^[A-Za-z][A-Za-z0-9_]*$')
RESERVED={'Math','Number','Object','globalThis','window','document','eval','Function','arguments','constructor','prototype','__proto__','NaN','Infinity','return','export','let','const','var','function','if','else','for','while','switch','class','new','this','default','await','yield','import','delete','throw','try','catch','finally','true','false','null','undefined','break','continue','in','instanceof','typeof','void','super','with','debugger','do','enum','implements','interface','package','private','protected','public','static'}
FUN={'sqrt':('sqrt',1),'sin':('sin',1),'cos':('cos',1),'tan':('tan',1),'asin':('asin',1),'acos':('acos',1),'atan':('atan',1),'abs':('abs',1),'floor':('floor',1),'ceil':('ceil',1),'exp':('exp',1),'log':('log',1),'pow':('pow',2),'min':('min',2),'max':('max',2)}
OP={ast.Add:'+',ast.Sub:'-',ast.Mult:'*',ast.Div:'/'}
CMP={ast.Lt:'<',ast.LtE:'<=',ast.Gt:'>',ast.GtE:'>=',ast.Eq:'===',ast.NotEq:'!=='}
def check_name(n):
 if not NAME.fullmatch(n) or n in RESERVED:raise ValueError('unsupported identifier '+n)
 return n
def digest(b):return hashlib.sha256(b).hexdigest()
def gd_source(src,selector):
 cls,sep,method=selector.partition('.')
 if not sep:raise ValueError('select Class.function')
 check_name(cls);check_name(method)
 lines=src.expandtabs(4).splitlines()
 start=next((i for i,l in enumerate(lines) if re.fullmatch(r'class '+re.escape(cls)+r'\s*:\s*',l)),None)
 if start is None:raise ValueError('class not found')
 limit=next((i for i in range(start+1,len(lines)) if lines[i] and not lines[i][0].isspace() and not lines[i].startswith('#')),len(lines))
 pat=re.compile(r'^ +(?:static )?func '+re.escape(method)+r'\(([^()]*)\)(?:\s*->\s*float)?\s*:\s*$')
 found=next(((i,pat.match(lines[i])) for i in range(start+1,limit) if pat.match(lines[i])),None)
 if not found:raise ValueError('function not found')
 i,m=found;indent=len(lines[i])-len(lines[i].lstrip())
 stop=next((j for j in range(i+1,limit) if lines[j].strip() and not lines[j].lstrip().startswith('#') and len(lines[j])-len(lines[j].lstrip())<=indent),limit)
 args=[x.strip().removesuffix(': float').strip() for x in m[1].split(',') if x.strip()]
 for x in args:check_name(x)
 block=textwrap.dedent('\n'.join(lines[i+1:stop])).strip('\n');clean=[]
 for l in block.splitlines():
  l=l.rstrip().removesuffix(';')
  # Only initialized scalar local declarations; track them explicitly.
  l=re.sub(r'^(\s*)var\s+([A-Za-z][A-Za-z0-9_]*)\s*(?::\s*float\s*)?(?::=|=)',r'\1__declare_\2 =',l)
  clean.append(l)
 return args,'\n'.join(clean),'\n'.join(lines[i:stop])
def cs_source(src,selector):
 check_name(selector)
 pat=re.compile(r'\b(?:private|public|internal)?\s*static\s+float\s+'+re.escape(selector)+r'\s*\(([^()]*)\)\s*\{([^{}]*)\}',re.S)
 m=pat.search(src)
 if not m:raise ValueError('only flat static float functions supported')
 args=[]
 for a in m[1].split(','):
  if not a.strip():continue
  q=re.fullmatch(r'\s*float\s+([A-Za-z][A-Za-z0-9_]*)\s*',a)
  if not q:raise ValueError('float parameters only')
  args.append(check_name(q[1]))
 clean=[]
 for stmt in m[2].split(';'):
  stmt=stmt.strip()
  if not stmt:continue
  if '__' in stmt:raise ValueError('reserved identifier')
  stmt=re.sub(r'^float\s+([A-Za-z][A-Za-z0-9_]*)\s*=',r'__declare_\1 =',stmt)
  stmt=re.sub(r'(?<![\w.])(\d+(?:\.\d+)?(?:[eE][-+]?\d+)?)[fF]\b',r'__f32_literal(\1)',stmt)
  clean.append(stmt)
 return args,'\n'.join(clean),m[0]
class Compile:
 def __init__(self,mode,args):
  self.mode=mode;self.scalar='f32' if mode=='cs' else 'f64';self.env={x:self.scalar for x in args}
  if len(self.env)!=len(args):raise ValueError('duplicate args')
 def expr(self,n):
  if isinstance(n,ast.Constant) and type(n.value) in (int,float):
   if isinstance(n.value,int):
    if abs(n.value)>16777216:raise ValueError('integer constant outside precise subset')
    return str(n.value),'int'
   if self.mode=='cs':raise ValueError('C# decimal literals need f suffix')
   return repr(n.value),'f64'
  if isinstance(n,ast.Name):
   if n.id=='PI' and self.mode=='gd':return 'Math.PI','f64'
   if n.id not in self.env:raise ValueError('unbound identifier '+n.id)
   return n.id,self.env[n.id]
  if isinstance(n,ast.UnaryOp) and type(n.op) in (ast.UAdd,ast.USub):
   e,t=self.expr(n.operand)
   if t=='bool':raise ValueError('numeric operand required')
   x='('+('+' if isinstance(n.op,ast.UAdd) else '-')+e+')'
   return ('Math.fround('+x+')' if t=='f32' else x),t
  if isinstance(n,ast.BinOp) and type(n.op) in OP:
   a,ta=self.expr(n.left);b,tb=self.expr(n.right)
   if 'bool' in (ta,tb):raise ValueError('numeric operand required')
   if ta==tb=='int':raise ValueError('integer-only arithmetic excluded (division/overflow semantics)')
   t=self.scalar;x='('+a+OP[type(n.op)]+b+')'
   return ('Math.fround('+x+')' if t=='f32' else x),t
  if isinstance(n,ast.Compare) and len(n.ops)==1 and type(n.ops[0]) in CMP:
   a,ta=self.expr(n.left);b,tb=self.expr(n.comparators[0])
   if 'bool' in (ta,tb):raise ValueError('numeric comparison required')
   return '('+a+CMP[type(n.ops[0])]+b+')','bool'
  if isinstance(n,ast.Call) and isinstance(n.func,ast.Name) and not n.keywords:
   name=n.func.id
   if name=='__f32_literal' and self.mode=='cs' and len(n.args)==1 and isinstance(n.args[0],ast.Constant) and type(n.args[0].value) in (int,float):return 'Math.fround('+repr(n.args[0].value)+')','f32'
   if self.mode!='gd' or name not in FUN or len(n.args)!=FUN[name][1]:raise ValueError('unsupported call '+name)
   args=[self.expr(x) for x in n.args]
   if any(t=='bool' for _,t in args):raise ValueError('numeric function input')
   return 'Math.'+FUN[name][0]+'('+','.join(e for e,_ in args)+')','f64'
  raise ValueError('unsupported expression '+type(n).__name__)
 def block(self,body,depth=1):
  out=[];terminal=False;pad='  '*depth
  for n in body:
   if terminal:raise ValueError('unreachable statement')
   if isinstance(n,ast.Return) and n.value is not None:
    v,t=self.expr(n.value)
    if t=='bool':raise ValueError('scalar return required')
    out.append(pad+'return '+('Math.fround('+v+')' if self.mode=='cs' else v)+';');terminal=True
   elif isinstance(n,ast.Assign) and len(n.targets)==1 and isinstance(n.targets[0],ast.Name):
    k=n.targets[0].id;isnew=k.startswith('__declare_')
    if isnew:k=k.removeprefix('__declare_');check_name(k)
    v,t=self.expr(n.value)
    if t=='bool' or (isnew and (depth!=1 or k in self.env)) or (not isnew and k not in self.env):raise ValueError('unsupported assignment '+k)
    if t=='int' and self.mode=='gd':raise ValueError('integer inference excluded')
    if isnew:self.env[k]=self.scalar
    out.append(pad+('let ' if isnew else '')+k+' = '+('Math.fround('+v+')' if self.mode=='cs' else v)+';')
   elif isinstance(n,ast.AugAssign) and isinstance(n.target,ast.Name) and n.target.id in self.env and type(n.op) in OP:
    k=n.target.id;v,t=self.expr(ast.BinOp(left=ast.Name(id=k),op=n.op,right=n.value));out.append(pad+k+' = '+v+';')
   elif isinstance(n,ast.If) and self.mode=='gd':
    cond,t=self.expr(n.test)
    if t!='bool':raise ValueError('condition must be boolean')
    a,ta=self.block(n.body,depth+1);b,tb=self.block(n.orelse,depth+1) if n.orelse else ([],False)
    out.append(pad+'if ('+cond+') {');out.extend(a);out.append(pad+'}')
    if b:out.append(pad+'else {');out.extend(b);out.append(pad+'}')
    terminal=ta and tb
   else:raise ValueError('unsupported statement '+type(n).__name__)
  return out,terminal
def translate(mode,src,selector,alias):
 check_name(alias);args,body,extract=(gd_source if mode=='gd' else cs_source)(src,selector)
 if '__' in extract:raise ValueError('reserved identifier')
 tree=ast.parse(body)
 if len(list(ast.walk(tree)))>1000:raise ValueError('function too complex')
 c=Compile(mode,args);lines,done=c.block(tree.body)
 if not done:raise ValueError('all paths must return')
 out=['export function '+alias+'('+','.join(args)+') {', '  if (!['+','.join(args)+'].every(Number.isFinite)) throw new TypeError("finite scalar arguments required");']
 if mode=='cs':out.extend('  '+a+' = Math.fround('+a+');' for a in args)
 out+=lines+['}']
 return '\n'.join(out),extract
def main():
 p=argparse.ArgumentParser();p.add_argument('source',type=Path);p.add_argument('--lang',choices=['gd','cs'],required=True);p.add_argument('--select',action='append',required=True,help='Class.method=alias (gd), Method=alias (cs)');p.add_argument('--source-url',required=True);p.add_argument('--revision',required=True);p.add_argument('--notice',type=Path,action='append',required=True);p.add_argument('--out',type=Path,required=True);a=p.parse_args()
 if not re.fullmatch('[a-f0-9]{40,64}',a.revision):raise ValueError('immutable commit required')
 raw=a.source.read_bytes()
 if len(raw)>2**20:raise ValueError('source size limit')
 src=raw.decode('utf-8-sig');results=[];meta=[];names=set()
 for item in a.select:
  sel,sep,alias=item.partition('=')
  if not sep or alias in names:raise ValueError('unique alias required')
  js,extract=translate(a.lang,src,sel,alias);results.append(js);names.add(alias);meta.append(dict(selector=sel,alias=alias,extract_sha256=digest(extract.encode())))
 notices=[x.read_text() for x in a.notice]
 if not all(x.strip() and '*/' not in x for x in notices):raise ValueError('license notice missing or unsafe to embed')
 if a.out.exists():raise ValueError('output exists')
 a.out.mkdir(parents=True)
 (a.out/'scalar.mjs').write_text('/* Source: '+a.source_url.replace('*/','')+' @ '+a.revision+'\n'+ '\n\n'.join(notices)+'\n*/\n'+'\n\n'.join(results)+'\n')
 (a.out/'source.json').write_text(json.dumps(dict(source=a.source_url,revision=a.revision,source_sha256=digest(raw),language=a.lang,functions=meta,status='candidate; source license and parity review needed'),indent=2))
if __name__=='__main__':main()
