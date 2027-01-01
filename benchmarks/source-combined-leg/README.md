# Combined local planted roll and sagittal knee correction

Independent local source deformation. Given prevalidated rest vertices,
normals, foot collar and knee shape coefficients and derivatives, this
adds a bounded knee displacement to the same rest-space foot roll, not to
an already rotated coordinate. The analytic inverse-transpose Jacobian
updates the normal of the combined map. The support offset is computed only
from actual planted foot samples. Original attributes must be restored
exactly when bypassed.

The knee shape coefficient is not a blend weight: the default bounded
maximum is 1.05 to accommodate a short, explicitly validated affine
transition. The evaluated point displacement is bounded by that maximum
times the supplied amplitude. Never treat this as full-body IK, gait,
swept collision, joint limits, or dynamics. Use source-specific
topological isolation, sampled actual geometry constraints, independent
BVH nonneighbor contacts and native position/normal return checks before
deployment. Retain full source and old geometry; do not generalize limits
without testing the actual mesh. Physical device performance is separate.

Run `node test-combined-leg.mjs`: 51 synthetic phase/amplitude
combinations, finite-difference tangent orthogonality, exact support,
input preservation and six malformed cases.
