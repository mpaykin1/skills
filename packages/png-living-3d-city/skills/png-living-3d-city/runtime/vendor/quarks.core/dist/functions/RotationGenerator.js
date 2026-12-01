import { RandomQuatGenerator } from './RandomQuatGenerator';
import { AxisAngleGenerator } from './AxisAngleGenerator';
import { EulerGenerator } from './EulerGenerator';
export function RotationGeneratorFromJSON(json) {
    switch (json.type) {
        case 'AxisAngle':
            return AxisAngleGenerator.fromJSON(json);
        case 'Euler':
            return EulerGenerator.fromJSON(json);
        case 'RandomQuat':
            return RandomQuatGenerator.fromJSON(json);
        default:
            return new RandomQuatGenerator();
    }
}
