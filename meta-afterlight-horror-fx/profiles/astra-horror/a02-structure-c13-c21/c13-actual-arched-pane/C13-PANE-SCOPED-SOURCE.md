# C13 — one true 6mm arched city pane, scoped source candidate

**CPU_SCOPED_ONLY / C13 and C21 formal criteria remain NEEDS_REWORK.** No final game release,
no owner screenshot, no native/full artwork claim. This is a separate claim branch
lab/astra-a02-structure-c13-c21 from exact previous #432 triple diagnostic parent
7479192cded538ac01b8bb5bd957ecbbd9e1644c (parent tree 22f8373382577ed559c01255e8307f5e67cf6797).
Previous branch and main untouched. The claim A02-ASTRA-STRUCTURE-C13-C21 is independent
of active tram, roof, kiosk and already analyzed arcade.

Locked C13: visible thickness of glass/frame/stone/metal/steps/roof, actual bevels, no
decorative planes. C21 purposeful prop construction and real fittings remains open;
no arbitrary hinge or ornament added here. Exact authorized owner reference SHA256
b8a363e4e4673613ea9e7c4914e622356fceb1f63e0f38313eb14a179833d239; no raw media included.

## Concrete actual defect
Current original R18 prebatch city with independently validated C09/C10/C15/C30 active:
111 genuine source arched pane objects, including 97 opaque nonlit original planar
ShapeGeometry panes, 4 arched diagnostic-only old luminous negatives, 10 other pane/door
types and 23 protected full illuminated rooms. Of 25 nonlit front arched windows inspected,
5 have actual first-hit hero rays; three visibly exposed in original house199 front facade
(each 6/6 tested). No other original panes or active room glazing modified.

Chosen original house199 waterfront palace upper volume, facade0, central nonlit arched
pane x1.7934936285..2.5526900291 in actual local geometry, at original depth z=-.185 in facade.
Original "weathered cool opaque glass" material and original front plane retained EXACTLY;
the old geometry is 19 triangles / 21 open boundary edges / zero thickness. New solid is
6mm physical depth behind that old front plane, not a painted effect or material substitution.
Original glass is opaque/dark in this source; transmission/optical visual improvement is
explicitly NOT claimed by this pass.

Crucially, blindly extruding the original shape would produce real concealed overlaps with
stone: actual measured old planar area .756705324m2, visible aperture region .753432756m2,
hidden old overlap .003272568m2 (32.73cm2). The candidate uses actual old solid world cap
triangles of eight neighboring structural source meshes, all strictly invariant across the
6mm slab (same physical boundary on front/rear cap). Exact old 2D projected pane polygon
minus the real structural solid cap union gives the new actual visible contour. Only hidden
old overlap is removed. Shared contour edges split/cancel exactly; new front/back and
closed sides use source metric XY UV and actual face normals. Original material, transform,
structural stone, frame, and all 23 actual room geometries/radiance unchanged.
No new map, light, object, global tint, aperture opening, or copied outside asset.

## Actual geometry and aperture evidence
- Old plane 19 triangles, 21 open edges, volume0 -> new 152 triangles, 78 welded vertices,
  Euler2, positive .00452059696m3, no degenerates/open/nonmanifold/winding defects.
  Removed-face negative opens new solid. Independent Blender 4.3.2 zero-epsilon actual
  selected triangle BVH: zero nonadjacent self-pairs.
- New actual Float32 plan overlap area 7.62678e-8m2, only numerical boundary contact.
  Independent Python clipping against actual old structural exterior cap boundaries confirms
  7.62979e-8m2 and maximum actual residual intrusion depth 9.18075e-8m = .092um,
  under the declared 1um numeric boundary depth. No real slab-through-stone.
- 79 actual axial depth rays hit the new front/back at 6mm, old plane only one hit;
  original visible first surface unchanged. 21 actual bottom bearing rays against the
  original source masonry below opening: max gap 12.64nm, original plane gives no
  thickness/contact at interior slab depth. New closed pane sits on real stone, not floating.
- Actual selected visible aperture/source first-hit semantic ray mask on 73x73 grid:
  5329/5329 identical classifications, 4234 old and new first-visible-pane rays;
  zero difference, exact front hit positions. This is actual CPU geometry/visibility
  evidence, not native pixel equality or final inspector artwork.
- The exact source shape clipping changes hidden old contour and triangulation only; other
  source geometry/material/transforms and total object identity/count preserved.

## Protected old sources and real 23 illuminated rooms
All 21,230 other actual mesh geometry/material/transform entries byte-identical in same-instance
OFF/ON/reON; 21,231 original total mesh count, all 23 room records and roomDirect/color
baked source attributes exact. Actual repeated physical aperture wall probes on every
protected illuminated room: 138/138 clear interior plus 46/46 original surrounding
solid rays, exact masks, distances and original source records. No diagnostic-only old
luminous pane changed, no light-path or local window irradiance recalculation/tint.

Actual physical water input recomputation: 3,386,880 contact +32,768 incidence bytes
unchanged, original lamp, L12 physical path, light inventory, 9 material previews,
roof/cables, 758 rain paths/anchors exact. Original route551 unchanged, 0 conservative
AABB hits and .842758707494253m clearance; original .9m comfort FAIL retained.
These are actual prebatch source-domain measurements; native frozen masks, complete dynamic
Q05, physical iPhone, C13 macro/inspect and whole criteria remain OPEN.

## Reproduction
Place these source and test parts beside the exact prior fixture test-current-combined.mjs
and previous source modules from pinned original #432. Build:
1. python build-c13-pane-fixture.py
2. node test-c13-pane-inventory.mjs
3. node test-c13-pane.mjs
4. blender -b --factory-startup --python independent-c13-pane-self.py -- /tmp/C13-pane-shapes.json
5. python c13-pane-overlap-depth.py
Actual generated proof files in /tmp. Full old inventory losslessly gzip/base64 ASCII
(raw176518 bytes, raw SHA256 d7b00d3f9425a6c7c1dea4ed0378b0566401098e582a8e412bb07e7aa520c13d,
gzip SHA256 2026132d5321858173588b15d3ff06ce9807ec724487e963ff2ec91e1e60f4c1).
Final source module SHA256 2cd1a97cea18696c55774b31ad4854de533415a45c664fd8a5c1a8920d731511;
actual welded mesh SHA256 fd6576666cf59912de15102936131fee76153a0ed4cd4135b646a9befd86c73d.
No Chromium used in this bounded CPU source pass, no owner screenshot or whole criterion PASS.
