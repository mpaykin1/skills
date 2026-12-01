import { JSONToValue, ValueToJSON } from '../util/JSONUtil';
export class ContinuousLinearFunction {
    keys;
    type;
    subType;
    // default linear bezier
    constructor(keys, subType) {
        this.subType = subType;
        this.type = 'function';
        this.keys = keys;
    }
    findKey(t) {
        let mid = 0;
        let left = 0, right = this.keys.length - 1;
        while (left + 1 < right) {
            mid = Math.floor((left + right) / 2);
            if (t < this.getStartX(mid))
                right = mid - 1;
            else if (t > this.getEndX(mid))
                left = mid + 1;
            else
                return mid;
        }
        for (let i = left; i <= right; i++) {
            if (t >= this.getStartX(i) && t <= this.getEndX(i))
                return i;
        }
        return -1;
    }
    getStartX(index) {
        return this.keys[index][1];
    }
    getEndX(index) {
        if (index + 1 < this.keys.length)
            return this.keys[index + 1][1];
        return 1;
    }
    genValue(value, t) {
        const index = this.findKey(t);
        if (this.subType === 'Number') {
            if (index === -1) {
                return this.keys[0][0];
            }
            else if (index + 1 >= this.keys.length) {
                return this.keys[this.keys.length - 1][0];
            }
            return ((this.keys[index + 1][0] - this.keys[index][0]) *
                ((t - this.getStartX(index)) / (this.getEndX(index) - this.getStartX(index))) +
                this.keys[index][0]);
        }
        else {
            if (index === -1) {
                return value.copy(this.keys[0][0]);
            }
            if (index + 1 >= this.keys.length) {
                return value.copy(this.keys[this.keys.length - 1][0]);
            }
            return value
                .copy(this.keys[index][0])
                .lerp(this.keys[index + 1][0], (t - this.getStartX(index)) / (this.getEndX(index) - this.getStartX(index)));
        }
    }
    toJSON() {
        const subType = this.keys[0][0].constructor.name;
        return {
            type: 'CLinearFunction',
            subType: this.subType,
            keys: this.keys.map(([color, pos]) => ({ value: ValueToJSON(color, this.subType), pos: pos })),
        };
    }
    static fromJSON(json) {
        return new ContinuousLinearFunction(json.keys.map((pair) => [JSONToValue(pair.value, json.subType), pair.pos]), json.subType);
    }
    clone() {
        if (this.subType === 'Number') {
            return new ContinuousLinearFunction(this.keys.map(([value, pos]) => [value, pos]), this.subType);
        }
        else {
            return new ContinuousLinearFunction(this.keys.map(([value, pos]) => [value.clone(), pos]), this.subType);
        }
    }
}
