import { ConstantValue } from './ConstantValue';
import { IntervalValue } from './IntervalValue';
import { PiecewiseBezier } from './PiecewiseBezier';
export function ValueGeneratorFromJSON(json) {
    switch (json.type) {
        case 'ConstantValue':
            return ConstantValue.fromJSON(json);
        case 'IntervalValue':
            return IntervalValue.fromJSON(json);
        case 'PiecewiseBezier':
            return PiecewiseBezier.fromJSON(json);
        default:
            return new ConstantValue(0);
    }
}
