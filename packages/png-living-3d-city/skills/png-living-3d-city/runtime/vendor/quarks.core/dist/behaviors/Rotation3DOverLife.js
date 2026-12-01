import { Quaternion } from '../math';
import { RotationGeneratorFromJSON } from '../functions';
const IdentityQuaternion = new Quaternion();
/**
 * Apply rotation to particles over their life.
 */
export class Rotation3DOverLife {
    angularVelocity;
    type = 'Rotation3DOverLife';
    tempQuat = new Quaternion();
    tempQuat2 = new Quaternion();
    constructor(angularVelocity) {
        this.angularVelocity = angularVelocity;
    }
    initialize(particle) {
        if (particle.rotation instanceof Quaternion) {
            particle.angularVelocity = new Quaternion();
            this.angularVelocity.startGen(particle.memory);
        }
    }
    update(particle, delta) {
        if (particle.rotation instanceof Quaternion) {
            this.angularVelocity.genValue(particle.memory, this.tempQuat, delta, particle.age / particle.life);
            particle.rotation.multiply(this.tempQuat);
        }
    }
    toJSON() {
        return {
            type: this.type,
            angularVelocity: this.angularVelocity.toJSON(),
        };
    }
    static fromJSON(json) {
        return new Rotation3DOverLife(RotationGeneratorFromJSON(json.angularVelocity));
    }
    frameUpdate(delta) { }
    clone() {
        return new Rotation3DOverLife(this.angularVelocity.clone());
    }
    reset() { }
}
