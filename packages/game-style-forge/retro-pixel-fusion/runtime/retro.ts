import * as THREE from 'three';
import {patchWithPS1, type PS1Opts} from '../vendor/ps1ify/src/ps1Material';

// Apply to an explicit material clone only. Original materials and animation state remain intact.
export function retroMaterial(source: THREE.MeshStandardMaterial, opts: PS1Opts): THREE.MeshStandardMaterial {
  if (!source.isMeshStandardMaterial || (source as THREE.MeshPhysicalMaterial).isMeshPhysicalMaterial)
    throw new Error('Use standard material only');
  if (!Number.isFinite(opts.snapWidth) || !Number.isFinite(opts.snapHeight) || opts.snapWidth<1 || opts.snapHeight<1 || opts.colorDepth<2 || opts.colorDepth>256 || (opts.fog && opts.fogFar<=opts.fogNear))
    throw new Error('Invalid retro settings');
  if (source.onBeforeCompile !== THREE.Material.prototype.onBeforeCompile)
    throw new Error('Custom shader must be integrated manually, not overwritten');
  const map=source.map;
  if (opts.affine && map && (map.channel!==0 || map.offset.lengthSq()!==0 || map.repeat.x!==1 || map.repeat.y!==1 || map.rotation!==0 || !map.matrixAutoUpdate))
    throw new Error('Affine mode requires identity UV0 mapping');
  const clone=source.clone();
  patchWithPS1(clone,{...opts});
  return clone;
}
export {type PS1Opts};
