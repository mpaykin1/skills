import { MathUtils } from '../math';
export class IntervalValue {
    a;
    b;
    constructor(a, b) {
        this.a = a;
        this.b = b;
        this.type = 'value';
    }
    indexCount = -1;
    // Roll a random sample once at spawn and remember the slot, so the
    // particle keeps the same lerp factor for its whole life. See
    // GeneratorMemory.ts for the slot-allocation pattern.
    startGen(memory) {
        this.indexCount = memory.length;
        memory.push(Math.random());
    }
    genValue(memory) {
        if (this.indexCount === -1) {
            this.startGen(memory);
        }
        return MathUtils.lerp(this.a, this.b, memory[this.indexCount]);
    }
    type;
    toJSON() {
        return {
            type: 'IntervalValue',
            a: this.a,
            b: this.b,
        };
    }
    static fromJSON(json) {
        return new IntervalValue(json.a, json.b);
    }
    clone() {
        return new IntervalValue(this.a, this.b);
    }
}
