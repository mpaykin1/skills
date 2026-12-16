// Job Talle, HydraulicErosion, MIT. Original upstream source, export-only adaptation.
/**
 * A fast & simple LCG random number generator
 * @param {Number} [seed] An integer value to use as a seed
 * @constructor
 */
const Random = function(seed = Math.floor(Math.random() * this.MODULUS)) {
    this.n = seed;
};

Random.prototype.MULTIPLIER = 69069;
Random.prototype.MODULUS = 2 ** 32;
Random.prototype.INCREMENT = 1;

/**
 * Generate a float
 * @returns {Number} A pseudorandom float in the range [0, 1>
 */
Random.prototype.getFloat = function() {
    this.n = (this.MULTIPLIER * this.n + this.INCREMENT) % this.MODULUS;

    return this.n / this.MODULUS;
};
/**
 * A grid sampler which cna be used to sample interpolated grid values
 * @param {Number} width The grid width
 * @param {Number} height The grid height
 * @param {Array} values An array of values
 * @param {Number} [scale] The scale of the coordinates when sampling
 * @param {Number} [defaultValue] The default value outside of the grid
 * @constructor
 */
const GridSampler = function(
    width,
    height,
    values,
    scale = 1,
    defaultValue = 0) {
    this.width = width;
    this.height = height;
    this.values = values;
    this.scale = scale;
    this.defaultValue = defaultValue;
};

/**
 * Sample the grid
 * @param {Number} x The X coordinate
 * @param {Number} y The Y coordinate
 * @returns {Number} The interpolated grid value
 */
GridSampler.prototype.sample = function(x, y) {
    if (x < 0 || y < 0)
        return this.defaultValue;

    x *= this.scale;
    y *= this.scale;

    const xi = Math.floor(x);
    const yi = Math.floor(y);

    if (xi >= this.width - 1 || yi >= this.height - 1)
        return this.defaultValue;

    const fx = x - xi;
    const fy = y - yi;
    const ylu = this.values[xi + yi * this.width];
    const yld = this.values[xi + (yi + 1) * this.width];
    const yru = this.values[xi + 1 + yi * this.width];
    const yrd = this.values[xi + 1 + (yi + 1) * this.width];
    const yl = ylu + (yld - ylu) * fy;
    const yr = yru + (yrd - yru) * fy;

    return yl + (yr - yl) * fx;
};

/**
 * Change the values at a certain point
 * @param {Number} x The X coordinate
 * @param {Number} y The Y coordinate
 * @param {Number} delta The amount of change
 */
GridSampler.prototype.change = function(x, y, delta) {
    if (x < 0 || y < 0)
        return;

    x *= this.scale;
    y *= this.scale;

    const xi = Math.floor(x);
    const yi = Math.floor(y);

    if (xi >= this.width - 1 || yi >= this.height - 1)
        return;

    const fx = x - xi;
    const fy = y - yi;

    this.values[xi + yi * this.width] += fx * fy * delta;
    this.values[xi + 1 + yi * this.width] += (1 - fx) * fy * delta;
    this.values[xi + (yi + 1) * this.width] += fx * (1 - fy) * delta;
    this.values[xi + 1 + (yi + 1) * this.width] += (1 - fx) * (1 - fy) * delta;
};

/**
 * Apply gaussian blur to the values
 */
