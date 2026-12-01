import { Quaternion, Vector3 } from '../math';
import SimplexNoise from '../util/SimplexNoise';
import { ConstantValue, ValueGeneratorFromJSON } from '../functions';
import { randomInt } from '../util/MathUtil';
const generators = [];
const tempV = new Vector3();
const tempQ = new Quaternion();
/**
 * Apply noise to particles.
 */
export class Noise {
    frequency;
    power;
    positionAmount;
    rotationAmount;
    type = 'Noise';
    duration = 0;
    constructor(frequency, power, positionAmount = new ConstantValue(1), rotationAmount = new ConstantValue(0)) {
        this.frequency = frequency;
        this.power = power;
        this.positionAmount = positionAmount;
        this.rotationAmount = rotationAmount;
        if (generators.length === 0) {
            for (let i = 0; i < 100; i++) {
                generators.push(new SimplexNoise());
            }
        }
    }
    initialize(particle) {
        particle.lastPosNoise = new Vector3();
        if (typeof particle.rotation === 'number') {
            particle.lastRotNoise = 0;
        }
        else {
            particle.lastRotNoise = new Quaternion();
        }
        particle.generatorIndex = [randomInt(0, 100), randomInt(0, 100), randomInt(0, 100), randomInt(0, 100)];
        this.positionAmount.startGen(particle.memory);
        this.rotationAmount.startGen(particle.memory);
        this.frequency.startGen(particle.memory);
        this.power.startGen(particle.memory);
    }
    update(particle, _) {
        let frequency = this.frequency.genValue(particle.memory, particle.age / particle.life);
        let power = this.power.genValue(particle.memory, particle.age / particle.life);
        let positionAmount = this.positionAmount.genValue(particle.memory, particle.age / particle.life);
        let rotationAmount = this.rotationAmount.genValue(particle.memory, particle.age / particle.life);
        if (positionAmount > 0 && particle.lastPosNoise !== undefined) {
            particle.position.sub(particle.lastPosNoise);
            tempV.set(generators[particle.generatorIndex[0]].noise2D(0, particle.age * frequency) *
                power *
                positionAmount, generators[particle.generatorIndex[1]].noise2D(0, particle.age * frequency) *
                power *
                positionAmount, generators[particle.generatorIndex[2]].noise2D(0, particle.age * frequency) *
                power *
                positionAmount);
            particle.position.add(tempV);
            particle.lastPosNoise.copy(tempV);
        }
        if (rotationAmount > 0 && particle.lastRotNoise !== undefined) {
            if (typeof particle.rotation === 'number') {
                particle.rotation -= particle.lastRotNoise;
                particle.rotation +=
                    generators[particle.generatorIndex[3]].noise2D(0, particle.age * frequency) *
                        Math.PI *
                        power *
                        rotationAmount;
            }
            else {
                particle.lastRotNoise.invert();
                particle.rotation.multiply(particle.lastRotNoise);
                tempQ
                    .set(generators[particle.generatorIndex[0]].noise2D(0, particle.age * frequency) *
                    power *
                    rotationAmount, generators[particle.generatorIndex[1]].noise2D(0, particle.age * frequency) *
                    power *
                    rotationAmount, generators[particle.generatorIndex[2]].noise2D(0, particle.age * frequency) *
                    power *
                    rotationAmount, generators[particle.generatorIndex[3]].noise2D(0, particle.age * frequency) *
                    power *
                    rotationAmount)
                    .normalize();
                particle.rotation.multiply(tempQ);
                particle.lastRotNoise.copy(tempQ);
            }
        }
    }
    toJSON() {
        return {
            type: this.type,
            frequency: this.frequency.toJSON(),
            power: this.power.toJSON(),
            positionAmount: this.positionAmount.toJSON(),
            rotationAmount: this.rotationAmount.toJSON(),
        };
    }
    frameUpdate(delta) {
        this.duration += delta;
    }
    static fromJSON(json) {
        return new Noise(ValueGeneratorFromJSON(json.frequency), ValueGeneratorFromJSON(json.power), ValueGeneratorFromJSON(json.positionAmount), ValueGeneratorFromJSON(json.rotationAmount));
    }
    clone() {
        return new Noise(this.frequency.clone(), this.power.clone(), this.positionAmount.clone(), this.rotationAmount.clone());
    }
    reset() { }
}
