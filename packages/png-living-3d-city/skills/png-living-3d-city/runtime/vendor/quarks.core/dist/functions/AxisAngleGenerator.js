import { ValueGeneratorFromJSON } from './ValueGenerator';
import { Vector3 } from '../math';
export class AxisAngleGenerator {
    axis;
    angle;
    type;
    constructor(axis, angle) {
        this.axis = axis;
        this.angle = angle;
        this.type = 'rotation';
    }
    startGen(memory) {
        this.angle.startGen(memory);
    }
    genValue(memory, quat, delta, t) {
        // eslint-disable-next-line @typescript-eslint/no-non-null-assertion
        return quat.setFromAxisAngle(this.axis, this.angle.genValue(memory, t) * delta);
    }
    toJSON() {
        return {
            type: 'AxisAngle',
            axis: { x: this.axis.x, y: this.axis.y, z: this.axis.z },
            angle: this.angle.toJSON(),
        };
    }
    static fromJSON(json) {
        return new AxisAngleGenerator(new Vector3(json.axis.x, json.axis.y, json.axis.z), ValueGeneratorFromJSON(json.angle));
    }
    clone() {
        return new AxisAngleGenerator(this.axis.clone(), this.angle.clone());
    }
}
