from pathlib import Path
import re,base64,hashlib,json,sys
P=Path.cwd();mods={};code=[]
# Restricted local named-import modules only; no network or eval of outside source.
def module(path):
 path=path.resolve()
 if path in mods:return mods[path]
 s=path.read_text();imports=[]
 def imp(m):
  dep=module(path.parent/m[2]);items=[]
  for n in m[1].split(','):
   n=n.strip()
   if not n:continue
   t=n.split(' as ');items.append(t[0]+(':'+t[1] if len(t)>1 else ''))
  imports.append('const {'+','.join(items)+'}='+dep+';');return ''
 s=re.sub(r'^import\s*\{([^}]+)\}\s*from\s*[\'"]([^\'"]+)[\'"]\s*;?\s*$',imp,s,flags=re.M)
 if re.search(r'^import\s',s,re.M):raise ValueError('unsupported import '+str(path))
 ex=[]
 def exp(m):ex.append(m[2]);return m[1]+' '+m[2]
 s=re.sub(r'^export\s+(const|class|function|let)\s+([\w$]+)',exp,s,flags=re.M)
 def named(m):
  for x in m[1].split(','):ex.append(x.strip())
  return ''
 s=re.sub(r'^export\s*\{([^}]+)\}\s*;?\s*$',named,s,flags=re.M)
 if re.search(r'^export\s',s,re.M):raise ValueError('unsupported export '+str(path))
 name='__reefModule'+str(len(mods));mods[path]=name
 code.append('const '+name+'=(()=>{\n'+'\n'.join(imports)+'\n'+s+'\nreturn {'+','.join(ex)+'};\n})();')
 return name
module(P/'viewer.mjs')
T=Path(sys.argv[1]);three=T.read_bytes()
sha=lambda b:hashlib.sha256(b).hexdigest()
assert sha(three)=='170c6789f43217c96b3170f4b42fafe135de7f7cd48497a4218f9757ee1d49fa'
glb=(P/'whale-source-private.glb').read_bytes();assert sha(glb)=='21ff5247155de0b47c421246e8347912fa0c32d06757d6512595acf3dbd6a08e'
text=three+b'\n;globalThis.__REEF_OWNER_GLB="'+base64.b64encode(glb)+b'";\n'+('\n'.join(code)).encode()
(P/'viewer.js').write_bytes(text);(P/'bundle-receipt.json').write_text(json.dumps({'threeRevision':160,'threeSHA':sha(three),'ownerGLBSHA':sha(glb),'ownerGLBBytes':len(glb),'bundleBytes':len(text),'bundleSHA':sha(text),'localModules':len(mods),'moduleHashes':{str(p.relative_to(P)):sha(p.read_bytes())for p in mods}},indent=2))
print('bundle',len(text),len(mods),sha(text))
