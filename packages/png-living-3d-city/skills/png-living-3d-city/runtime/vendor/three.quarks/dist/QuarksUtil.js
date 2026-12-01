export class QuarksUtil {
    /**
     * Run a function on all particle emitters in the object and the object's children.
     * @param obj
     * @param func
     */
    static runOnAllParticleEmitters(obj, func) {
        obj.traverse((child) => {
            if (child.type === 'ParticleEmitter') {
                func(child);
            }
        });
        if (obj.type === 'ParticleEmitter') {
            func(obj);
        }
    }
    /**
     * Add all particle systems in the object and the object's children to the batch renderer.
     * @param obj
     * @param batchRenderer
     */
    static addToBatchRenderer(obj, batchRenderer) {
        QuarksUtil.runOnAllParticleEmitters(obj, (ps) => {
            batchRenderer.addSystem(ps.system);
        });
    }
    /**
     * Start playing all particle systems in the object and the object's children.
     * @param obj
     */
    static play(obj) {
        QuarksUtil.runOnAllParticleEmitters(obj, (ps) => {
            ps.system.play();
        });
    }
    /**
     * Stop all particle systems in the object and the object's children.
     * this call will clear all existing particles.
     * @param obj
     */
    static stop(obj) {
        QuarksUtil.runOnAllParticleEmitters(obj, (ps) => {
            ps.system.stop();
        });
    }
    static setAutoDestroy(obj, value) {
        QuarksUtil.runOnAllParticleEmitters(obj, (ps) => {
            ps.system.autoDestroy = value;
        });
    }
    /**
     * Stop emit new particles from all particle systems and
     * keep simulating the existing particles in the object and the object's children.
     * @param obj
     */
    static endEmit(obj) {
        QuarksUtil.runOnAllParticleEmitters(obj, (ps) => {
            ps.system.endEmit();
        });
    }
    /**
     * Restart all particle systems in the object and the object's children.
     * @param obj
     */
    static restart(obj) {
        QuarksUtil.runOnAllParticleEmitters(obj, (ps) => {
            ps.system.restart();
        });
    }
    /**
     * Pause the simulation of all particle systems in the object and the object's children.
     * @param obj
     */
    static pause(obj) {
        QuarksUtil.runOnAllParticleEmitters(obj, (ps) => {
            ps.system.pause();
        });
    }
}
