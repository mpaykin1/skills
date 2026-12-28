# Violet V040: guarded hidden-fork v4 CPU candidate

**V040 stays NEEDS_REWORK. Not integrated into Violet8 or Sol R2, no native art/pixel PASS.** Previous source-only #438 root v2 candidate preserved; exact root v2 and geometric witness copied unchanged here as dependencies. User source profiles and art not included.

Remaining after root v2: most frequent sampled broad classes are branch-branch static (366/380/395) and branch-vine dynamic (2590/2794/3067 pair-phases). Direct parent branch-vine often follows a true surface socket and visible drape path. Removing or rerouting that visible strand would change its silhouette, source motion or anchor; this pass leaves such cases unresolved rather than hide or erase them.

## Real local geometry
Remove only contiguous prefix of an order1/2 branch proved fully inside its source parent (retained parent geometry if already trimmed). Three independent strict interior ray parities per actual Float32 source point, actual closed-prefix boundary disjoint, retained branch still intersects parent, new hidden cap nonadjacent self oracle. Preserve every original child center and actual vine socket/endSocket plus preceding source ring; no third-order leaf-bearing branch changes. Entire original vine and leaf position/grain/motion/index arrays bit exact. All retained static positions, grain, motion and source side faces exact.
 
V3 is REJECTED: 40 static/83 dynamic removals, but seed7 actual branch7/vine403 gained one unplanned pair in all six phases. Target oracle shows 12–14 genuine new cap contacts each phase, 0 retained-side contacts. Do not activate. V4 new-cap guard checks every potentially intersecting source vine's conservative swept AABB only as broadphase, then actual Float32 wind deformation on all six original phases and independent triangle witness. If any contact or uncertainty, reject cut and try earlier proven internal ring or preserve original. Unsafe target cut now rolled back: exact original22 branch steps, same 13 old allowed witnesses/no new unplanned per phase. No joint radius or artistic threshold changes.

Actual all3×6 compared to exact untouched root v2: 75 branches/81 only-hidden rings/1,802 hidden triangles; static583→574,588→581,621→603 (34 removed), self243→241,245→245,261→259 (4 removed), 55 dynamic phase-pairs removed and **zero new pair IDs or self spans**. Original terrain 84/0 each and all dynamic terrain unchanged. 4,032 child centers, 2,075 vine sockets +185 end sockets exact, all 3,024 order3 branches retained, vine/leaf arrays unchanged. 26 unsafe cap self choices and26 moving-vine choices rejected, no uncertain or detached proof. Cumulative root v2+branch v4 static605→574/625→581/654→603, self245→241/250→245/265→259. Full V040 still needs real geometry work. Source-only [receipt](SCOPED-RECEIPT.json), [pair delta](PAIR-DELTA.json), [target negative→positive witness](TARGET-PAIR-DIAGNOSTIC.json).

## Reproduce
Use exact #393 forest.js from user's repo ref aaca77595ea6868efc474cd48708222076f743aa, blob81c30f721bacc94547b860ce1ca34bf19960f3a3, copy as forest-R2.js. Authorised local Violet5 original is required, private donor file never published. Three r187 and three-mesh-bvh0.8.3 actual MIT upstream pin known in [upstream-package-pin](upstream-package-pin.json); original R2 dependency lock absent. V4 uses exact previous v2 root/witness code, keep source receipts. In isolated CPU workspace:
```sh
npm install --ignore-scripts --no-audit --no-fund
node extract-authorized-donors.cjs /private/Violet5-Atlas-Slim.html
mkdir -p evidence
# First use previous #438 exact v2 audit to produce evidence/root-trim-v2-all.json.
node classify-remaining.cjs
node diagnose-v3-negative-vine.cjs
node diagnose-v4-target-vine.cjs
node audit-branch-trim-v4-all.cjs
```
Only actual sampled three seeds and six phases verified. Future arbitrary seed, continuous motion, native macro/lighting/LOD/source geometry and full collision gates must pass before applying; never replace prior approved source. 
