import { ValueGeneratorFromJSON } from '../functions';
import { Quaternion, Vector3 } from '../math';
/**
 * Orbit particles around an axis over their life.
 */
export class OrbitOverLife {
    orbitSpeed;
    axis;
    type = 'OrbitOverLife';
    rotation;
    temp = new Vector3();
    constructor(orbitSpeed, axis = new Vector3(0, 1, 0)) {
        this.orbitSpeed = orbitSpeed;
        this.axis = axis;
        this.rotation = new Quaternion();
    }
    initialize(particle) {
        this.orbitSpeed.startGen(particle.memory);
    }
    update(particle, delta) {
        this.temp.copy(particle.position).projectOnVector(this.axis);
        this.rotation.setFromAxisAngle(this.axis, this.orbitSpeed.genValue(particle.memory, particle.age / particle.life) * delta);
        particle.position.sub(this.temp);
        particle.position.applyQuaternion(this.rotation);
        particle.position.add(this.temp);
    }
    frameUpdate(delta) { }
    toJSON() {
        return {
            type: this.type,
            orbitSpeed: this.orbitSpeed.toJSON(),
            axis: [this.axis.x, this.axis.y, this.axis.z],
        };
    }
    static fromJSON(json) {
        return new OrbitOverLife(ValueGeneratorFromJSON(json.orbitSpeed), json.axis ? new Vector3(json.axis[0], json.axis[1], json.axis[2]) : undefined);
    }
    clone() {
        return new OrbitOverLife(this.orbitSpeed.clone());
    }
    reset() { }
}
