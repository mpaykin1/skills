import { ColorToJSON, JSONToColor } from '../util/JSONUtil';
export class RandomColor {
    a;
    b;
    constructor(a, b) {
        this.a = a;
        this.b = b;
        this.type = 'value';
    }
    startGen(memory) { }
    genColor(memory, color) {
        const rand = Math.random();
        return color.copy(this.a).lerp(this.b, rand);
    }
    type;
    toJSON() {
        return {
            type: 'RandomColor',
            a: ColorToJSON(this.a),
            b: ColorToJSON(this.b),
        };
    }
    static fromJSON(json) {
        return new RandomColor(JSONToColor(json.a), JSONToColor(json.b));
    }
    clone() {
        return new RandomColor(this.a.clone(), this.b.clone());
    }
}
