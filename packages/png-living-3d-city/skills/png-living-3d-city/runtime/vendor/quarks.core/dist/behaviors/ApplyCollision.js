import { Vector3 } from '../math';
let physicsResolver;
export function setPhysicsResolver(resolver) {
    physicsResolver = resolver;
}
export function getPhysicsResolver() {
    return physicsResolver;
}
/**
 * Apply collision to particles from a physics resolver.
 */
export class ApplyCollision {
    resolver;
    bounce;
    type = 'ApplyCollision';
    tempV = new Vector3();
    constructor(resolver, bounce) {
        this.resolver = resolver;
        this.bounce = bounce;
    }
    initialize(particle) { }
    update(particle, delta) {
        if (this.resolver.resolve(particle.position, this.tempV)) {
            particle.velocity.reflect(this.tempV).multiplyScalar(this.bounce);
        }
    }
    frameUpdate(delta) { }
    toJSON() {
        return {
            type: this.type,
            bounce: this.bounce,
        };
    }
    static fromJSON(json) {
        return new ApplyCollision(getPhysicsResolver(), json.bounce);
    }
    clone() {
        return new ApplyCollision(this.resolver, this.bounce);
    }
    reset() { }
}
