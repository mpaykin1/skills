"""Rebuild derived geometry caches from the original renderer sources.
Run from any directory. Does not change art, characters, animation or HTML.
Requires numpy, scipy, numba, pillow (original renderer imports).
"""
from pathlib import Path
import runpy
import numpy as np
from unittest.mock import patch

root = Path(__file__).resolve().parent / 'skills/cinematic-2d-worlds/art-direction'
# Original NOIR module defines geometry before rendering. No image regeneration.
scene = runpy.run_path(str(root / 'render.py'), run_name='geometry_only')
np.savez_compressed(root / 'scene.npz', boxes=scene['boxes'],
                    lights=scene['lights'], cam=np.array([-.25, 2.25, 10.]))
# AFTERGLOW's original bake_art defines its extended geometry before render.
# Execute exactly that prefix, avoiding costly rasterization.
source = root / 'afterglow/bake_art.py'
text = source.read_text(encoding='utf-8')
marker = '\n@njit(parallel=True,cache=False,fastmath=True)\ndef render'
if text.count(marker) != 1:
    raise RuntimeError('Original source boundary changed; inspect before rebuilding.')
import sys
sys.path.insert(0, str(source.parent))
namespace = {'__file__': str(source), '__name__': 'geometry_only'}
exec(compile(text.split(marker, 1)[0], str(source), 'exec'), namespace)
np.savez_compressed(source.parent / 'art-scene.npz', boxes=namespace['bs'],
                    lights=namespace['lights'], cam=namespace['cam'])
print('Geometry caches rebuilt; original archive byte equality not asserted.')
