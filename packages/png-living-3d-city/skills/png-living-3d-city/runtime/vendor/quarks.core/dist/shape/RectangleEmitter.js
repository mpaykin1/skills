import { ConstantValue, ValueGeneratorFromJSON } from "../functions";
import { Matrix4, Quaternion } from "../math";
import { UP_VEC3, ZERO_VEC3 } from "../util/MathUtil";
import { EmitterMode, getValueFromEmitterMode } from "./EmitterUtil";
/**
 * a particle emitter that emits particles from a rectangle.
 */
export class RectangleEmitter {
    type = 'rectangle';
    width;
    height;
    thickness; // [0, 1]
    mode;
    spread;
    speed;
    memory;
    currentValue = 0;
    _m1;
    constructor(parameters = {}) {
        this.width = parameters.width ?? 10;
        this.height = parameters.height ?? 10;
        this.thickness = parameters.thickness ?? 1;
        this.mode = parameters.mode ?? EmitterMode.Random;
        this.spread = parameters.spread ?? 0;
        this.speed = parameters.speed ?? new ConstantValue(1);
        this.memory = [];
        this._m1 = new Matrix4();
    }
    update(system, delta) {
        this.currentValue += this.speed.genValue(this.memory, system.emissionState.time / system.duration) * delta;
    }
    initialize(p, emissionState) {
        const u = getValueFromEmitterMode(this.mode, this.currentValue, this.spread, emissionState);
        const v = Math.random();
        // Calculate perimeter points
        const totalPerimeter = 2 * (this.width + this.height);
        const point = u * totalPerimeter;
        // Map perimeter position to x,y coordinates
        let x, y;
        if (point < this.width) {
            // Bottom edge
            x = point - this.width / 2;
            y = -this.height / 2;
        }
        else if (point < this.width + this.height) {
            // Right edge
            x = this.width / 2;
            y = point - this.width - this.height / 2;
        }
        else if (point < 2 * this.width + this.height) {
            // Top edge
            x = this.width / 2 - (point - this.width - this.height);
            y = this.height / 2;
        }
        else {
            // Left edge
            x = -this.width / 2;
            y = this.height / 2 - (point - 2 * this.width - this.height);
        }
        // Apply thickness - lerp from edge point toward center
        const rand = Math.random();
        const thicknessScale = 1 - this.thickness * rand;
        p.position.x = x * thicknessScale;
        p.position.y = y * thicknessScale;
        p.position.z = 0;
        // Set velocity outward from center
        p.velocity.x = x;
        p.velocity.y = y;
        p.velocity.z = 0;
        p.velocity.normalize().multiplyScalar(p.startSpeed);
        // Default facing-velocity orientation, but defer to startRotation if set.
        if (p.rotation instanceof Quaternion) {
            const r = p.rotation;
            if (r.x === 0 && r.y === 0 && r.z === 0 && r.w === 1) {
                this._m1.lookAt(ZERO_VEC3, p.velocity, UP_VEC3);
                p.rotation.setFromRotationMatrix(this._m1);
            }
        }
    }
    toJSON() {
        return {
            type: 'rectangle',
            width: this.width,
            height: this.height,
            thickness: this.thickness,
            mode: this.mode,
            spread: this.spread,
            speed: this.speed.toJSON(),
        };
    }
    static fromJSON(json) {
        return new RectangleEmitter({
            width: json.width,
            height: json.height,
            thickness: json.thickness,
            mode: json.mode,
            speed: json.speed ? ValueGeneratorFromJSON(json.speed) : undefined,
            spread: json.spread,
        });
    }
    clone() {
        return new RectangleEmitter({
            width: this.width,
            height: this.height,
            thickness: this.thickness,
            mode: this.mode,
            speed: this.speed.clone(),
            spread: this.spread,
        });
    }
}
