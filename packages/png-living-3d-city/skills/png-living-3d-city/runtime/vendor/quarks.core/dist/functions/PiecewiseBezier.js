import { PiecewiseFunction } from './PiecewiseFunction';
import { Bezier } from './Bezier';
export class PiecewiseBezier extends PiecewiseFunction {
    // default linear bezier
    constructor(curves = [[new Bezier(0, 1.0 / 3, (1.0 / 3) * 2, 1), 0]]) {
        super();
        this.type = 'function';
        this.functions = curves;
    }
    genValue(memory, t = 0) {
        const index = this.findFunction(t);
        if (index === -1) {
            return 0;
        }
        return this.functions[index][0].genValue((t - this.getStartX(index)) / (this.getEndX(index) - this.getStartX(index)));
    }
    toSVG(length, segments) {
        if (segments < 1)
            return '';
        let result = ['M', 0, this.functions[0][0].p[0]].join(' ');
        for (let i = 1.0 / segments; i <= 1; i += 1.0 / segments) {
            result = [result, 'L', i * length, this.genValue(undefined, i)].join(' ');
        }
        return result;
    }
    type;
    toJSON() {
        return {
            type: 'PiecewiseBezier',
            functions: this.functions.map(([bezier, start]) => ({ function: bezier.toJSON(), start: start })),
        };
    }
    static fromJSON(json) {
        return new PiecewiseBezier(json.functions.map((piecewiseFunction) => [
            Bezier.fromJSON(piecewiseFunction.function),
            piecewiseFunction.start,
        ]));
    }
    clone() {
        return new PiecewiseBezier(this.functions.map(([bezier, start]) => [bezier.clone(), start]));
    }
    startGen(memory) { }
}
