import { TrailParticle } from '../Particle';
import { ValueGeneratorFromJSON } from '../functions/ValueGenerator';
/**
 * Apply width to particles based on their length.
 */
export class WidthOverLength {
    width;
    type = 'WidthOverLength';
    initialize(particle) {
        this.width.startGen(particle.memory);
    }
    constructor(width) {
        this.width = width;
    }
    update(particle) {
        if (particle instanceof TrailParticle) {
            const iter = particle.previous.values();
            for (let i = 0; i < particle.previous.length; i++) {
                const cur = iter.next();
                cur.value.size = this.width.genValue(particle.memory, (particle.previous.length - i) / particle.length);
            }
        }
    }
    frameUpdate(delta) { }
    toJSON() {
        return {
            type: this.type,
            width: this.width.toJSON(),
        };
    }
    static fromJSON(json) {
        return new WidthOverLength(ValueGeneratorFromJSON(json.width));
    }
    clone() {
        return new WidthOverLength(this.width.clone());
    }
    reset() { }
}
