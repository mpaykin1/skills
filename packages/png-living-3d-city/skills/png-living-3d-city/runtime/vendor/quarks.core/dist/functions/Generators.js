import { RotationGeneratorFromJSON } from "./RotationGenerator";
import { ConstantValue } from "./ConstantValue";
import { ValueGeneratorFromJSON } from "./ValueGenerator";
import { Vector3GeneratorFromJSON } from './Vector3Generator';
export function GeneratorFromJSON(json) {
    switch (json.type) {
        case 'ConstantValue':
        case 'IntervalValue':
        case 'PiecewiseBezier':
            return ValueGeneratorFromJSON(json);
        case 'AxisAngle':
        case 'RandomQuat':
        case 'Euler':
            return RotationGeneratorFromJSON(json);
        case 'Vector3Function':
            return Vector3GeneratorFromJSON(json);
        default:
            return new ConstantValue(0);
    }
}
