import { ValueGeneratorFromJSON } from '../functions';
/**
 * Limit the speed of particles over their life.
 */
export class LimitSpeedOverLife {
    speed;
    dampen;
    type = 'LimitSpeedOverLife';
    initialize(particle) {
        this.speed.startGen(particle.memory);
    }
    constructor(speed, dampen) {
        this.speed = speed;
        this.dampen = dampen;
    }
    update(particle, delta) {
        let speed = particle.velocity.length();
        let limit = this.speed.genValue(particle.memory, particle.age / particle.life);
        if (speed > limit) {
            const percent = (speed - limit) / speed;
            particle.velocity.multiplyScalar(1 - percent * this.dampen * delta * 20);
        }
    }
    toJSON() {
        return {
            type: this.type,
            speed: this.speed.toJSON(),
            dampen: this.dampen,
        };
    }
    static fromJSON(json) {
        return new LimitSpeedOverLife(ValueGeneratorFromJSON(json.speed), json.dampen);
    }
    frameUpdate(delta) { }
    clone() {
        return new LimitSpeedOverLife(this.speed.clone(), this.dampen);
    }
    reset() { }
}
