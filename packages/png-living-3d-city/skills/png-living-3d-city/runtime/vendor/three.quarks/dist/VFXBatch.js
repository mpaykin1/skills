import { Mesh, Layers } from 'three';
/**
 * Enum representing the render modes for particles.
 */
export var RenderMode;
(function (RenderMode) {
    /**
     * Renders particles as billboards facing the camera.
     */
    RenderMode[RenderMode["BillBoard"] = 0] = "BillBoard";
    /**
     * Renders particles as billboards that stretches towards the direction the particle is moving to.
     */
    RenderMode[RenderMode["StretchedBillBoard"] = 1] = "StretchedBillBoard";
    /**
     * Renders particles as meshes.
     */
    RenderMode[RenderMode["Mesh"] = 2] = "Mesh";
    /**
     * Renders particles as trails.
     */
    RenderMode[RenderMode["Trail"] = 3] = "Trail";
    /**
     * Renders particles as horizontal billboards.
     */
    RenderMode[RenderMode["HorizontalBillBoard"] = 4] = "HorizontalBillBoard";
    /**
     * Renders particles as vertical billboards.
     */
    RenderMode[RenderMode["VerticalBillBoard"] = 5] = "VerticalBillBoard";
})(RenderMode || (RenderMode = {}));
/**
 * Base class for VFX batches.
 */
export class VFXBatch extends Mesh {
    type = 'VFXBatch';
    systems;
    settings;
    maxParticles;
    constructor(settings) {
        super();
        this.maxParticles = 1000;
        this.systems = new Set();
        const layers = new Layers();
        layers.mask = settings.layers.mask;
        const newMat = settings.material.clone();
        newMat.defines = {};
        Object.assign(newMat.defines, settings.material.defines);
        this.settings = {
            instancingGeometry: settings.instancingGeometry,
            renderMode: settings.renderMode,
            renderOrder: settings.renderOrder,
            material: newMat,
            uTileCount: settings.uTileCount,
            vTileCount: settings.vTileCount,
            blendTiles: settings.blendTiles,
            softParticles: settings.softParticles,
            softNearFade: settings.softNearFade,
            softFarFade: settings.softFarFade,
            layers: layers,
        };
        this.frustumCulled = false;
        this.renderOrder = this.settings.renderOrder;
    }
    addSystem(system) {
        this.systems.add(system);
    }
    removeSystem(system) {
        this.systems.delete(system);
    }
    applyDepthTexture(depthTexture) {
        const uniform = this.material.uniforms['depthTexture'];
        if (uniform) {
            if (uniform.value !== depthTexture) {
                uniform.value = depthTexture;
                this.material.needsUpdate = true;
            }
        }
    }
    getVisibleSystems() {
        return Array.from(this.systems).filter((system) => system.emitter.visible);
    }
    visibleSystems_ = [];
    /**
     * Same as {@link getVisibleSystems} but reuses an internal array to avoid a per-frame allocation.
     * The returned array is only valid until the next call.
     * @internal
     */
    collectVisibleSystems() {
        const result = this.visibleSystems_;
        result.length = 0;
        for (const system of this.systems) {
            if (system.emitter.visible)
                result.push(system);
        }
        return result;
    }
}
