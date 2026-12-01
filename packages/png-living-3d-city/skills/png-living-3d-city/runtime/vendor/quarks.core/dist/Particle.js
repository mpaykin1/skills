import { Vector3, Vector4 } from './math';
import { LinkedList } from './util/LinkedList';
/**
 * Particle implementation for node-based particle systems.
 */
export class NodeParticle {
    /**
     * Position of the particle.
     * @type {Vector3}
     */
    position = new Vector3();
    /**
     * Velocity of the particle.
     * @type {Vector3}
     */
    velocity = new Vector3();
    /**
     * Age of the particle.
     * @type {number}
     */
    age = 0;
    /**
     * Life duration of the particle.
     * @type {number}
     */
    life = 1;
    /**
     * Size of the particle.
     * @type {Vector3}
     */
    size = new Vector3();
    /**
     * Angular velocity of the particle.
     * @type {number | Quaternion}
     */
    angularVelocity;
    /**
     * Rotation of the particle.
     * @type {number | Quaternion}
     */
    rotation = 0;
    /**
     * Color of the particle.
     * @type {Vector4}
     */
    color = new Vector4(1, 1, 1, 1);
    /**
     * UV tile index.
     * @type {number}
     */
    uvTile = 0;
    /**
     * Indicates if the particle has died.
     * @type {boolean}
     */
    get died() {
        return this.age >= this.life;
    }
    /**
     * Resets the particle properties to initial values.
     */
    reset() {
        this.memory.length = 0;
        this.position.set(0, 0, 0);
        this.velocity.set(0, 0, 0);
        this.age = 0;
        this.life = 1;
        this.size.set(1, 1, 1);
        this.rotation = 0;
        this.color.set(1, 1, 1, 1);
        this.uvTile = 0;
    }
    memory = [];
}
/**
 * Particle implementation for sprite-based particle.
 */
export class SpriteParticle {
    /**
     * Parent matrix for transformation.
     * @type {Matrix4}
     */
    parentMatrix;
    /**
     * Initial speed of the particle.
     * @type {number}
     */
    startSpeed = 0;
    /**
     * Initial color of the particle.
     * @type {Vector4}
     */
    startColor = new Vector4();
    /**
     * Initial size of the particle.
     * @type {Vector3}
     */
    startSize = new Vector3(1, 1, 1);
    /**
     * Position of the particle.
     * @type {Vector3}
     */
    position = new Vector3();
    /**
     * Velocity of the particle.
     * @type {Vector3}
     */
    velocity = new Vector3();
    /**
     * Age of the particle.
     * @type {number}
     */
    age = 0;
    /**
     * Life duration of the particle.
     * @type {number}
     */
    life = 1;
    /**
     * Size of the particle.
     * @type {Vector3}
     */
    size = new Vector3(1, 1, 1);
    /**
     * Speed modifier of the particle.
     * @type {number}
     */
    speedModifier = 1;
    // extra properties
    /**
     * Angular velocity of the particle.
     * @type {number | Quaternion}
     */
    angularVelocity;
    // GPU properties
    /**
     * Rotation of the particle.
     * @type {number | Quaternion}
     */
    rotation = 0;
    /**
     * Color of the particle.
     * @type {Vector4}
     */
    color = new Vector4();
    /**
     * UV tile index.
     * @type {number}
     */
    uvTile = 0;
    /**
     * Indicates if the particle has died.
     * @type {boolean}
     */
    get died() {
        return this.age >= this.life;
    }
    reset() {
        this.memory.length = 0;
    }
    memory = [];
}
export class RecordState {
    position;
    size;
    color;
    /**
     * Creates a new record state.
     * @param {Vector3} position - The position of the particle.
     * @param {number} size - The size of the particle.
     * @param {Vector4} color - The color of the particle.
     */
    constructor(position, size, color) {
        this.position = position;
        this.size = size;
        this.color = color;
    }
}
/**
 * Particle implementation for trail-based particles.
 */
export class TrailParticle {
    /**
     * Parent matrix for transformation.
     * @type {Matrix4}
     */
    parentMatrix;
    /**
     * Initial speed of the particle.
     * @type {number}
     */
    startSpeed = 0;
    /**
     * Initial color of the particle.
     * @type {Vector4}
     */
    startColor = new Vector4();
    /**
     * Initial size of the particle.
     * @type {Vector3}
     */
    startSize = new Vector3(1, 1, 1);
    /**
     * Position of the particle.
     * @type {Vector3}
     */
    position = new Vector3();
    /**
     * Local position of the particle.
     * @type {Vector3}
     */
    localPosition;
    /**
     * Velocity of the particle.
     * @type {Vector3}
     */
    velocity = new Vector3();
    /**
     * Age of the particle.
     * @type {number}
     */
    age = 0;
    /**
     * Life duration of the particle.
     * @type {number}
     */
    life = 1;
    /**
     * Size of the particle.
     * @type {Vector3}
     */
    size = new Vector3(1, 1, 1);
    /**
     * Length of the trail.
     * @type {number}
     */
    length = 100;
    /**
     * Speed modifier of the particle.
     * @type {number}
     */
    speedModifier = 1;
    // GPU properties
    /**
     * Color of the particle.
     * @type {Vector4}
     */
    color = new Vector4();
    /**
     * Previous states of the particle.
     * @type {LinkedList<RecordState>}
     */
    previous = new LinkedList();
    /**
     * UV tile index.
     * @type {number}
     */
    uvTile = 0;
    /**
     * Updates the particle state.
     */
    update() {
        if (this.age <= this.life) {
            this.previous.push(new RecordState(this.position.clone(), this.size.x, this.color.clone()));
        }
        else {
            if (this.previous.length > 0) {
                this.previous.dequeue();
            }
        }
        while (this.previous.length > this.length) {
            this.previous.dequeue();
        }
    }
    /**
     * Indicates if the particle has died.
     * @type {boolean}
     */
    get died() {
        return this.age >= this.life;
    }
    /**
     * Resets the particle properties and clears the previous states.
     */
    reset() {
        this.memory.length = 0;
        this.previous.clear();
    }
    memory = [];
}
