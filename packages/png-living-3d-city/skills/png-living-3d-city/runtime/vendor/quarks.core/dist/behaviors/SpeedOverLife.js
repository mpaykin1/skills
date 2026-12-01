import { ValueGeneratorFromJSON } from '../functions/ValueGenerator';
/**
 * Apply speed to particles based on their life.
 */
export class SpeedOverLife {
    speed;
    type = 'SpeedOverLife';
    initialize(particle) {
        this.speed.startGen(particle.memory);
    }
    constructor(speed) {
        this.speed = speed;
    }
    update(particle) {
        particle.speedModifier = this.speed.genValue(particle.memory, particle.age / particle.life);
    }
    toJSON() {
        return {
            type: this.type,
            speed: this.speed.toJSON(),
        };
    }
    static fromJSON(json) {
        return new SpeedOverLife(ValueGeneratorFromJSON(json.speed));
    }
    frameUpdate(delta) { }
    clone() {
        return new SpeedOverLife(this.speed.clone());
    }
    reset() { }
}
