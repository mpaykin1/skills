/**
 * Enum representing the emitter modes for particles.
 */
export var EmitterMode;
(function (EmitterMode) {
    /**
     * Emit particles randomly over the specified duration.
     */
    EmitterMode[EmitterMode["Random"] = 0] = "Random";
    /**
     * Emit particles in a continuous loop.
     */
    EmitterMode[EmitterMode["Loop"] = 1] = "Loop";
    /**
     * Emit particles back and forth in a ping-pong manner.
     */
    EmitterMode[EmitterMode["PingPong"] = 2] = "PingPong";
    /**
     * Emit particles in bursts.
     */
    EmitterMode[EmitterMode["Burst"] = 3] = "Burst";
})(EmitterMode || (EmitterMode = {}));
export function getValueFromEmitterMode(mode, currentValue, spread, emissionState) {
    let u;
    if (EmitterMode.Random === mode) {
        currentValue = Math.random();
    }
    else if (EmitterMode.Burst === mode && emissionState.isBursting) {
        currentValue = emissionState.burstParticleIndex / emissionState.burstParticleCount;
    }
    if (spread > 0) {
        u = Math.floor(currentValue / spread) * spread;
    }
    else {
        u = currentValue;
    }
    switch (mode) {
        case EmitterMode.Loop:
            u = u % 1;
            break;
        case EmitterMode.PingPong:
            u = Math.abs((u % 2) - 1);
            break;
    }
    return u;
}
