"""Integration boundary used only by root's building overlay."""
from foliage_patch import modify_scene
def add_canopy(data,s,shell,module,once,D):
 name='graphics/hybrid-tree-foliage.mjs'
 if name in data:raise ValueError('Duplicate canopy module')
 data[name]=(D/'hybrid-tree-foliage.mjs').read_text(encoding='utf8')
 s=modify_scene(s)
 shell=module(shell,'begin','hybridFoliage',name,'../graphics/hybrid-tree-foliage.mjs')
 return data,s,shell
