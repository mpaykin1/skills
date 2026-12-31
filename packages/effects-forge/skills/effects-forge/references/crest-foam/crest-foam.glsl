// Source-independent optical crest signal. Feed the existing solver's bilinear signed height
// and gradient; do not sample again, create another pass, or change simulation/alpha.
float metaWaveCrestFoam(float signedHeight, vec2 heightGradient, float support) {
    return .48 * smoothstep(.0008,.005,signedHeight)
      * smoothstep(.003,.027,length(heightGradient)) * clamp(support,0.,1.);
}
