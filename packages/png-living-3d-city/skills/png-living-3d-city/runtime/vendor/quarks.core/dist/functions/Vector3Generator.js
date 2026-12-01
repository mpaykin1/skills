import { Vector3Function } from './Vector3Function';
import { ConstantValue } from './ConstantValue';
export function Vector3GeneratorFromJSON(json) {
    switch (json.type) {
        case 'Vector3Function':
            return Vector3Function.fromJSON(json);
        default:
            return new Vector3Function(new ConstantValue(0), new ConstantValue(0), new ConstantValue(0));
    }
}
