import { ValueGeneratorFromJSON } from '../functions';
import { Vector3 } from '../math';
/**
 * Apply a global force to particles.
 */
export class ApplyForce {
    direction;
    magnitude;
    type = 'ApplyForce';
    magnitudeValue;
    memory = {
        data: [],
        dataCount: 0,
    };
    constructor(direction, magnitude) {
        this.direction = direction;
        this.magnitude = magnitude;
        this.magnitudeValue = this.magnitude.genValue(this.memory);
    }
    initialize(particle) { }
    update(particle, delta) {
        particle.velocity.addScaledVector(this.direction, this.magnitudeValue * delta);
    }
    frameUpdate(delta) {
        this.magnitudeValue = this.magnitude.genValue(this.memory);
    }
    toJSON() {
        return {
            type: this.type,
            direction: [this.direction.x, this.direction.y, this.direction.z],
            magnitude: this.magnitude.toJSON(),
        };
    }
    static fromJSON(json) {
        return new ApplyForce(new Vector3(json.direction[0], json.direction[1], json.direction[2]), ValueGeneratorFromJSON(json.magnitude ?? json.force));
    }
    clone() {
        return new ApplyForce(this.direction.clone(), this.magnitude.clone());
    }
    reset() { }
}
