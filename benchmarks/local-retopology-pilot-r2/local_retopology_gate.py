"""Separate shape pilot from safe production seam/skin transfer."""
def gate(result,limits):
    shape=result['shape'];top=shape['candidateTopology']
    fitting=(
        all(shape[k]['p95']<=limits['twoWaySurfaceP95Max'] and shape[k]['max']<=limits['twoWaySurfaceMax'] for k in ('sourceToCandidateSurface','candidateToSourceSurface'))
        and all(shape[k]['p95']<=limits['boundaryP95Max'] and shape[k]['max']<=limits['boundaryMax'] for k in ('sourceToCandidateBoundary','candidateToSourceBoundary'))
        and top['nonmanifoldEdges']==limits['candidateNonmanifoldEdges']
        and top['boundaryLoops']==limits['candidateBoundaryLoops']
        and top['boundaryNonDegree2']==0 and top['euler']==limits['candidateEuler'])
    reasons=[]
    if not fitting:reasons.append('shape_or_topology')
    if result.get('guideRelease')!=0:reasons.append('guide_released_or_unknown')
    if result.get('exactBoundaryMapping') is not True:reasons.append('original_seam_mapping_not_proved')
    if result.get('attributesAndSkinExact') is not True:reasons.append('uv_material_skin_not_proved')
    if result.get('actualMotionContactPass') is not True:reasons.append('source_motion_contact_not_proved')
    if result.get('visibleQualityPass') is not True:reasons.append('native_visual_parity_not_proved')
    return {'surfacePilotPass':fitting,'productionPass':not reasons,'reasons':reasons}
