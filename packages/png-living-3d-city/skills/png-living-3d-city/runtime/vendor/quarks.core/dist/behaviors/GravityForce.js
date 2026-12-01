import { Vector3 } from '../math';
/**
 * Apply a gravity force to particles.
 * the gravity force is calculated as:
 * F = G * m1 * m2 / r^2
 */
export class GravityForce {
    center;
    magnitude;
    type = 'GravityForce';
    temp = new Vector3();
    constructor(center, magnitude) {
        this.center = center;
        this.magnitude = magnitude;
    }
    initialize(particle) { }
    update(particle, delta) {
        this.temp.copy(this.center).sub(particle.position).normalize();
        particle.velocity.addScaledVector(this.temp, (this.magnitude / particle.position.distanceToSquared(this.center)) * delta);
    }
    frameUpdate(delta) { }
    toJSON() {
        return {
            type: this.type,
            center: [this.center.x, this.center.y, this.center.z],
            magnitude: this.magnitude,
        };
    }
    static fromJSON(json) {
        return new GravityForce(new Vector3(json.center[0], json.center[1], json.center[2]), json.magnitude);
    }
    clone() {
        return new GravityForce(this.center.clone(), this.magnitude);
    }
    reset() { }
}
