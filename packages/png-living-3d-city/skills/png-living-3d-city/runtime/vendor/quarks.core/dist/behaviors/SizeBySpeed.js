import { GeneratorFromJSON, IntervalValue, Vector3Function, } from '../functions';
/**
 * Apply size to particles based on their speed.
 */
export class SizeBySpeed {
    size;
    speedRange;
    type = 'SizeBySpeed';
    initialize(particle) {
        this.size.startGen(particle.memory);
    }
    constructor(size, speedRange) {
        this.size = size;
        this.speedRange = speedRange;
    }
    update(particle) {
        const t = (particle.startSpeed - this.speedRange.a) / (this.speedRange.b - this.speedRange.a);
        if (this.size instanceof Vector3Function) {
            this.size.genValue(particle.memory, particle.size, t).multiply(particle.startSize);
        }
        else {
            particle.size.copy(particle.startSize).multiplyScalar(this.size.genValue(particle.memory, t));
        }
    }
    toJSON() {
        return {
            type: this.type,
            size: this.size.toJSON(),
            speedRange: this.speedRange.toJSON(),
        };
    }
    static fromJSON(json) {
        return new SizeBySpeed(GeneratorFromJSON(json.size), IntervalValue.fromJSON(json.speedRange));
    }
    frameUpdate(delta) { }
    clone() {
        return new SizeBySpeed(this.size.clone(), this.speedRange.clone());
    }
    reset() { }
}
