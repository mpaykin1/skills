import { PiecewiseBezier, ValueGeneratorFromJSON } from '../functions';
/**
 * apply tile number of particle texture by particles' life.
 */
export class FrameOverLife {
    frame;
    type = 'FrameOverLife';
    constructor(frame) {
        this.frame = frame;
    }
    initialize(particle) {
        this.frame.startGen(particle.memory);
    }
    update(particle, delta) {
        if (this.frame instanceof PiecewiseBezier) {
            particle.uvTile = this.frame.genValue(particle.memory, particle.age / particle.life);
        }
    }
    frameUpdate(delta) { }
    toJSON() {
        return {
            type: this.type,
            frame: this.frame.toJSON(),
        };
    }
    static fromJSON(json) {
        return new FrameOverLife(ValueGeneratorFromJSON(json.frame));
    }
    clone() {
        return new FrameOverLife(this.frame.clone());
    }
    reset() { }
}
