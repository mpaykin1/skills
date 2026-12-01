import { Vector3 } from '../math';
import { ColorRange } from './ColorRange';
import { ContinuousLinearFunction } from './ContinuousLinearFunction';
const tempVec3 = new Vector3();
export class Gradient {
    type;
    color;
    alpha;
    // default linear bezier
    constructor(color = [
        [new Vector3(0, 0, 0), 0],
        [new Vector3(1, 1, 1), 0],
    ], alpha = [
        [1, 0],
        [1, 1],
    ]) {
        this.type = 'function';
        this.color = new ContinuousLinearFunction(color, 'Color');
        this.alpha = new ContinuousLinearFunction(alpha, 'Number');
    }
    genColor(memory, color, t) {
        this.color.genValue(tempVec3, t);
        return color.set(tempVec3.x, tempVec3.y, tempVec3.z, this.alpha.genValue(1, t));
    }
    toJSON() {
        return {
            type: 'Gradient',
            color: this.color.toJSON(),
            alpha: this.alpha.toJSON(),
        };
    }
    static fromJSON(json) {
        // compatibility
        if (json.functions) {
            const keys = json.functions.map((func) => [ColorRange.fromJSON(func.function).a, func.start]);
            if (json.functions.length > 0) {
                keys.push([ColorRange.fromJSON(json.functions[json.functions.length - 1].function).b, 1]);
            }
            return new Gradient(keys.map((key) => [new Vector3(key[0].x, key[0].y, key[0].z), key[1]]), keys.map((key) => [key[0].w, key[1]]));
        }
        else {
            const gradient = new Gradient();
            gradient.alpha = ContinuousLinearFunction.fromJSON(json.alpha);
            gradient.color = ContinuousLinearFunction.fromJSON(json.color);
            return gradient;
        }
    }
    clone() {
        const gradient = new Gradient();
        gradient.alpha = this.alpha.clone();
        gradient.color = this.color.clone();
        return gradient;
    }
    startGen(memory) { }
}
