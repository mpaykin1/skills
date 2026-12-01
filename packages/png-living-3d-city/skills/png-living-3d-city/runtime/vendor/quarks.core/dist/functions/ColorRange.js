import { ColorToJSON, JSONToColor } from '../util/JSONUtil';
export class ColorRange {
    a;
    b;
    constructor(a, b) {
        this.a = a;
        this.b = b;
        this.type = 'value';
    }
    indexCount = -1;
    startGen(memory) {
        this.indexCount = memory.length;
        memory.push(Math.random());
    }
    genColor(memory, color) {
        if (this.indexCount === -1) {
            this.startGen(memory);
        }
        return color.copy(this.a).lerp(this.b, memory[this.indexCount]);
    }
    type;
    toJSON() {
        return {
            type: 'ColorRange',
            a: ColorToJSON(this.a),
            b: ColorToJSON(this.b),
        };
    }
    static fromJSON(json) {
        return new ColorRange(JSONToColor(json.a), JSONToColor(json.b));
    }
    clone() {
        return new ColorRange(this.a.clone(), this.b.clone());
    }
}
