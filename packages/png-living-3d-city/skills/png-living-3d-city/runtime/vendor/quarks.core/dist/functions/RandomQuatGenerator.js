import { Quaternion } from '../math';
export class RandomQuatGenerator {
    type;
    constructor() {
        this.type = 'rotation';
    }
    indexCount = 0;
    startGen(memory) {
        this.indexCount = memory.length;
        memory.push(new Quaternion());
        let x, y, z, u, v, w;
        do {
            x = Math.random() * 2 - 1;
            y = Math.random() * 2 - 1;
            z = x * x + y * y;
        } while (z > 1);
        do {
            u = Math.random() * 2 - 1;
            v = Math.random() * 2 - 1;
            w = u * u + v * v;
        } while (w > 1);
        const s = Math.sqrt((1 - z) / w);
        memory[this.indexCount].set(x, y, s * u, s * v);
    }
    genValue(memory, quat, delta, t) {
        if (this.indexCount === -1) {
            this.startGen(memory);
        }
        quat.copy(memory[this.indexCount]);
        return quat;
    }
    toJSON() {
        return {
            type: 'RandomQuat',
        };
    }
    static fromJSON(json) {
        return new RandomQuatGenerator();
    }
    clone() {
        return new RandomQuatGenerator();
    }
}
