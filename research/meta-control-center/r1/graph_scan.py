"""Incremental, nonexecuting dependency scan. Independent implementation.
Reference edges are not proof of execution; only explicit Markdown name citations.
Python AST imports are static; unresolved/dynamic links are reported.
"""
import argparse,ast,hashlib,json,re,os,subprocess
from pathlib import Path
MAX_FILE=1_000_000
MAX_FILES=6000
def sha(b):return hashlib.sha256(b).hexdigest()
def frontmatter(src):
 m=re.match(r'^---\s*\n(.*?)\n---',src,re.S)
 if not m:return None
 n=re.search(r'^name:\s*["\']?([a-zA-Z0-9_-]+)',m.group(1),re.M)
 return n.group(1) if n else None
def py_parse(src):
 a=ast.parse(src);out=[]
 for n in ast.walk(a):
  if isinstance(n,ast.Import):out.extend({'name':z.name,'kind':'python-import','line':n.lineno}for z in n.names)
  elif isinstance(n,ast.ImportFrom):out.append({'name':'.'*n.level+(n.module or ''),'kind':'python-import','line':n.lineno})
 return out
def scan(root,cache_path,outpath):
 root=Path(root).resolve();cache_path=Path(cache_path);old={}
 if cache_path.is_file():
  try:
   raw=json.loads(cache_path.read_text());old=raw.get('files',{}) if raw.get('schema')==2 and raw.get('rootHash')==sha(str(root).encode()) else {}
  except (ValueError,OSError):pass
 files={};read=parsed=reused=0;skipped=[];pending_js=[]
 for dirpath,dirs,names in os.walk(root,followlinks=False):
  dirs[:]=sorted(d for d in dirs if not d.startswith('.') and d not in {'node_modules','assets','vendor','__pycache__','readback','fresh'} and not (Path(dirpath)/d).is_symlink())
  for n in sorted(names):
   f=Path(dirpath)/n
   if not(n=='SKILL.md' or f.suffix in {'.py','.js','.mjs'}):continue
   if f.is_symlink():skipped.append({'file':str(f.relative_to(root)),'reason':'symlink'});continue
   if read>=MAX_FILES:raise ValueError('file cap exceeded')
   rel=f.relative_to(root).as_posix()
   if f.stat().st_size>MAX_FILE:skipped.append({'file':rel,'reason':'size'});continue
   b=f.read_bytes();read+=1;h=sha(b);prior=old.get(rel)
   if prior and prior.get('sha')==h:files[rel]=prior;reused+=1;continue
   parsed+=1
   try:
    s=b.decode('utf-8')
    if n=='SKILL.md':entry={'sha':h,'name':frontmatter(s),'tokens':sorted(set(re.findall(r'[a-z][a-z0-9]+(?:-[a-z0-9]+){1,}',s))),'kind':'skill'}
    elif f.suffix=='.py':entry={'sha':h,'imports':py_parse(s),'kind':'python'}
    else:entry={'sha':h,'kind':'pending-js'};pending_js.append({'path':str(f),'rel':rel})
   except (UnicodeError,SyntaxError) as e:entry={'sha':h,'kind':'unparsed','reason':type(e).__name__}
   files[rel]=entry
 if pending_js:
  helper=Path(__file__).resolve().with_name("js-parse.cjs")
  result=subprocess.run(["node","--experimental-vm-modules",str(helper)],input=json.dumps(pending_js),text=True,capture_output=True,timeout=120,check=True)
  for rel,x in json.loads(result.stdout).items():files[rel].update(x)
 # Keep only authoritative identity declared by actual SKILL frontmatter.
 nodes={};source={}
 for rel,x in sorted(files.items()):
  if x.get('kind')=='skill' and x.get('name'):
   name=x['name'];p=rel.split('/')
   # Published plugin cache path is package/version/skills/skill/SKILL.md.
   if name not in nodes:nodes[name]={'id':name,'name':name,'installedPackage':p[0],'installedVersion':p[1] if len(p)>3 else 'fixture','sourceSHA':x['sha'],'kind':'skill'};source[name]=x
 edges=[]
 for name,x in source.items():
  for target in x['tokens']:
   if target in nodes and target!=name:edges.append({'from':name,'to':target,'kind':'documented-reference'})
 imports=sum(len(x.get('imports',[]))for x in files.values() if x.get('kind')=='python')
 js_imports=sum(len(x.get('imports',[]))for x in files.values() if x.get('kind')=='javascript-module')
 # Resolve exact local module names only within the same installed package/version.
 group_of=lambda p: p.parts[:2] if root.name=="created-by-me-remote" else ()
 module_files={r for r,x in files.items() if x.get('kind') in {'python','javascript-module','javascript-script'}}
 by_suffix={}
 for rel in module_files:
  p=Path(rel);parts=p.parts;group=group_of(p)
  if p.suffix=='.py':
   for i in range(len(group),len(parts)):
    mod='.'.join(parts[i:-1]+(p.stem,));by_suffix.setdefault((group,mod),[]).append(rel)
 code_edges=set(); unresolved=0
 for rel in sorted(module_files):
  p=Path(rel);group=group_of(p);x=files[rel]
  for im in x.get('imports',[]):
   name=im['name'];cand=[]
   if x['kind']=='python':
    if name.startswith('.'):
     level=len(name)-len(name.lstrip('.'));parts=name[level:].split('.') if name[level:] else []
     base=p.parent
     for _ in range(level-1):base=base.parent
     target=base.joinpath(*parts)
     cand=[str(target)+'.py',str(target/'__init__.py')]
    else:cand=by_suffix.get((group,name),[])
   elif name.startswith('./') or name.startswith('../'):
    target=Path(os.path.normpath(str(p.parent/name)))
    cand=[str(target),str(target)+'.mjs',str(target)+'.js',str(target/'index.js'),str(target/'index.mjs')]
   c=sorted(set(y for y in cand if y in module_files and group_of(Path(y))==group))
   if len(c)==1 and c[0]!=rel:code_edges.add((rel,c[0],im['kind']))
   else:unresolved+=1
 code_nodes=sorted({n for e in code_edges for n in e[:2]})
 # For user-facing graph, no private path names or source contents.
 result={'schema':'meta-skill-graph/1','nodes':list(nodes.values()),'edges':edges,'stats':{'files':read,'parsed':parsed,'cacheReused':reused,'skipped':len(skipped),'unparsed':sum(x.get('kind')=='unparsed' for x in files.values()),'pythonStaticImports':imports,'javascriptStaticImports':js_imports,'localModuleEdges':len(code_edges),'unresolvedOrExternal':unresolved,'skills':len(nodes),'referenceEdges':len(edges)},'codeGraph':{'nodes':code_nodes,'edges':[{'from':a,'to':b,'kind':k} for a,b,k in sorted(code_edges)]},'scope':'installed-source references and statically parsed local imports; not runtime calls or full symbol resolution; live registry versions may differ'}
 tmp=cache_path.with_suffix('.tmp');tmp.parent.mkdir(parents=True,exist_ok=True);tmp.write_text(json.dumps({'schema':2,'rootHash':sha(str(root).encode()),'files':files},sort_keys=True));os.replace(tmp,cache_path)
 Path(outpath).write_text(json.dumps(result,ensure_ascii=False,separators=(',',':')))
 return result
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('root');p.add_argument('cache');p.add_argument('output');a=p.parse_args();print(json.dumps(scan(a.root,a.cache,a.output)['stats']))
