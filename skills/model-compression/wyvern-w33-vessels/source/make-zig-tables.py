from pathlib import Path
import re,struct,hashlib
s=Path('upstream/numpy-ziggurat_constants.h').read_text()
k=[int(x,16)for x in re.findall(r'0x([0-9A-Fa-f]+)ULL',re.search(r'ki_double\[\]\s*=\s*\{([^}]+)\}',s).group(1))]
def tab(n):
 return [float(x)for x in re.findall(r'[-+]?\d+\.\d+(?:[eE][-+]?\d+)?',re.search(n+r'\[\]\s*=\s*\{([^}]+)\}',s).group(1))]
w=tab('wi_double');f=tab('fi_double');assert len(k)==len(w)==len(f)==256
out=struct.pack('<256Q256d256d',*k,*w,*f);Path('numpy-ziggurat-tables.bin').write_bytes(out);print(len(out),hashlib.sha256(out).hexdigest())
