import { Vector4 } from '../math';
import { Gradient } from './Gradient';
const tempColor = new Vector4();
// generate a random color from the start two gradients
export class RandomColorBetweenGradient {
    gradient1;
    gradient2;
    type;
    indexCount = 0;
    constructor(gradient1, gradient2) {
        this.type = 'function';
        this.gradient1 = gradient1;
        this.gradient2 = gradient2;
    }
    startGen(memory) {
        this.indexCount = memory.length;
        memory.push(Math.random());
    }
    genColor(memory, color, t) {
        this.gradient1.genColor(memory, color, t);
        this.gradient2.genColor(memory, tempColor, t);
        if (memory && memory[this.indexCount] !== undefined) {
            color.lerp(tempColor, memory[this.indexCount]);
        }
        else {
            color.lerp(tempColor, Math.random());
        }
        return color;
    }
    toJSON() {
        return {
            type: 'RandomColorBetweenGradient',
            gradient1: this.gradient1.toJSON(),
            gradient2: this.gradient2.toJSON(),
        };
    }
    static fromJSON(json) {
        return new RandomColorBetweenGradient(Gradient.fromJSON(json.gradient1), Gradient.fromJSON(json.gradient2));
    }
    clone() {
        return new RandomColorBetweenGradient(this.gradient1.clone(), this.gradient2.clone());
    }
}
