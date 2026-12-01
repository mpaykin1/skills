import { GeneratorFromJSON, Vector3Function, } from '../functions';
/**
 *  Apply size to particles based on their life.
 */
export class SizeOverLife {
    size;
    type = 'SizeOverLife';
    initialize(particle) {
        this.size.startGen(particle.memory);
    }
    constructor(size) {
        this.size = size;
    }
    update(particle) {
        if (this.size instanceof Vector3Function) {
            this.size.genValue(particle.memory, particle.size, particle.age / particle.life).multiply(particle.startSize);
        }
        else {
            particle.size.copy(particle.startSize).multiplyScalar(this.size.genValue(particle.memory, particle.age / particle.life));
        }
    }
    toJSON() {
        return {
            type: this.type,
            size: this.size.toJSON(),
        };
    }
    static fromJSON(json) {
        return new SizeOverLife(GeneratorFromJSON(json.size));
    }
    frameUpdate(delta) { }
    clone() {
        return new SizeOverLife(this.size.clone());
    }
    reset() { }
}
