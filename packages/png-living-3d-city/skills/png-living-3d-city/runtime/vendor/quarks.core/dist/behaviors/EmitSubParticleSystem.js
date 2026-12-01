import { Matrix4, Quaternion, Vector3 } from '../math';
import { ONE_VEC3, Z_VEC3 } from '../util/MathUtil';
export var SubParticleEmitMode;
(function (SubParticleEmitMode) {
    SubParticleEmitMode[SubParticleEmitMode["Death"] = 0] = "Death";
    SubParticleEmitMode[SubParticleEmitMode["Birth"] = 1] = "Birth";
    SubParticleEmitMode[SubParticleEmitMode["Frame"] = 2] = "Frame";
})(SubParticleEmitMode || (SubParticleEmitMode = {}));
/**
 * Emit a sub particle system from particles.
 */
export class EmitSubParticleSystem {
    particleSystem;
    useVelocityAsBasis;
    subParticleSystem;
    mode;
    emitProbability;
    type = 'EmitSubParticleSystem';
    //private matrix_ = new Matrix4();
    q_ = new Quaternion();
    v_ = new Vector3();
    v2_ = new Vector3();
    subEmissions = new Array();
    constructor(particleSystem, useVelocityAsBasis, subParticleSystem, mode = SubParticleEmitMode.Frame, emitProbability = 1) {
        this.particleSystem = particleSystem;
        this.useVelocityAsBasis = useVelocityAsBasis;
        this.subParticleSystem = subParticleSystem;
        this.mode = mode;
        this.emitProbability = emitProbability;
        if (this.subParticleSystem && this.subParticleSystem.system) {
            this.subParticleSystem.system.onlyUsedByOther = true;
        }
    }
    initialize(particle) {
        /*particle.emissionState = {
            burstIndex: 0,
            burstWaveIndex: 0,
            time: 0,
            waitEmiting: 0,
            matrix: new Matrix4(),
        } as EmissionState;*/
    }
    update(particle, delta) {
        if (this.mode === SubParticleEmitMode.Frame) {
            this.emit(particle, delta);
        }
        else if (this.mode === SubParticleEmitMode.Birth && particle.age === 0) {
            this.emit(particle, delta);
        }
        else if (this.mode === SubParticleEmitMode.Death && particle.age + delta >= particle.life) {
            this.emit(particle, delta);
        }
    }
    emit(particle, delta) {
        if (!this.subParticleSystem)
            return;
        if (Math.random() > this.emitProbability) {
            return;
        }
        const m = new Matrix4();
        this.setMatrixFromParticle(m, particle);
        this.subEmissions.push({
            burstParticleCount: 0,
            burstParticleIndex: 0,
            isBursting: false,
            burstIndex: 0,
            burstWaveIndex: 0,
            time: 0,
            waitEmiting: 0,
            matrix: m,
            travelDistance: 0,
            particle: particle,
        });
        //(this.subParticleSystem.system as ParticleSystem).emit(delta, particle.emissionState, m);
    }
    frameUpdate(delta) {
        if (!this.subParticleSystem)
            return;
        for (let i = 0; i < this.subEmissions.length; i++) {
            if (this.subEmissions[i].time >= this.subParticleSystem.system.duration) {
                this.subEmissions[i] = this.subEmissions[this.subEmissions.length - 1];
                this.subEmissions.length = this.subEmissions.length - 1;
                i--;
            }
            else {
                const subEmissionState = this.subEmissions[i];
                if (subEmissionState.particle && subEmissionState.particle.age < subEmissionState.particle.life) {
                    this.setMatrixFromParticle(subEmissionState.matrix, subEmissionState.particle);
                }
                else {
                    subEmissionState.particle = undefined;
                }
                this.subParticleSystem.system.emit(delta, subEmissionState, subEmissionState.matrix);
            }
        }
    }
    toJSON() {
        return {
            type: this.type,
            subParticleSystem: this.subParticleSystem ? this.subParticleSystem.uuid : '',
            useVelocityAsBasis: this.useVelocityAsBasis,
            mode: this.mode,
            emitProbability: this.emitProbability,
        };
    }
    static fromJSON(json, particleSystem) {
        return new EmitSubParticleSystem(particleSystem, json.useVelocityAsBasis, json.subParticleSystem, json.mode, json.emitProbability);
    }
    clone() {
        return new EmitSubParticleSystem(this.particleSystem, this.useVelocityAsBasis, this.subParticleSystem, this.mode, this.emitProbability);
    }
    reset() { }
    setMatrixFromParticle(m, particle) {
        let rotation;
        if (particle.rotation === undefined || this.useVelocityAsBasis) {
            if (particle.velocity.x === 0 &&
                particle.velocity.y === 0 &&
                (particle.velocity.z === 1 || particle.velocity.z === 0)) {
                m.set(1, 0, 0, particle.position.x, 0, 1, 0, particle.position.y, 0, 0, 1, particle.position.z, 0, 0, 0, 1);
            }
            else {
                this.v_.copy(Z_VEC3).cross(particle.velocity);
                this.v2_.copy(particle.velocity).cross(this.v_);
                const len = this.v_.length();
                const len2 = this.v2_.length();
                m.set(this.v_.x / len, this.v2_.x / len2, particle.velocity.x, particle.position.x, this.v_.y / len, this.v2_.y / len2, particle.velocity.y, particle.position.y, this.v_.z / len, this.v2_.z / len2, particle.velocity.z, particle.position.z, 0, 0, 0, 1);
            }
        }
        else {
            if (particle.rotation instanceof Quaternion) {
                rotation = particle.rotation;
            }
            else {
                this.q_.setFromAxisAngle(Z_VEC3, particle.rotation);
                rotation = this.q_;
            }
            m.compose(particle.position, rotation, ONE_VEC3);
        }
        if (!this.particleSystem.worldSpace) {
            m.multiplyMatrices(this.particleSystem.emitter.matrixWorld, m);
        }
    }
}
