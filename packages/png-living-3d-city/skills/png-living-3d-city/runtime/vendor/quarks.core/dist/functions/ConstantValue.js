export class ConstantValue {
    value;
    type;
    constructor(value) {
        this.value = value;
        this.type = 'value';
    }
    startGen(memory) { }
    genValue(memory) {
        return this.value;
    }
    toJSON() {
        return {
            type: 'ConstantValue',
            value: this.value,
        };
    }
    static fromJSON(json) {
        return new ConstantValue(json.value);
    }
    clone() {
        return new ConstantValue(this.value);
    }
}
