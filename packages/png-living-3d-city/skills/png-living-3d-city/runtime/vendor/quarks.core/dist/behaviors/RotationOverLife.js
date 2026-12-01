import { ValueGeneratorFromJSON } from '../functions/ValueGenerator';
/**
 * Apply rotation to particles over their life.
 */
export class RotationOverLife {
    angularVelocity;
    type = 'RotationOverLife';
    constructor(angularVelocity) {
        this.angularVelocity = angularVelocity;
    }
    initialize(particle) {
        if (typeof particle.rotation === 'number') {
            this.angularVelocity.startGen(particle.memory);
        }
    }
    update(particle, delta) {
        if (typeof particle.rotation === 'number') {
            particle.rotation +=
                delta *
                    this.angularVelocity.genValue(particle.memory, particle.age / particle.life);
        }
    }
    toJSON() {
        return {
            type: this.type,
            angularVelocity: this.angularVelocity.toJSON(),
        };
    }
    static fromJSON(json) {
        return new RotationOverLife(ValueGeneratorFromJSON(json.angularVelocity));
    }
    frameUpdate(delta) { }
    clone() {
        return new RotationOverLife(this.angularVelocity.clone());
    }
    reset() { }
}
