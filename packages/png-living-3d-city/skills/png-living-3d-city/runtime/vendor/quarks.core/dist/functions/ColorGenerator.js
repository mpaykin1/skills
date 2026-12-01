import { Vector4 } from '../math';
import { ColorToJSON, JSONToColor } from '../util/JSONUtil';
import { RandomColor } from './RandomColor';
import { ColorRange } from './ColorRange';
import { Gradient } from './Gradient';
import { RandomColorBetweenGradient } from './RandomColorBetweenGradient';
export class ConstantColor {
    color;
    constructor(color) {
        this.color = color;
        this.type = 'value';
    }
    startGen(memory) { }
    genColor(memoryGenerator, color) {
        return color.copy(this.color);
    }
    type;
    toJSON() {
        return {
            type: 'ConstantColor',
            color: ColorToJSON(this.color),
        };
    }
    static fromJSON(json) {
        return new ConstantColor(JSONToColor(json.color));
    }
    clone() {
        return new ConstantColor(this.color.clone());
    }
}
export function ColorGeneratorFromJSON(json) {
    switch (json.type) {
        case 'ConstantColor':
            return ConstantColor.fromJSON(json);
        case 'ColorRange':
            return ColorRange.fromJSON(json);
        case 'RandomColor':
            return RandomColor.fromJSON(json);
        case 'Gradient':
            return Gradient.fromJSON(json);
        case 'RandomColorBetweenGradient':
            return RandomColorBetweenGradient.fromJSON(json);
        default:
            return new ConstantColor(new Vector4(1, 1, 1, 1));
    }
}
