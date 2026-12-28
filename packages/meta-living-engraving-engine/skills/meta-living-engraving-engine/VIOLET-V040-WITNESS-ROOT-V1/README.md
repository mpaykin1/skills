# Violet V040: robust geometric witness + hidden-root CPU candidate

**V040 stays NEEDS_REWORK. This is not an accepted forest or an integrated Violet world.** Preserve #393 original source/results and the delivered Violet8 unchanged. The exact source package is code, numerical receipt and pair IDs only; no private owner data, profiles, art, images or HTML.

## Actual pinned open source
three-mesh-bvh 0.8.3, official MIT upstream commit 8f642cb8a01ead8ac679209f402d89a6fbb81b09, ExtendedTriangle source blob 55e28ba9b48d75f9daf5fee0038fb0429e6511e4. Actual npm tarball integrity in upstream-package-pin.json; official source explicitly returns the (0,0,0) output line for coplanar intersections. #393 itself did not contain package.json/lock at expected original directories; do not represent this test as a proven original dependency pin. Used local real Three.js r187. The bounded actual R2 baseline reproduced all published counts exactly.

Never use the coplanar line placeholders as contact locations. Robust witness computes a full actual overlap polygon by projection and convex clipping, or a noncoplanar intersection segment via actual plane sections; translated positive/negative/mixed, axes, large translations, separate planes, degeneracy and legitimate origin tests passed. Require ALL intersection witnesses within the original intended convex joint envelope; no radius widening. Degenerate/unresolved witness fails closed. The robust R2 audit independently validates upstream positive callbacks; it does not claim an exhaustive independent false-negative BVH oracle.

**Important negative result:** 403,160 source R2 upstream positive callbacks on the 3 original seeds × 6 vine phases were actual noncoplanar witnesses. No coplanar, unresolved or no-contact cases in this actual audit. Every previous original count remains identical. The upstream bug exists but does NOT explain R2's sampled real overlaps.

## Real source geometry cluster, optional CPU preparation only
Each source root originally begins inside the same trunk, causing real sibling-root overlaps. Trim ONLY the contiguous prefix of actual Float32 source root rings whose every vertex passes three independent strict BVH interior rays, whose closed prefix (including new cut cap) has no actual triangle crossing of the existing trunk boundary, and whose retained original root still has actual trunk contact. No visible-facing source rings, branches, roots, leaf data, ground endpoints or shader inputs deleted or changed. Copy all retained source position/grain/motion arrays and side indices exactly; isolated new cap is inside trunk. Scan every new cap against all non-index-adjacent actual source triangles, fail closed on uncertainty or new overlap, otherwise try earlier already-proven internal ring or preserve whole root. No hidden arbitrary gap or threshold change.

V1 is explicitly REJECTED: static605→582, but new start caps introduced nine new self-hit spans (net245→252). Keep negative v1 source only as warning, **never activate**. V2 actual three-seed proof: static605→583,625→588,654→621 (92 real root-root pairs removed), self245→243,250→245,265→261 (11 spans removed), 4 dynamic root-vine phase pairs removed. Zero added pair IDs or self spans, original 84 static terrain contacts/0 unplanned each and all dynamic terrain outcomes unchanged. 66 roots, 284 confirmed hidden rings, 7,384 internal triangles removed. All retained arrays exact, 67 unsafe cap choices rejected. [SCOPED-RECEIPT](SCOPED-RECEIPT.json), [PAIR-DELTA](PAIR-DELTA.json).

This is not the complete collision solution: source still has hundreds of other actual intersections, notably branch/fork/vine routes and trunk self-contact. No final renderer/art or full arbitrary-seed guarantee. Before any integration, native matched geometry/material/close/multi-view tests (normals on new hidden cap may differ), all original criteria and complete collision/contact/LOD/animation gates must pass. Preserve old source/receipt; do not distribute GNM/other asset data.

## Reproduction
Use exact authorized old Violet5 HTML locally; exact #393 forest.js must be retrieved from owner's repo ref aaca77595ea6868efc474cd48708222076f743aa, path packages/meta-living-engraving-engine/skills/meta-living-engraving-engine/reference/sol-violet-05-r2/forest.js, blob 81c30f721bacc94547b860ce1ca34bf19960f3a3. Store a copy locally named forest-R2.js; do not edit. Dependency source is MIT, install only the pinned packages without scripts in your isolated CPU workspace. Keep donor-profiles-private.json and evidence locally, never publish private model data.
```sh
npm install --ignore-scripts --no-audit --no-fund
git hash-object forest-R2.js
node extract-authorized-donors.cjs /private/Violet5-Atlas-Slim.html
mkdir -p evidence
node test-triangle-contact-witness.cjs
node audit-robust-all-R2-083.cjs
V_TRIM=0 node audit-root-trim-pairs-all.cjs
V_TRIM=1 node audit-root-trim-pairs-all.cjs
```
