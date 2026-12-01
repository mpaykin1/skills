import { ColorGeneratorFromJSON } from '../functions';
/**
 * Color particles by their life.
 */
export class ColorOverLife {
    color;
    type = 'ColorOverLife';
    constructor(color) {
        this.color = color;
    }
    initialize(particle) {
        this.color.startGen(particle.memory);
    }
    update(particle, delta) {
        this.color.genColor(particle.memory, particle.color, particle.age / particle.life);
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
        };
    }
    static fromJSON(json) {
        return new ColorOverLife(ColorGeneratorFromJSON(json.color));
    }
    clone() {
        return new ColorOverLife(this.color.clone());
    }
    reset() { }
}
