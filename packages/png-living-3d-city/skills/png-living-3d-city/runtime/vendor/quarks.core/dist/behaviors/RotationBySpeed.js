import { ValueGeneratorFromJSON } from '../functions/ValueGenerator';
import { Quaternion } from '../math';
import { IntervalValue } from '../functions';
/**
 * Apply rotation to particles based on their speed.
 */
export class RotationBySpeed {
    angularVelocity;
    speedRange;
    type = 'RotationBySpeed';
    tempQuat = new Quaternion();
    constructor(angularVelocity, speedRange) {
        this.angularVelocity = angularVelocity;
        this.speedRange = speedRange;
    }
    initialize(particle) {
        if (typeof particle.rotation === 'number') {
            this.angularVelocity.startGen(particle.memory);
        }
    }
    update(particle, delta) {
        if (typeof particle.rotation === 'number') {
            const t = (particle.startSpeed - this.speedRange.a) / (this.speedRange.b - this.speedRange.a);
            particle.rotation +=
                delta * this.angularVelocity.genValue(particle.memory, t);
        }
    }
    toJSON() {
        return {
            type: this.type,
            angularVelocity: this.angularVelocity.toJSON(),
            speedRange: this.speedRange.toJSON(),
        };
    }
    static fromJSON(json) {
        return new RotationBySpeed(ValueGeneratorFromJSON(json.angularVelocity), IntervalValue.fromJSON(json.speedRange));
    }
    frameUpdate(delta) { }
    clone() {
        return new RotationBySpeed(this.angularVelocity.clone(), this.speedRange.clone());
    }
    reset() { }
}
