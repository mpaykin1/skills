import { ValueGeneratorFromJSON } from './ValueGenerator';
export class Vector3Function {
    x;
    y;
    z;
    type;
    constructor(x, y, z) {
        this.x = x;
        this.y = y;
        this.z = z;
        this.type = 'vec3function';
    }
    startGen(memory) {
        this.x.startGen(memory);
        this.y.startGen(memory);
        this.z.startGen(memory);
    }
    genValue(memory, vec, t) {
        return vec.set(this.x.genValue(memory, t), this.y.genValue(memory, t), this.z.genValue(memory, t));
    }
    toJSON() {
        return {
            type: 'Vector3Function',
            x: this.x.toJSON(),
            y: this.y.toJSON(),
            z: this.z.toJSON(),
        };
    }
    static fromJSON(json) {
        return new Vector3Function(ValueGeneratorFromJSON(json.x), ValueGeneratorFromJSON(json.y), ValueGeneratorFromJSON(json.z));
    }
    clone() {
        return new Vector3Function(this.x, this.y, this.z);
    }
}