GridSampler.prototype.blur = function() {
    const newValues = new Array((this.width - 2) * (this.height - 2));

    for (let y = 1; y < this.height - 1; ++y) for (let x = 1; x < this.width - 1; ++x) {
        newValues[x - 1 + (y - 1) * (this.width - 2)] =
            (
                this.values[x - 1 + y * this.width] +
                this.values[x + (y - 1) * this.width] +
                this.values[x + 1 + y * this.width] +
                this.values[x + (y + 1) * this.width]
            ) * .125 +
            (
                this.values[x - 1 + (y -1) * this.width] +
                this.values[x + 1 + (y - 1) * this.width] +
                this.values[x + 1 + (y + 1) * this.width] +
                this.values[x - 1 + (y + 1) * this.width]
            ) * .0625 +
            this.values[x + y * this.width] * .25;
    }

    for (let y = 1; y < this.height - 1; ++y) for (let x = 1; x < this.width - 1; ++x)
        this.values[x + y * this.width] = newValues[x - 1 + (y - 1) * (this.width - 2)];
};
/**
 * Parameters for the hydraulic erosion simulation
 * @param {Number} [dropsPerCell] The number of drops per cell
 * @param {Number} [erosionRate] The rate of soil removal
 * @param {Number} [depositionRate] The percentage of soil that is deposited while eroding
 * @param {Number} [speed] Droplet speed
 * @param {Number} [friction] Droplet friction
 * @param {Number} [radius] The influence radius of a droplet
 * @param {Number} [maxIterations] The maximum number of simulated iterations per drop
 * @param {Number} [iterationScale] The influence of iteration on erosion effects
 * @constructor
 */
const ErosionHydraulicParameters = function(
    dropsPerCell = .4,
    erosionRate = .04,
    depositionRate = .03,
    speed = .15,
    friction = .7,
    radius = .8,
    maxIterations = 80,
    iterationScale = .04) {
    this.dropsPerCell = dropsPerCell;
    this.erosionRate = erosionRate;
    this.depositionRate = depositionRate;
    this.speed = speed;
    this.friction = friction;
    this.radius = radius;
    this.maxIterations = maxIterations;
    this.iterationScale = iterationScale;
};
/**
 * Hydraulic erosion simulation
 * @param {ErosionHydraulicParameters} parameters The parameters
 * @param {Number} resolution The terrain resolution
 * @param {Random} random A randomizer
 * @constructor
 */
const ErosionHydraulic = function(parameters, resolution, random) {
    this.parameters = parameters;
    this.resolution = resolution;
    this.random = random;
};

/**
 * Let a droplet erode the height map
 * @param {Number} x The X coordinate to start at
 * @param {Number} y The Y coordinate to start at
 * @param {HeightMap} heightMap The height map to erodeHydraulic
 */
ErosionHydraulic.prototype.trace = function(x, y, heightMap) {
    const ox = (this.random.getFloat() * 2 - 1) * this.parameters.radius * this.resolution;
    const oy = (this.random.getFloat() * 2 - 1) * this.parameters.radius * this.resolution;
    let sediment = 0;
    let xp = x;
    let yp = y;
    let vx = 0;
    let vy = 0;

    for (let i = 0; i < this.parameters.maxIterations; ++i) {
        const surfaceNormal = heightMap.sampleNormal(x + ox, y + oy);

        if (surfaceNormal.y === 1)
            break;

        const deposit = sediment * this.parameters.depositionRate * surfaceNormal.y;
        const erosion = this.parameters.erosionRate * (1 - surfaceNormal.y) *
            Math.min(1, i * this.parameters.iterationScale);

        heightMap.sampler.change(xp, yp, deposit - erosion);

        vx = this.parameters.friction * vx + surfaceNormal.x * this.parameters.speed * this.resolution;
        vy = this.parameters.friction * vy + surfaceNormal.z * this.parameters.speed * this.resolution;

        xp = x;
        yp = y;
        x += vx;
        y += vy;
        sediment += erosion - deposit;
    }
};

/**
 * Apply erosion
 * @param {HeightMap} heightMap The height map to erode
 */
ErosionHydraulic.prototype.apply = function(heightMap) {
    const drops = this.parameters.dropsPerCell * (heightMap.xValues - 1) * (heightMap.yValues - 1);

    for (let i = 0; i < drops; ++i)
        this.trace(
            this.random.getFloat() * heightMap.xValues * this.resolution,
            this.random.getFloat() * heightMap.yValues * this.resolution,
            heightMap);

    heightMap.sampler.blur();
};
export {Random,GridSampler,ErosionHydraulicParameters,ErosionHydraulic};
