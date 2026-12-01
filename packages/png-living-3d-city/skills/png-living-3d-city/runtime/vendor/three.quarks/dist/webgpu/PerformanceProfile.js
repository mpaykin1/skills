/**
 * Heuristic mobile detection used by `target: 'auto'`.
 */
export function isLikelyMobileDevice() {
    if (typeof navigator === 'undefined')
        return false;
    const nav = navigator;
    if (nav.userAgentData && typeof nav.userAgentData.mobile === 'boolean') {
        return nav.userAgentData.mobile;
    }
    const ua = nav.userAgent || '';
    if (/Android|iPhone|iPad|iPod|Mobile|Silk|Kindle|Opera Mini/i.test(ua))
        return true;
    // iPadOS reports itself as a Mac – detect it through touch support
    return /Macintosh/.test(ua) && typeof nav.maxTouchPoints === 'number' && nav.maxTouchPoints > 1;
}
/**
 * Builds the performance profile for a target, applying explicit overrides.
 */
export function createPerformanceProfile(options = {}) {
    const requested = options.target ?? 'desktop';
    const target = requested === 'auto' ? (isLikelyMobileDevice() ? 'mobile' : 'desktop') : requested;
    const defaults = target === 'mobile'
        ? {
            target,
            softParticles: false,
            frameBlending: true,
            fastColorDecode: true,
            halfFloat: false,
            colorSpaceMode: 'webgl-compatible',
            initialSpriteCapacity: 256,
            initialTrailCapacity: 4096,
        }
        : {
            target,
            softParticles: true,
            frameBlending: true,
            fastColorDecode: false,
            halfFloat: false,
            colorSpaceMode: 'webgl-compatible',
            initialSpriteCapacity: 1000,
            initialTrailCapacity: 10000,
        };
    const { target: _ignored, ...overrides } = options;
    const profile = { ...defaults };
    for (const key of Object.keys(overrides)) {
        if (overrides[key] !== undefined)
            profile[key] = overrides[key];
    }
    return profile;
}
/**
 * Recommended `WebGPURenderer` construction parameters and pixel ratio for a profile.
 *
 * Particles are fill-rate bound (large, overlapping, blended quads), so the drawing-buffer
 * resolution is the single most effective lever on high-DPI phones: rendering a 3x DPR screen at
 * 1.5x shades 4x fewer fragments.
 */
export function getRecommendedRendererSettings(profile, devicePixelRatio = typeof window !== 'undefined' ? window.devicePixelRatio : 1) {
    if (profile.target === 'mobile') {
        return {
            pixelRatio: Math.min(devicePixelRatio, 1.5),
            parameters: { antialias: false, powerPreference: 'low-power' },
        };
    }
    return {
        pixelRatio: Math.min(devicePixelRatio, 2),
        parameters: { antialias: true, powerPreference: 'high-performance' },
    };
}
