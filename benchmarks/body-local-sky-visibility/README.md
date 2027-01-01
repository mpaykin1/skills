# Body-local directional sky visibility

A bounded, independently authored CPU method for stable architectural groups.
The directional idea is related to earlier directional visibility cache research,
but this is not VCTRenderer code, voxel cone tracing, Brixelizer, Kajiya, or GI.
Blender BVH is used as a separate offline authoring tool. Keep source geometry,
normals, group transforms, UVs and all protected material regions unchanged.

Sample 48 cosine-hemisphere rays. Two normalized bytes store weighted near
isotropic occlusion and the same occlusion normalized against an explicit
body-local upper-sky gradient. Only stable groups are evaluated; all other
groups produce zeros. The visibility signal is bound to the source mesh and
must only attenuate indirect diffuse (never the direct or emissive terms).
It is not a physical sky model or a substitute for dynamic world-space AO.
Do not assume native real-time FPS from a CPU bake.

Run `blender -b --factory-startup --python test_sky_visibility.py`.
The independent plane/corner fixture detects directionality, exact protected
vertices and independent moving groups, deterministic replay and malformed
inputs. Use separate native exact OFF, ON, isotropic control and reON
comparisons before integrating with an authorized asset.
