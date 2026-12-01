import { ColorGeneratorFromJSON, IntervalValue } from '../functions';
/**
 * Color particles by their speed.
 */
export class ColorBySpeed {
    color;
    speedRange;
    type = 'ColorBySpeed';
    constructor(color, speedRange) {
        this.color = color;
        this.speedRange = speedRange;
    }
    initialize(particle) {
        this.color.startGen(particle.memory);
    }
    update(particle, delta) {
        const t = (particle.startSpeed - this.speedRange.a) / (this.speedRange.b - this.speedRange.a);
        this.color.genColor(particle.memory, particle.color, t);
        particle.color.x *= particle.startColor.x;
        particle.color.y *= particle.startColor.y;
        particle.color.z *= particle.startColor.z;
        particle.color.w *= particle.startColor.w;
    }
    frameUpdate(delta) { }
    toJSON() {
        return {
            type: this.type,
            color: this.color.toJSON(),
            speedRange: this.speedRange.toJSON(),
        };
    }
    static fromJSON(json) {
        return new ColorBySpeed(ColorGeneratorFromJSON(json.color), IntervalValue.fromJSON(json.speedRange));
    }
    clone() {
        return new ColorBySpeed(this.color.clone(), this.speedRange.clone());
    }
    reset() { }
}
