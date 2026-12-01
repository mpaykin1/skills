import { Euler } from '../math';
import { ValueGeneratorFromJSON } from './ValueGenerator';
export class EulerGenerator {
    angleX;
    angleY;
    angleZ;
    type;
    eular;
    constructor(angleX, angleY, angleZ, eulerOrder) {
        this.angleX = angleX;
        this.angleY = angleY;
        this.angleZ = angleZ;
        this.type = 'rotation';
        this.eular = new Euler(0, 0, 0, eulerOrder);
    }
    startGen(memory) {
        this.angleX.startGen(memory);
        this.angleY.startGen(memory);
        this.angleZ.startGen(memory);
    }
    genValue(memory, quat, delta, t) {
        this.eular.set(this.angleX.genValue(memory, t) * delta, this.angleY.genValue(memory, t) * delta, this.angleZ.genValue(memory, t) * delta);
        return quat.setFromEuler(this.eular);
    }
    toJSON() {
        return {
            type: 'Euler',
            angleX: this.angleX.toJSON(),
            angleY: this.angleY.toJSON(),
            angleZ: this.angleZ.toJSON(),
            eulerOrder: this.eular.order,
        };
    }
    static fromJSON(json) {
        return new EulerGenerator(ValueGeneratorFromJSON(json.angleX), ValueGeneratorFromJSON(json.angleY), ValueGeneratorFromJSON(json.angleZ), json.eulerOrder);
    }
    clone() {
        return new EulerGenerator(this.angleX, this.angleY, this.angleZ, this.eular.order);
    }
}
