/* META unified worker: WFC 2.1.0 (kchapelier), FastNoiseLite v1.1.1 (Auburn). Source blobs: e1b81020124bfaaeba3c3bff26f718b5285f5e81 9ee08d7c5d53a8faeafa80e20e30c005fca1b905 29edd577315489a95972893b77ef099c02bd5ad0 ec324a2ddb317df3db0cba89f289487853791692 0d06598319f39c900ee72608d0e18a683eb16b76 */
const MFNoise=(()=>{
// MIT License
//
// Copyright(c) 2023 Jordan Peck (jordan.me2@gmail.com)
// Copyright(c) 2023 Contributors
//
// Permission is hereby granted, free of charge, to any person obtaining a copy
// of this software and associated documentation files(the "Software"), to deal
// in the Software without restriction, including without limitation the rights
// to use, copy, modify, merge, publish, distribute, sublicense, and / or sell
// copies of the Software, and to permit persons to whom the Software is
// furnished to do so, subject to the following conditions :
//
// The above copyright notice and this permission notice shall be included in all
// copies or substantial portions of the Software.
//
// THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
// IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
// FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT.IN NO EVENT SHALL THE
// AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
// LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
// OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
// SOFTWARE.
//
// .'',;:cldxkO00KKXXNNWWWNNXKOkxdollcc::::::;:::ccllloooolllllllllooollc:,'...        ...........',;cldxkO000Okxdlc::;;;,,;;;::cclllllll
// ..',;:ldxO0KXXNNNNNNNNXXK0kxdolcc::::::;;;,,,,,,;;;;;;;;;;:::cclllllc:;'....       ...........',;:ldxO0KXXXK0Okxdolc::;;;;::cllodddddo
// ...',:loxO0KXNNNNNXXKK0Okxdolc::;::::::::;;;,,'''''.....''',;:clllllc:;,'............''''''''',;:loxO0KXNNNNNXK0Okxdollccccllodxxxxxxd
// ....';:ldkO0KXXXKK00Okxdolcc:;;;;;::cclllcc:;;,''..... ....',;clooddolcc:;;;;,,;;;;;::::;;;;;;:cloxk0KXNWWWWWWNXKK0Okxddoooddxxkkkkkxx
// .....';:ldxkOOOOOkxxdolcc:;;;,,,;;:cllooooolcc:;'...      ..,:codxkkkxddooollloooooooollcc:::::clodkO0KXNWWWWWWNNXK00Okxxxxxxxxkkkkxxx
// . ....';:cloddddo___________,,,,;;:clooddddoolc:,...      ..,:ldx__00OOOkkk___kkkkkkxxdollc::::cclodkO0KXXNNNNNNXXK0OOkxxxxxxxxxxxxddd
// .......',;:cccc:|           |,,,;;:cclooddddoll:;'..     ..';cox|  \KKK000|   |KK00OOkxdocc___;::clldxxkO0KKKKK00Okkxdddddddddddddddoo
// .......'',,,,,''|   ________|',,;;::cclloooooolc:;'......___:ldk|   \KK000|   |XKKK0Okxolc|   |;;::cclodxxkkkkxxdoolllcclllooodddooooo
// ''......''''....|   |  ....'',,,,;;;::cclloooollc:;,''.'|   |oxk|    \OOO0|   |KKK00Oxdoll|___|;;;;;::ccllllllcc::;;,,;;;:cclloooooooo
// ;;,''.......... |   |_____',,;;;____:___cllo________.___|   |___|     \xkk|   |KK_______ool___:::;________;;;_______...'',;;:ccclllloo
// c:;,''......... |         |:::/     '   |lo/        |           |      \dx|   |0/       \d|   |cc/        |'/       \......',,;;:ccllo
// ol:;,'..........|    _____|ll/    __    |o/   ______|____    ___|   |   \o|   |/   ___   \|   |o/   ______|/   ___   \ .......'',;:clo
// dlc;,...........|   |::clooo|    /  |   |x\___   \KXKKK0|   |dol|   |\   \|   |   |   |   |   |d\___   \..|   |  /   /       ....',:cl
// xoc;'...  .....'|   |llodddd|    \__|   |_____\   \KKK0O|   |lc:|   |'\       |   |___|   |   |_____\   \.|   |_/___/...      ...',;:c
// dlc;'... ....',;|   |oddddddo\          |          |Okkx|   |::;|   |..\      |\         /|   |          | \         |...    ....',;:c
// ol:,'.......',:c|___|xxxddollc\_____,___|_________/ddoll|___|,,,|___|...\_____|:\ ______/l|___|_________/...\________|'........',;::cc
// c:;'.......';:codxxkkkkxxolc::;::clodxkOO0OOkkxdollc::;;,,''''',,,,''''''''''',,'''''',;:loxkkOOkxol:;,'''',,;:ccllcc:;,'''''',;::ccll
// ;,'.......',:codxkOO0OOkxdlc:;,,;;:cldxxkkxxdolc:;;,,''.....'',;;:::;;,,,'''''........,;cldkO0KK0Okdoc::;;::cloodddoolc:;;;;;::ccllooo
// .........',;:lodxOO0000Okdoc:,,',,;:clloddoolc:;,''.......'',;:clooollc:;;,,''.......',:ldkOKXNNXX0Oxdolllloddxxxxxxdolccccccllooodddd
// .    .....';:cldxkO0000Okxol:;,''',,;::cccc:;,,'.......'',;:cldxxkkxxdolc:;;,'.......';coxOKXNWWWNXKOkxddddxxkkkkkkxdoollllooddxxxxkkk
//       ....',;:codxkO000OOxdoc:;,''',,,;;;;,''.......',,;:clodkO00000Okxolc::;,,''..',;:ldxOKXNWWWNNK0OkkkkkkkkkkkxxddooooodxxkOOOOO000
//       ....',;;clodxkkOOOkkdolc:;,,,,,,,,'..........,;:clodxkO0KKXKK0Okxdolcc::;;,,,;;:codkO0XXNNNNXKK0OOOOOkkkkxxdoollloodxkO0KKKXXXXX
//
// VERSION: 1.1.1
// https://github.com/Auburn/FastNoiseLite
// https://www.npmjs.com/package/fastnoise-lite
//
// Ported to JavaScript by snowfoxsh (Patrick U):
// Discord: dev_storm (preferred) | Email: storm1surge@gmail.com | GitHub: snowfoxsh (https://github.com/snowfoxsh)
//

/**
 * @description FastNoise Lite is an extremely portable open source noise generation library with a large selection of noise algorithms
 * @author Jordan Peck, snowfoxsh
 * @version 1.1.1
 * @copyright Copyright(c) 2023 Jordan Peck, Contributors
 * @license MIT
 * @git https://github.com/Auburn/FastNoiseLite
 * @npm https://www.npmjs.com/package/fastnoise-lite
 * @example
// Import from npm (if you used npm)

import FastNoiseLite from "fastnoise-lite";

// Create and configure FastNoiseLite object

let noise = new FastNoiseLite();
noise.SetNoiseType(FastNoiseLite.NoiseType.OpenSimplex2);

// Gather noise data
let noiseData = [];

for (let x = 0; x < 128; x++) {
    noiseData[x] = [];

    for (let y = 0; y < 128; y++) {        
        noiseData[x][y] = noise.GetNoise(x,y);
    }
}

// Do something with this data...
 */
class FastNoiseLite {
    /**
     * @static
     * @enum {string}
     * @type {Readonly<{Cellular: string, OpenSimplex2: string, Value: string, ValueCubic: string, Perlin: string, OpenSimplex2S: string}>}
     */
    static NoiseType = Object.freeze({
        OpenSimplex2: "OpenSimplex2",
        OpenSimplex2S: "OpenSimplex2S",
        Cellular: "Cellular",
        Perlin: "Perlin",
        ValueCubic: "ValueCubic",
        Value: "Value",
    });

    /**
     * @static
     * @enum {string}
     * @type {Readonly<{ImproveXYPlanes: string, ImproveXZPlanes: string, None: string}>}
     */
    static RotationType3D = Object.freeze({
        None: "None",
        ImproveXYPlanes: "ImproveXYPlanes",
        ImproveXZPlanes: "ImproveXZPlanes",
    });

    /**
     * @static
     * @enum {string}
     * @type {Readonly<{FBm: string, DomainWarpIndependent: string, PingPong: string, None: string, Ridged: string, DomainWarpProgressive: string}>}
     */
    static FractalType = Object.freeze({
        None: "None",
        FBm: "FBm",
        Ridged: "Ridged",
        PingPong: "PingPong",
        DomainWarpProgressive: "DomainWarpProgressive",
        DomainWarpIndependent: "DomainWarpIndependent",
    });

    /**
     * @static
     * @enum {string}
     * @type {Readonly<{EuclideanSq: string, Euclidean: string, Hybrid: string, Manhattan: string}>}
     */
    static CellularDistanceFunction = Object.freeze({
        Euclidean: "Euclidean",
        EuclideanSq: "EuclideanSq",
        Manhattan: "Manhattan",
        Hybrid: "Hybrid",
    });

    /**
     * @static
     * @enum {string}
     * @type {Readonly<{Distance2Sub: string, Distance2Mul: string, Distance2Add: string, Distance2Div: string, CellValue: string, Distance: string, Distance2: string}>}
     */
    static CellularReturnType = Object.freeze({
        CellValue: "CellValue",
        Distance: "Distance",
        Distance2: "Distance2",
        Distance2Add: "Distance2Add",
        Distance2Sub: "Distance2Sub",
        Distance2Mul: "Distance2Mul",
        Distance2Div: "Distance2Div",
    });

    /**
     * @static
     * @enum {string}
     * @type {Readonly<{BasicGrid: string, OpenSimplex2Reduced: string, OpenSimplex2: string}>}
     */
    static DomainWarpType = Object.freeze({
        OpenSimplex2: "OpenSimplex2",
        OpenSimplex2Reduced: "OpenSimplex2Reduced",
        BasicGrid: "BasicGrid",
    });

    /**
     * @static
     * @enum {string}
     * @type {Readonly<{ImproveXYPlanes: string, ImproveXZPlanes: string, None: string, DefaultOpenSimplex2: string}>}
     */
    static TransformType3D = Object.freeze({
        None: "None",
        ImproveXYPlanes: "ImproveXYPlanes",
        ImproveXZPlanes: "ImproveXZPlanes",
        DefaultOpenSimplex2: "DefaultOpenSimplex2",
    });

    /* Private */
    _Seed = 1337;
    _Frequency = 0.01;
    _NoiseType = FastNoiseLite.NoiseType.OpenSimplex2;
    _RotationType3D = FastNoiseLite.RotationType3D.None;
    _TransformType3D = FastNoiseLite.TransformType3D.DefaultOpenSimplex2;
    _DomainWarpAmp = 1.0;

    _FractalType = FastNoiseLite.FractalType.None;
    _Octaves = 3;
    _Lacunarity = 2.0;
    _Gain = 0.5;
    _WeightedStrength = 0.0;
    _PingPongStrength = 2.0;

    _FractalBounding = 1 / 1.75;

    _CellularDistanceFunction = FastNoiseLite.CellularDistanceFunction.EuclideanSq;
    _CellularReturnType = FastNoiseLite.CellularReturnType.Distance;
    _CellularJitterModifier = 1.0;

    _DomainWarpType = FastNoiseLite.DomainWarpType.OpenSimplex2;
    _WarpTransformType3D = FastNoiseLite.TransformType3D.DefaultOpenSimplex2;

    /**
     * @description Create new FastNoiseLite object with optional seed
     * @param {number} [seed]
     * @constructor
     */
    constructor(seed) {
        if (seed !== undefined) {
            this._Seed = seed;
        }
    }

    /**
     * @description Sets seed used for all noise types
     * @remarks Default: 1337
     * @default 1337
     * @param {number} seed
     */
    SetSeed(seed) {
        this._Seed = seed;
    }

    /**
     * @description Sets frequency for all noise types
     * @remarks Default: 0.01
     * @default 0.01
     * @param {number} frequency
     */
    SetFrequency(frequency) {
        this._Frequency = frequency;
    }

    /**
     * @description Sets noise algorithm used for GetNoise(...)
     * @remarks Default: OpenSimplex2
     * @default FastNoiseLite.NoiseType.OpenSimplex2
     * @param {FastNoiseLite.NoiseType} noiseType
     */
    SetNoiseType(noiseType) {
        this._NoiseType = noiseType;
        this._UpdateTransformType3D();
    }

    /**
     * @description Sets domain rotation type for 3D Noise and 3D DomainWarp.
     * @description Can aid in reducing directional artifacts when sampling a 2D plane in 3D
     * @remarks Default: None
     * @default FastNoiseLite.RotationType3D.None
     * @param {FastNoiseLite.RotationType3D} rotationType3D
     */
    SetRotationType3D(rotationType3D) {
        this._RotationType3D = rotationType3D;
        this._UpdateTransformType3D();
        this._UpdateWarpTransformType3D();
    }

    /**
     * @description Sets method for combining octaves in all fractal noise types
     * @remarks Default: None
     * @default FastNoiseLite.FractalType.None
     * @param {FastNoiseLite.FractalType} fractalType
     */
    SetFractalType(fractalType) {
        this._FractalType = fractalType;
    }

    /**
     * @description Sets octave count for all fractal noise types
     * @remarks Default: 3
     * @default 3
     * @param {number} octaves
     */
    SetFractalOctaves(octaves) {
        this._Octaves = octaves;
        this._CalculateFractalBounding();
    }

    /**
     * @description Sets octave lacunarity for all fractal noise types
     * @remarks Default: 2.0
     * @default 2.0
     * @param {number} lacunarity
     */
    SetFractalLacunarity(lacunarity) {
        this._Lacunarity = lacunarity;
    }

    /**
     * @description Sets octave gain for all fractal noise types
     * @remarks Default: 0.5
     * @default 0.5
     * @param {number} gain
     */
    SetFractalGain(gain) {
        this._Gain = gain;
        this._CalculateFractalBounding();
    }

    /**
     * @description Sets octave weighting for all none DomainWarp fratal types
     * @remarks Default: 0.0 | Keep between 0...1 to maintain -1...1 output bounding
     * @default 0.5
     * @param {number} weightedStrength
     */
    SetFractalWeightedStrength(weightedStrength) {
        this._WeightedStrength = weightedStrength;
    }

    /**
     * @description Sets strength of the fractal ping pong effect
     * @remarks Default: 2.0
     * @default 2.0
     * @param {number} pingPongStrength
     */
    SetFractalPingPongStrength(pingPongStrength) {
        this._PingPongStrength = pingPongStrength;
    }

    /**
     * @description Sets distance function used in cellular noise calculations
     * @remarks Default: EuclideanSq
     * @default FastNoiseLite.CellularDistanceFunction.EuclideanSq
     * @param {FastNoiseLite.CellularDistanceFunction} cellularDistanceFunction
     */
    SetCellularDistanceFunction(cellularDistanceFunction) {
        this._CellularDistanceFunction = cellularDistanceFunction;
    }

    /**
     * @description Sets return type from cellular noise calculations
     * @remarks Default: Distance
     * @default FastNoiseLite.CellularReturnType.Distance
     * @param {FastNoiseLite.CellularReturnType} cellularReturnType
     */
    SetCellularReturnType(cellularReturnType) {
        this._CellularReturnType = cellularReturnType;
    }

    /**
     * @description Sets the maximum distance a cellular point can move from it's grid position
     * @remarks Default: 1.0
     * @default 1.0
     * @param {number} cellularJitter
     */
    SetCellularJitter(cellularJitter) {
        this._CellularJitterModifier = cellularJitter;
    }

    /**
     * @description Sets the warp algorithm when using DomainWarp(...)
     * @remarks Default: OpenSimplex2
     * @default FastNoiseLite.DomainWarpType.OpenSimplex2
     * @param {FastNoiseLite.DomainWarpType} domainWarpType
     */
    SetDomainWarpType(domainWarpType) {
        this._DomainWarpType = domainWarpType;
        this._UpdateWarpTransformType3D();
    }

    /**
     * @description Sets the maximum warp distance from original position when using DomainWarp(...)
     * @remarks Default: 1.0
     * @default 1.0
     * @param {number} domainWarpAmp
     */
    SetDomainWarpAmp(domainWarpAmp) {
        this._DomainWarpAmp = domainWarpAmp;
    }

    /**
     * @description 2D/3D noise at given position using current settings
     * @param {number} x X coordinate
     * @param {number} y Y coordinate
     * @param {number} [z] Z coordinate
     * @return {number} Noise output bounded between -1...1
     */
    GetNoise(x, y, z) {
        /**
         * @description 2D noise at given position using current settings
         * @param {number} x
         * @param {number} y
         * @return {number} Noise output bounded between -1...1
         */
        let R2 = (x, y) => {
            x *= this._Frequency;
            y *= this._Frequency;

            switch (this._NoiseType) {
                case FastNoiseLite.NoiseType.OpenSimplex2:
                case FastNoiseLite.NoiseType.OpenSimplex2S:
                    const SQRT3 = 1.7320508075688772935274463415059;
                    const F2 = 0.5 * (SQRT3 - 1);
                    let t = (x + y) * F2;
                    x += t;
                    y += t;
                    break;
                default:
                    break;
            }

            switch (this._FractalType) {
                default:
                    return this._GenNoiseSingleR2(this._Seed, x, y);
                case FastNoiseLite.FractalType.FBm:
                    return this._GenFractalFBmR2(x, y);
                case FastNoiseLite.FractalType.Ridged:
                    return this._GenFractalRidgedR2(x, y);
                case FastNoiseLite.FractalType.PingPong:
                    return this._GenFractalPingPongR2(x, y);
            }
        };

        /**
         * @description 3D noise at given position using current settings
         * @param {number} x
         * @param {number} y
         * @param {number} z
         * @return {number} Noise output bounded between -1...1
         */
        let R3 = (x, y, z) => {
            x *= this._Frequency;
            y *= this._Frequency;
            z *= this._Frequency;

            switch (this._TransformType3D) {
                case FastNoiseLite.TransformType3D.ImproveXYPlanes: {
                    let xy = x + y;
                    let s2 = xy * -0.211324865405187;
                    z *= 0.577350269189626;
                    x += s2 - z;
                    y += s2 - z;
                    z += xy * 0.577350269189626;
                    break;
                }
                case FastNoiseLite.TransformType3D.ImproveXZPlanes: {
                    let xz = x + z;
                    let s2 = xz * -0.211324865405187;
                    y *= 0.577350269189626;
                    x += s2 - y;
                    z += s2 - y;
                    y += xz * 0.577350269189626;
                    break;
                }
                case FastNoiseLite.TransformType3D.DefaultOpenSimplex2:
                    const R3 = 2.0 / 3.0;
                    let r = (x + y + z) * R3;
                    x = r - x;
                    y = r - y;
                    z = r - z;
                    break;
                default:
                    break;
            }

            switch (this._FractalType) {
                default:
                    return this._GenNoiseSingleR3(this._Seed, x, y, z);
                case FastNoiseLite.FractalType.FBm:
                    return this._GenFractalFBmR3(x, y, z);
                case FastNoiseLite.FractalType.Ridged:
                    return this._GenFractalRidgedR3(x, y, z);
                case FastNoiseLite.FractalType.PingPong:
                    return this._GenFractalPingPongR3(x, y, z);
            }
        };

        if (arguments.length === 2) {
            return R2(x, y);
        }

        if (arguments.length === 3) {
            return R3(x, y, z);
        }
    }

    /**
     * @description 2D/3D warps the input position using current domain warp settings
     * @param {Vector2|Vector3} coord
     */
    DomainWrap(coord) {
        switch (this._FractalType) {
            default:
                this._DomainWarpSingle(coord);
                break;
            case FastNoiseLite.FractalType.DomainWarpProgressive:
                this._DomainWarpFractalProgressive(coord);
                break;
            case FastNoiseLite.FractalType.DomainWarpIndependent:
                this._DomainWarpFractalIndependent(coord);
                break;
        }
    }

    // prettier-ignore
    _Gradients2D = [
        0.130526192220052, 0.99144486137381, 0.38268343236509, 0.923879532511287, 0.608761429008721, 0.793353340291235, 0.793353340291235, 0.608761429008721,
        0.923879532511287, 0.38268343236509, 0.99144486137381, 0.130526192220051, 0.99144486137381, -0.130526192220051, 0.923879532511287, -0.38268343236509,
        0.793353340291235, -0.60876142900872, 0.608761429008721, -0.793353340291235, 0.38268343236509, -0.923879532511287, 0.130526192220052, -0.99144486137381,
        -0.130526192220052, -0.99144486137381, -0.38268343236509, -0.923879532511287, -0.608761429008721, -0.793353340291235, -0.793353340291235, -0.608761429008721,
        -0.923879532511287, -0.38268343236509, -0.99144486137381, -0.130526192220052, -0.99144486137381, 0.130526192220051, -0.923879532511287, 0.38268343236509,
        -0.793353340291235, 0.608761429008721, -0.608761429008721, 0.793353340291235, -0.38268343236509, 0.923879532511287, -0.130526192220052, 0.99144486137381,
        0.130526192220052, 0.99144486137381, 0.38268343236509, 0.923879532511287, 0.608761429008721, 0.793353340291235, 0.793353340291235, 0.608761429008721,
        0.923879532511287, 0.38268343236509, 0.99144486137381, 0.130526192220051, 0.99144486137381, -0.130526192220051, 0.923879532511287, -0.38268343236509,
        0.793353340291235, -0.60876142900872, 0.608761429008721, -0.793353340291235, 0.38268343236509, -0.923879532511287, 0.130526192220052, -0.99144486137381,
        -0.130526192220052, -0.99144486137381, -0.38268343236509, -0.923879532511287, -0.608761429008721, -0.793353340291235, -0.793353340291235, -0.608761429008721,
        -0.923879532511287, -0.38268343236509, -0.99144486137381, -0.130526192220052, -0.99144486137381, 0.130526192220051, -0.923879532511287, 0.38268343236509,
        -0.793353340291235, 0.608761429008721, -0.608761429008721, 0.793353340291235, -0.38268343236509, 0.923879532511287, -0.130526192220052, 0.99144486137381,
        0.130526192220052, 0.99144486137381, 0.38268343236509, 0.923879532511287, 0.608761429008721, 0.793353340291235, 0.793353340291235, 0.608761429008721,
        0.923879532511287, 0.38268343236509, 0.99144486137381, 0.130526192220051, 0.99144486137381, -0.130526192220051, 0.923879532511287, -0.38268343236509,
        0.793353340291235, -0.60876142900872, 0.608761429008721, -0.793353340291235, 0.38268343236509, -0.923879532511287, 0.130526192220052, -0.99144486137381,
        -0.130526192220052, -0.99144486137381, -0.38268343236509, -0.923879532511287, -0.608761429008721, -0.793353340291235, -0.793353340291235, -0.608761429008721,
        -0.923879532511287, -0.38268343236509, -0.99144486137381, -0.130526192220052, -0.99144486137381, 0.130526192220051, -0.923879532511287, 0.38268343236509,
        -0.793353340291235, 0.608761429008721, -0.608761429008721, 0.793353340291235, -0.38268343236509, 0.923879532511287, -0.130526192220052, 0.99144486137381,
        0.130526192220052, 0.99144486137381, 0.38268343236509, 0.923879532511287, 0.608761429008721, 0.793353340291235, 0.793353340291235, 0.608761429008721,
        0.923879532511287, 0.38268343236509, 0.99144486137381, 0.130526192220051, 0.99144486137381, -0.130526192220051, 0.923879532511287, -0.38268343236509,
        0.793353340291235, -0.60876142900872, 0.608761429008721, -0.793353340291235, 0.38268343236509, -0.923879532511287, 0.130526192220052, -0.99144486137381,
        -0.130526192220052, -0.99144486137381, -0.38268343236509, -0.923879532511287, -0.608761429008721, -0.793353340291235, -0.793353340291235, -0.608761429008721,
        -0.923879532511287, -0.38268343236509, -0.99144486137381, -0.130526192220052, -0.99144486137381, 0.130526192220051, -0.923879532511287, 0.38268343236509,
        -0.793353340291235, 0.608761429008721, -0.608761429008721, 0.793353340291235, -0.38268343236509, 0.923879532511287, -0.130526192220052, 0.99144486137381,
        0.130526192220052, 0.99144486137381, 0.38268343236509, 0.923879532511287, 0.608761429008721, 0.793353340291235, 0.793353340291235, 0.608761429008721,
        0.923879532511287, 0.38268343236509, 0.99144486137381, 0.130526192220051, 0.99144486137381, -0.130526192220051, 0.923879532511287, -0.38268343236509,
        0.793353340291235, -0.60876142900872, 0.608761429008721, -0.793353340291235, 0.38268343236509, -0.923879532511287, 0.130526192220052, -0.99144486137381,
        -0.130526192220052, -0.99144486137381, -0.38268343236509, -0.923879532511287, -0.608761429008721, -0.793353340291235, -0.793353340291235, -0.608761429008721,
        -0.923879532511287, -0.38268343236509, -0.99144486137381, -0.130526192220052, -0.99144486137381, 0.130526192220051, -0.923879532511287, 0.38268343236509,
        -0.793353340291235, 0.608761429008721, -0.608761429008721, 0.793353340291235, -0.38268343236509, 0.923879532511287, -0.130526192220052, 0.99144486137381,
        0.38268343236509, 0.923879532511287, 0.923879532511287, 0.38268343236509, 0.923879532511287, -0.38268343236509, 0.38268343236509, -0.923879532511287,
        -0.38268343236509, -0.923879532511287, -0.923879532511287, -0.38268343236509, -0.923879532511287, 0.38268343236509, -0.38268343236509, 0.923879532511287,
    ];

    // prettier-ignore
    _RandVecs2D = [
        -0.2700222198, -0.9628540911, 0.3863092627, -0.9223693152, 0.04444859006, -0.999011673, -0.5992523158, -0.8005602176, -0.7819280288, 0.6233687174, 0.9464672271, 0.3227999196, -0.6514146797, -0.7587218957, 0.9378472289, 0.347048376,
        -0.8497875957, -0.5271252623, -0.879042592, 0.4767432447, -0.892300288, -0.4514423508, -0.379844434, -0.9250503802, -0.9951650832, 0.0982163789, 0.7724397808, -0.6350880136, 0.7573283322, -0.6530343002, -0.9928004525, -0.119780055,
        -0.0532665713, 0.9985803285, 0.9754253726, -0.2203300762, -0.7665018163, 0.6422421394, 0.991636706, 0.1290606184, -0.994696838, 0.1028503788, -0.5379205513, -0.84299554, 0.5022815471, -0.8647041387, 0.4559821461, -0.8899889226,
        -0.8659131224, -0.5001944266, 0.0879458407, -0.9961252577, -0.5051684983, 0.8630207346, 0.7753185226, -0.6315704146, -0.6921944612, 0.7217110418, -0.5191659449, -0.8546734591, 0.8978622882, -0.4402764035, -0.1706774107, 0.9853269617,
        -0.9353430106, -0.3537420705, -0.9992404798, 0.03896746794, -0.2882064021, -0.9575683108, -0.9663811329, 0.2571137995, -0.8759714238, -0.4823630009, -0.8303123018, -0.5572983775, 0.05110133755, -0.9986934731, -0.8558373281, -0.5172450752,
        0.09887025282, 0.9951003332, 0.9189016087, 0.3944867976, -0.2439375892, -0.9697909324, -0.8121409387, -0.5834613061, -0.9910431363, 0.1335421355, 0.8492423985, -0.5280031709, -0.9717838994, -0.2358729591, 0.9949457207, 0.1004142068,
        0.6241065508, -0.7813392434, 0.662910307, 0.7486988212, -0.7197418176, 0.6942418282, -0.8143370775, -0.5803922158, 0.104521054, -0.9945226741, -0.1065926113, -0.9943027784, 0.445799684, -0.8951327509, 0.105547406, 0.9944142724,
        -0.992790267, 0.1198644477, -0.8334366408, 0.552615025, 0.9115561563, -0.4111755999, 0.8285544909, -0.5599084351, 0.7217097654, -0.6921957921, 0.4940492677, -0.8694339084, -0.3652321272, -0.9309164803, -0.9696606758, 0.2444548501,
        0.08925509731, -0.996008799, 0.5354071276, -0.8445941083, -0.1053576186, 0.9944343981, -0.9890284586, 0.1477251101, 0.004856104961, 0.9999882091, 0.9885598478, 0.1508291331, 0.9286129562, -0.3710498316, -0.5832393863, -0.8123003252,
        0.3015207509, 0.9534596146, -0.9575110528, 0.2883965738, 0.9715802154, -0.2367105511, 0.229981792, 0.9731949318, 0.955763816, -0.2941352207, 0.740956116, 0.6715534485, -0.9971513787, -0.07542630764, 0.6905710663, -0.7232645452,
        -0.290713703, -0.9568100872, 0.5912777791, -0.8064679708, -0.9454592212, -0.325740481, 0.6664455681, 0.74555369, 0.6236134912, 0.7817328275, 0.9126993851, -0.4086316587, -0.8191762011, 0.5735419353, -0.8812745759, -0.4726046147,
        0.9953313627, 0.09651672651, 0.9855650846, -0.1692969699, -0.8495980887, 0.5274306472, 0.6174853946, -0.7865823463, 0.8508156371, 0.52546432, 0.9985032451, -0.05469249926, 0.1971371563, -0.9803759185, 0.6607855748, -0.7505747292,
        -0.03097494063, 0.9995201614, -0.6731660801, 0.739491331, -0.7195018362, -0.6944905383, 0.9727511689, 0.2318515979, 0.9997059088, -0.0242506907, 0.4421787429, -0.8969269532, 0.9981350961, -0.061043673, -0.9173660799, -0.3980445648,
        -0.8150056635, -0.5794529907, -0.8789331304, 0.4769450202, 0.0158605829, 0.999874213, -0.8095464474, 0.5870558317, -0.9165898907, -0.3998286786, -0.8023542565, 0.5968480938, -0.5176737917, 0.8555780767, -0.8154407307, -0.5788405779,
        0.4022010347, -0.9155513791, -0.9052556868, -0.4248672045, 0.7317445619, 0.6815789728, -0.5647632201, -0.8252529947, -0.8403276335, -0.5420788397, -0.9314281527, 0.363925262, 0.5238198472, 0.8518290719, 0.7432803869, -0.6689800195,
        -0.985371561, -0.1704197369, 0.4601468731, 0.88784281, 0.825855404, 0.5638819483, 0.6182366099, 0.7859920446, 0.8331502863, -0.553046653, 0.1500307506, 0.9886813308, -0.662330369, -0.7492119075, -0.668598664, 0.743623444,
        0.7025606278, 0.7116238924, -0.5419389763, -0.8404178401, -0.3388616456, 0.9408362159, 0.8331530315, 0.5530425174, -0.2989720662, -0.9542618632, 0.2638522993, 0.9645630949, 0.124108739, -0.9922686234, -0.7282649308, -0.6852956957,
        0.6962500149, 0.7177993569, -0.9183535368, 0.3957610156, -0.6326102274, -0.7744703352, -0.9331891859, -0.359385508, -0.1153779357, -0.9933216659, 0.9514974788, -0.3076565421, -0.08987977445, -0.9959526224, 0.6678496916, 0.7442961705,
        0.7952400393, -0.6062947138, -0.6462007402, -0.7631674805, -0.2733598753, 0.9619118351, 0.9669590226, -0.254931851, -0.9792894595, 0.2024651934, -0.5369502995, -0.8436138784, -0.270036471, -0.9628500944, -0.6400277131, 0.7683518247,
        -0.7854537493, -0.6189203566, 0.06005905383, -0.9981948257, -0.02455770378, 0.9996984141, -0.65983623, 0.751409442, -0.6253894466, -0.7803127835, -0.6210408851, -0.7837781695, 0.8348888491, 0.5504185768, -0.1592275245, 0.9872419133,
        0.8367622488, 0.5475663786, -0.8675753916, -0.4973056806, -0.2022662628, -0.9793305667, 0.9399189937, 0.3413975472, 0.9877404807, -0.1561049093, -0.9034455656, 0.4287028224, 0.1269804218, -0.9919052235, -0.3819600854, 0.924178821,
        0.9754625894, 0.2201652486, -0.3204015856, -0.9472818081, -0.9874760884, 0.1577687387, 0.02535348474, -0.9996785487, 0.4835130794, -0.8753371362, -0.2850799925, -0.9585037287, -0.06805516006, -0.99768156, -0.7885244045, -0.6150034663,
        0.3185392127, -0.9479096845, 0.8880043089, 0.4598351306, 0.6476921488, -0.7619021462, 0.9820241299, 0.1887554194, 0.9357275128, -0.3527237187, -0.8894895414, 0.4569555293, 0.7922791302, 0.6101588153, 0.7483818261, 0.6632681526,
        -0.7288929755, -0.6846276581, 0.8729032783, -0.4878932944, 0.8288345784, 0.5594937369, 0.08074567077, 0.9967347374, 0.9799148216, -0.1994165048, -0.580730673, -0.8140957471, -0.4700049791, -0.8826637636, 0.2409492979, 0.9705377045,
        0.9437816757, -0.3305694308, -0.8927998638, -0.4504535528, -0.8069622304, 0.5906030467, 0.06258973166, 0.9980393407, -0.9312597469, 0.3643559849, 0.5777449785, 0.8162173362, -0.3360095855, -0.941858566, 0.697932075, -0.7161639607,
        -0.002008157227, -0.9999979837, -0.1827294312, -0.9831632392, -0.6523911722, 0.7578824173, -0.4302626911, -0.9027037258, -0.9985126289, -0.05452091251, -0.01028102172, -0.9999471489, -0.4946071129, 0.8691166802, -0.2999350194, 0.9539596344,
        0.8165471961, 0.5772786819, 0.2697460475, 0.962931498, -0.7306287391, -0.6827749597, -0.7590952064, -0.6509796216, -0.907053853, 0.4210146171, -0.5104861064, -0.8598860013, 0.8613350597, 0.5080373165, 0.5007881595, -0.8655698812,
        -0.654158152, 0.7563577938, -0.8382755311, -0.545246856, 0.6940070834, 0.7199681717, 0.06950936031, 0.9975812994, 0.1702942185, -0.9853932612, 0.2695973274, 0.9629731466, 0.5519612192, -0.8338697815, 0.225657487, -0.9742067022,
        0.4215262855, -0.9068161835, 0.4881873305, -0.8727388672, -0.3683854996, -0.9296731273, -0.9825390578, 0.1860564427, 0.81256471, 0.5828709909, 0.3196460933, -0.9475370046, 0.9570913859, 0.2897862643, -0.6876655497, -0.7260276109,
        -0.9988770922, -0.047376731, -0.1250179027, 0.992154486, -0.8280133617, 0.560708367, 0.9324863769, -0.3612051451, 0.6394653183, 0.7688199442, -0.01623847064, -0.9998681473, -0.9955014666, -0.09474613458, -0.81453315, 0.580117012,
        0.4037327978, -0.9148769469, 0.9944263371, 0.1054336766, -0.1624711654, 0.9867132919, -0.9949487814, -0.100383875, -0.6995302564, 0.7146029809, 0.5263414922, -0.85027327, -0.5395221479, 0.841971408, 0.6579370318, 0.7530729462,
        0.01426758847, -0.9998982128, -0.6734383991, 0.7392433447, 0.639412098, -0.7688642071, 0.9211571421, 0.3891908523, -0.146637214, -0.9891903394, -0.782318098, 0.6228791163, -0.5039610839, -0.8637263605, -0.7743120191, -0.6328039957,
    ];

    // prettier-ignore
    _Gradients3D = [
        0, 1, 1, 0, 0, -1, 1, 0, 0, 1, -1, 0, 0, -1, -1, 0,
        1, 0, 1, 0, -1, 0, 1, 0, 1, 0, -1, 0, -1, 0, -1, 0,
        1, 1, 0, 0, -1, 1, 0, 0, 1, -1, 0, 0, -1, -1, 0, 0,
        0, 1, 1, 0, 0, -1, 1, 0, 0, 1, -1, 0, 0, -1, -1, 0,
        1, 0, 1, 0, -1, 0, 1, 0, 1, 0, -1, 0, -1, 0, -1, 0,
        1, 1, 0, 0, -1, 1, 0, 0, 1, -1, 0, 0, -1, -1, 0, 0,
        0, 1, 1, 0, 0, -1, 1, 0, 0, 1, -1, 0, 0, -1, -1, 0,
        1, 0, 1, 0, -1, 0, 1, 0, 1, 0, -1, 0, -1, 0, -1, 0,
        1, 1, 0, 0, -1, 1, 0, 0, 1, -1, 0, 0, -1, -1, 0, 0,
        0, 1, 1, 0, 0, -1, 1, 0, 0, 1, -1, 0, 0, -1, -1, 0,
        1, 0, 1, 0, -1, 0, 1, 0, 1, 0, -1, 0, -1, 0, -1, 0,
        1, 1, 0, 0, -1, 1, 0, 0, 1, -1, 0, 0, -1, -1, 0, 0,
        0, 1, 1, 0, 0, -1, 1, 0, 0, 1, -1, 0, 0, -1, -1, 0,
        1, 0, 1, 0, -1, 0, 1, 0, 1, 0, -1, 0, -1, 0, -1, 0,
        1, 1, 0, 0, -1, 1, 0, 0, 1, -1, 0, 0, -1, -1, 0, 0,
        1, 1, 0, 0, 0, -1, 1, 0, -1, 1, 0, 0, 0, -1, -1, 0
    ];

    // prettier-ignore
    _RandVecs3D = [
        -0.7292736885, -0.6618439697, 0.1735581948, 0, 0.790292081, -0.5480887466, -0.2739291014, 0, 0.7217578935, 0.6226212466, -0.3023380997, 0, 0.565683137, -0.8208298145, -0.0790000257, 0, 0.760049034, -0.5555979497, -0.3370999617, 0, 0.3713945616, 0.5011264475, 0.7816254623, 0, -0.1277062463, -0.4254438999, -0.8959289049, 0, -0.2881560924, -0.5815838982, 0.7607405838, 0,
        0.5849561111, -0.662820239, -0.4674352136, 0, 0.3307171178, 0.0391653737, 0.94291689, 0, 0.8712121778, -0.4113374369, -0.2679381538, 0, 0.580981015, 0.7021915846, 0.4115677815, 0, 0.503756873, 0.6330056931, -0.5878203852, 0, 0.4493712205, 0.601390195, 0.6606022552, 0, -0.6878403724, 0.09018890807, -0.7202371714, 0, -0.5958956522, -0.6469350577, 0.475797649, 0,
        -0.5127052122, 0.1946921978, -0.8361987284, 0, -0.9911507142, -0.05410276466, -0.1212153153, 0, -0.2149721042, 0.9720882117, -0.09397607749, 0, -0.7518650936, -0.5428057603, 0.3742469607, 0, 0.5237068895, 0.8516377189, -0.02107817834, 0, 0.6333504779, 0.1926167129, -0.7495104896, 0, -0.06788241606, 0.3998305789, 0.9140719259, 0, -0.5538628599, -0.4729896695, -0.6852128902, 0,
        -0.7261455366, -0.5911990757, 0.3509933228, 0, -0.9229274737, -0.1782808786, 0.3412049336, 0, -0.6968815002, 0.6511274338, 0.3006480328, 0, 0.9608044783, -0.2098363234, -0.1811724921, 0, 0.06817146062, -0.9743405129, 0.2145069156, 0, -0.3577285196, -0.6697087264, -0.6507845481, 0, -0.1868621131, 0.7648617052, -0.6164974636, 0, -0.6541697588, 0.3967914832, 0.6439087246, 0,
        0.6993340405, -0.6164538506, 0.3618239211, 0, -0.1546665739, 0.6291283928, 0.7617583057, 0, -0.6841612949, -0.2580482182, -0.6821542638, 0, 0.5383980957, 0.4258654885, 0.7271630328, 0, -0.5026987823, -0.7939832935, -0.3418836993, 0, 0.3202971715, 0.2834415347, 0.9039195862, 0, 0.8683227101, -0.0003762656404, -0.4959995258, 0, 0.791120031, -0.08511045745, 0.6057105799, 0,
        -0.04011016052, -0.4397248749, 0.8972364289, 0, 0.9145119872, 0.3579346169, -0.1885487608, 0, -0.9612039066, -0.2756484276, 0.01024666929, 0, 0.6510361721, -0.2877799159, -0.7023778346, 0, -0.2041786351, 0.7365237271, 0.644859585, 0, -0.7718263711, 0.3790626912, 0.5104855816, 0, -0.3060082741, -0.7692987727, 0.5608371729, 0, 0.454007341, -0.5024843065, 0.7357899537, 0,
        0.4816795475, 0.6021208291, -0.6367380315, 0, 0.6961980369, -0.3222197429, 0.641469197, 0, -0.6532160499, -0.6781148932, 0.3368515753, 0, 0.5089301236, -0.6154662304, -0.6018234363, 0, -0.1635919754, -0.9133604627, -0.372840892, 0, 0.52408019, -0.8437664109, 0.1157505864, 0, 0.5902587356, 0.4983817807, -0.6349883666, 0, 0.5863227872, 0.494764745, 0.6414307729, 0,
        0.6779335087, 0.2341345225, 0.6968408593, 0, 0.7177054546, -0.6858979348, 0.120178631, 0, -0.5328819713, -0.5205125012, 0.6671608058, 0, -0.8654874251, -0.0700727088, -0.4960053754, 0, -0.2861810166, 0.7952089234, 0.5345495242, 0, -0.04849529634, 0.9810836427, -0.1874115585, 0, -0.6358521667, 0.6058348682, 0.4781800233, 0, 0.6254794696, -0.2861619734, 0.7258696564, 0,
        -0.2585259868, 0.5061949264, -0.8227581726, 0, 0.02136306781, 0.5064016808, -0.8620330371, 0, 0.200111773, 0.8599263484, 0.4695550591, 0, 0.4743561372, 0.6014985084, -0.6427953014, 0, 0.6622993731, -0.5202474575, -0.5391679918, 0, 0.08084972818, -0.6532720452, 0.7527940996, 0, -0.6893687501, 0.0592860349, 0.7219805347, 0, -0.1121887082, -0.9673185067, 0.2273952515, 0,
        0.7344116094, 0.5979668656, -0.3210532909, 0, 0.5789393465, -0.2488849713, 0.7764570201, 0, 0.6988182827, 0.3557169806, -0.6205791146, 0, -0.8636845529, -0.2748771249, -0.4224826141, 0, -0.4247027957, -0.4640880967, 0.777335046, 0, 0.5257722489, -0.8427017621, 0.1158329937, 0, 0.9343830603, 0.316302472, -0.1639543925, 0, -0.1016836419, -0.8057303073, -0.5834887393, 0,
        -0.6529238969, 0.50602126, -0.5635892736, 0, -0.2465286165, -0.9668205684, -0.06694497494, 0, -0.9776897119, -0.2099250524, -0.007368825344, 0, 0.7736893337, 0.5734244712, 0.2694238123, 0, -0.6095087895, 0.4995678998, 0.6155736747, 0, 0.5794535482, 0.7434546771, 0.3339292269, 0, -0.8226211154, 0.08142581855, 0.5627293636, 0, -0.510385483, 0.4703667658, 0.7199039967, 0,
        -0.5764971849, -0.07231656274, -0.8138926898, 0, 0.7250628871, 0.3949971505, -0.5641463116, 0, -0.1525424005, 0.4860840828, -0.8604958341, 0, -0.5550976208, -0.4957820792, 0.667882296, 0, -0.1883614327, 0.9145869398, 0.357841725, 0, 0.7625556724, -0.5414408243, -0.3540489801, 0, -0.5870231946, -0.3226498013, -0.7424963803, 0, 0.3051124198, 0.2262544068, -0.9250488391, 0,
        0.6379576059, 0.577242424, -0.5097070502, 0, -0.5966775796, 0.1454852398, -0.7891830656, 0, -0.658330573, 0.6555487542, -0.3699414651, 0, 0.7434892426, 0.2351084581, 0.6260573129, 0, 0.5562114096, 0.8264360377, -0.0873632843, 0, -0.3028940016, -0.8251527185, 0.4768419182, 0, 0.1129343818, -0.985888439, -0.1235710781, 0, 0.5937652891, -0.5896813806, 0.5474656618, 0,
        0.6757964092, -0.5835758614, -0.4502648413, 0, 0.7242302609, -0.1152719764, 0.6798550586, 0, -0.9511914166, 0.0753623979, -0.2992580792, 0, 0.2539470961, -0.1886339355, 0.9486454084, 0, 0.571433621, -0.1679450851, -0.8032795685, 0, -0.06778234979, 0.3978269256, 0.9149531629, 0, 0.6074972649, 0.733060024, -0.3058922593, 0, -0.5435478392, 0.1675822484, 0.8224791405, 0,
        -0.5876678086, -0.3380045064, -0.7351186982, 0, -0.7967562402, 0.04097822706, -0.6029098428, 0, -0.1996350917, 0.8706294745, 0.4496111079, 0, -0.02787660336, -0.9106232682, -0.4122962022, 0, -0.7797625996, -0.6257634692, 0.01975775581, 0, -0.5211232846, 0.7401644346, -0.4249554471, 0, 0.8575424857, 0.4053272873, -0.3167501783, 0, 0.1045223322, 0.8390195772, -0.5339674439, 0,
        0.3501822831, 0.9242524096, -0.1520850155, 0, 0.1987849858, 0.07647613266, 0.9770547224, 0, 0.7845996363, 0.6066256811, -0.1280964233, 0, 0.09006737436, -0.9750989929, -0.2026569073, 0, -0.8274343547, -0.542299559, 0.1458203587, 0, -0.3485797732, -0.415802277, 0.840000362, 0, -0.2471778936, -0.7304819962, -0.6366310879, 0, -0.3700154943, 0.8577948156, 0.3567584454, 0,
        0.5913394901, -0.548311967, -0.5913303597, 0, 0.1204873514, -0.7626472379, -0.6354935001, 0, 0.616959265, 0.03079647928, 0.7863922953, 0, 0.1258156836, -0.6640829889, -0.7369967419, 0, -0.6477565124, -0.1740147258, -0.7417077429, 0, 0.6217889313, -0.7804430448, -0.06547655076, 0, 0.6589943422, -0.6096987708, 0.4404473475, 0, -0.2689837504, -0.6732403169, -0.6887635427, 0,
        -0.3849775103, 0.5676542638, 0.7277093879, 0, 0.5754444408, 0.8110471154, -0.1051963504, 0, 0.9141593684, 0.3832947817, 0.131900567, 0, -0.107925319, 0.9245493968, 0.3654593525, 0, 0.377977089, 0.3043148782, 0.8743716458, 0, -0.2142885215, -0.8259286236, 0.5214617324, 0, 0.5802544474, 0.4148098596, -0.7008834116, 0, -0.1982660881, 0.8567161266, -0.4761596756, 0,
        -0.03381553704, 0.3773180787, -0.9254661404, 0, -0.6867922841, -0.6656597827, 0.2919133642, 0, 0.7731742607, -0.2875793547, -0.5652430251, 0, -0.09655941928, 0.9193708367, -0.3813575004, 0, 0.2715702457, -0.9577909544, -0.09426605581, 0, 0.2451015704, -0.6917998565, -0.6792188003, 0, 0.977700782, -0.1753855374, 0.1155036542, 0, -0.5224739938, 0.8521606816, 0.02903615945, 0,
        -0.7734880599, -0.5261292347, 0.3534179531, 0, -0.7134492443, -0.269547243, 0.6467878011, 0, 0.1644037271, 0.5105846203, -0.8439637196, 0, 0.6494635788, 0.05585611296, 0.7583384168, 0, -0.4711970882, 0.5017280509, -0.7254255765, 0, -0.6335764307, -0.2381686273, -0.7361091029, 0, -0.9021533097, -0.270947803, -0.3357181763, 0, -0.3793711033, 0.872258117, 0.3086152025, 0,
        -0.6855598966, -0.3250143309, 0.6514394162, 0, 0.2900942212, -0.7799057743, -0.5546100667, 0, -0.2098319339, 0.85037073, 0.4825351604, 0, -0.4592603758, 0.6598504336, -0.5947077538, 0, 0.8715945488, 0.09616365406, -0.4807031248, 0, -0.6776666319, 0.7118504878, -0.1844907016, 0, 0.7044377633, 0.312427597, 0.637304036, 0, -0.7052318886, -0.2401093292, -0.6670798253, 0,
        0.081921007, -0.7207336136, -0.6883545647, 0, -0.6993680906, -0.5875763221, -0.4069869034, 0, -0.1281454481, 0.6419895885, 0.7559286424, 0, -0.6337388239, -0.6785471501, -0.3714146849, 0, 0.5565051903, -0.2168887573, -0.8020356851, 0, -0.5791554484, 0.7244372011, -0.3738578718, 0, 0.1175779076, -0.7096451073, 0.6946792478, 0, -0.6134619607, 0.1323631078, 0.7785527795, 0,
        0.6984635305, -0.02980516237, -0.715024719, 0, 0.8318082963, -0.3930171956, 0.3919597455, 0, 0.1469576422, 0.05541651717, -0.9875892167, 0, 0.708868575, -0.2690503865, 0.6520101478, 0, 0.2726053183, 0.67369766, -0.68688995, 0, -0.6591295371, 0.3035458599, -0.6880466294, 0, 0.4815131379, -0.7528270071, 0.4487723203, 0, 0.9430009463, 0.1675647412, -0.2875261255, 0,
        0.434802957, 0.7695304522, -0.4677277752, 0, 0.3931996188, 0.594473625, 0.7014236729, 0, 0.7254336655, -0.603925654, 0.3301814672, 0, 0.7590235227, -0.6506083235, 0.02433313207, 0, -0.8552768592, -0.3430042733, 0.3883935666, 0, -0.6139746835, 0.6981725247, 0.3682257648, 0, -0.7465905486, -0.5752009504, 0.3342849376, 0, 0.5730065677, 0.810555537, -0.1210916791, 0,
        -0.9225877367, -0.3475211012, -0.167514036, 0, -0.7105816789, -0.4719692027, -0.5218416899, 0, -0.08564609717, 0.3583001386, 0.929669703, 0, -0.8279697606, -0.2043157126, 0.5222271202, 0, 0.427944023, 0.278165994, 0.8599346446, 0, 0.5399079671, -0.7857120652, -0.3019204161, 0, 0.5678404253, -0.5495413974, -0.6128307303, 0, -0.9896071041, 0.1365639107, -0.04503418428, 0,
        -0.6154342638, -0.6440875597, 0.4543037336, 0, 0.1074204368, -0.7946340692, 0.5975094525, 0, -0.3595449969, -0.8885529948, 0.28495784, 0, -0.2180405296, 0.1529888965, 0.9638738118, 0, -0.7277432317, -0.6164050508, -0.3007234646, 0, 0.7249729114, -0.00669719484, 0.6887448187, 0, -0.5553659455, -0.5336586252, 0.6377908264, 0, 0.5137558015, 0.7976208196, -0.3160000073, 0,
        -0.3794024848, 0.9245608561, -0.03522751494, 0, 0.8229248658, 0.2745365933, -0.4974176556, 0, -0.5404114394, 0.6091141441, 0.5804613989, 0, 0.8036581901, -0.2703029469, 0.5301601931, 0, 0.6044318879, 0.6832968393, 0.4095943388, 0, 0.06389988817, 0.9658208605, -0.2512108074, 0, 0.1087113286, 0.7402471173, -0.6634877936, 0, -0.713427712, -0.6926784018, 0.1059128479, 0,
        0.6458897819, -0.5724548511, -0.5050958653, 0, -0.6553931414, 0.7381471625, 0.159995615, 0, 0.3910961323, 0.9188871375, -0.05186755998, 0, -0.4879022471, -0.5904376907, 0.6429111375, 0, 0.6014790094, 0.7707441366, -0.2101820095, 0, -0.5677173047, 0.7511360995, 0.3368851762, 0, 0.7858573506, 0.226674665, 0.5753666838, 0, -0.4520345543, -0.604222686, -0.6561857263, 0,
        0.002272116345, 0.4132844051, -0.9105991643, 0, -0.5815751419, -0.5162925989, 0.6286591339, 0, -0.03703704785, 0.8273785755, 0.5604221175, 0, -0.5119692504, 0.7953543429, -0.3244980058, 0, -0.2682417366, -0.9572290247, -0.1084387619, 0, -0.2322482736, -0.9679131102, -0.09594243324, 0, 0.3554328906, -0.8881505545, 0.2913006227, 0, 0.7346520519, -0.4371373164, 0.5188422971, 0,
        0.9985120116, 0.04659011161, -0.02833944577, 0, -0.3727687496, -0.9082481361, 0.1900757285, 0, 0.91737377, -0.3483642108, 0.1925298489, 0, 0.2714911074, 0.4147529736, -0.8684886582, 0, 0.5131763485, -0.7116334161, 0.4798207128, 0, -0.8737353606, 0.18886992, -0.4482350644, 0, 0.8460043821, -0.3725217914, 0.3814499973, 0, 0.8978727456, -0.1780209141, -0.4026575304, 0,
        0.2178065647, -0.9698322841, -0.1094789531, 0, -0.1518031304, -0.7788918132, -0.6085091231, 0, -0.2600384876, -0.4755398075, -0.8403819825, 0, 0.572313509, -0.7474340931, -0.3373418503, 0, -0.7174141009, 0.1699017182, -0.6756111411, 0, -0.684180784, 0.02145707593, -0.7289967412, 0, -0.2007447902, 0.06555605789, -0.9774476623, 0, -0.1148803697, -0.8044887315, 0.5827524187, 0,
        -0.7870349638, 0.03447489231, 0.6159443543, 0, -0.2015596421, 0.6859872284, 0.6991389226, 0, -0.08581082512, -0.10920836, -0.9903080513, 0, 0.5532693395, 0.7325250401, -0.396610771, 0, -0.1842489331, -0.9777375055, -0.1004076743, 0, 0.0775473789, -0.9111505856, 0.4047110257, 0, 0.1399838409, 0.7601631212, -0.6344734459, 0, 0.4484419361, -0.845289248, 0.2904925424, 0
    ];

    _PrimeX = 501125321;
    _PrimeY = 1136930381;
    _PrimeZ = 1720413743;

    /**
     * @private
     * @param {number} a
     * @param {number} b
     * @param {number} t
     * @returns {number}
     */
    static _Lerp(a, b, t) {
        return a + t * (b - a);
    }

    /**
     * @private
     * @param {number} t
     * @returns {number}
     */
    static _InterpHermite(t) {
        return t * t * (3 - 2 * t);
    }

    /**
     * @private
     * @param t
     * @returns {number}
     */
    static _InterpQuintic(t) {
        return t * t * t * (t * (t * 6 - 15) + 10);
    }

    /**
     * @private
     * @param {number} a
     * @param {number} b
     * @param {number} c
     * @param {number} d
     * @param {number} t
     * @returns {number}
     */
    static _CubicLerp(a, b, c, d, t) {
        let p = d - c - (a - b);
        return t * t * t * p + t * t * (a - b - p) + t * (c - a) + b;
    }

    /**
     * @private
     * @param {number} t
     * @returns {number}
     */
    static _PingPong(t) {
        t -= Math.trunc(t * 0.5) * 2;
        return t < 1 ? t : 2 - t;
    }

    /**
     * @private
     */
    _CalculateFractalBounding() {
        let gain = Math.abs(this._Gain);
        let amp = gain;
        let ampFractal = 1.0;
        for (let i = 1; i < this._Octaves; i++) {
            ampFractal += amp;
            amp *= gain;
        }
        this._FractalBounding = 1 / ampFractal;
    }

    /**
     * @private
     * @param {number} seed
     * @param {number} xPrimed
     * @param {number} yPrimed
     * @returns {number}
     */
    _HashR2(seed, xPrimed, yPrimed) {
        let hash = seed ^ xPrimed ^ yPrimed;
        hash = Math.imul(hash, 0x27d4eb2d);
        return hash;
    }

    /**
     *
     * @param {number} seed
     * @param {number} xPrimed
     * @param {number} yPrimed
     * @param {number} zPrimed
     * @returns {number}
     */
    _HashR3(seed, xPrimed, yPrimed, zPrimed){
        let hash = seed ^ xPrimed ^ yPrimed ^ zPrimed;
        hash = Math.imul(hash, 0x27d4eb2d);
        return hash;
    }

    /**
     * @private
     * @param {number} seed
     * @param {number} xPrimed
     * @param {number} yPrimed
     * @returns {number}
     */
    _ValCoordR2(seed, xPrimed, yPrimed) {
        let hash = this._HashR2(seed, xPrimed, yPrimed);

        hash = Math.imul(hash, hash);
        hash ^= hash << 19;
        return hash * (1 / 2147483648.0);
    }

    /**
     *
     * @param {number} seed
     * @param {number} xPrimed
     * @param {number} yPrimed
     * @param {number} zPrimed
     * @returns {number}
     */
    _ValCoordR3(seed, xPrimed, yPrimed, zPrimed){
        let hash = this._HashR3(seed, xPrimed, yPrimed, zPrimed);

        hash = Math.imul(hash, hash);
        hash ^= hash << 19;
        return hash * (1 / 2147483648.0);
    }

    /**
     *
     * @param {number} seed
     * @param {number} xPrimed
     * @param {number} yPrimed
     * @param {number} xd
     * @param {number} yd
     * @returns {number}
     */
    _GradCoordR2(seed, xPrimed, yPrimed, xd, yd) {
        let hash = this._HashR2(seed, xPrimed, yPrimed);
        hash ^= hash >> 15;
        hash &= 127 << 1;

        let xg = this._Gradients2D[hash];
        let yg = this._Gradients2D[hash | 1];

        return xd * xg + yd * yg;
    }

    /**
     *
     * @param {number} seed
     * @param {number} xPrimed
     * @param {number} yPrimed
     * @param {number} zPrimed
     * @param {number} xd
     * @param {number} yd
     * @param {number} zd
     * @returns {number}
     */
    _GradCoordR3(seed, xPrimed, yPrimed, zPrimed, xd, yd, zd) {
        let hash = this._HashR3(seed, xPrimed, yPrimed, zPrimed);
        hash ^= hash >> 15;
        hash &= 63 << 2;

        let xg = this._Gradients3D[hash];
        let yg = this._Gradients3D[hash | 1];
        let zg = this._Gradients3D[hash | 2];

        return xd * xg + yd * yg + zd * zg;
    }

    /**
     * @private
     * @param {number} seed
     * @param {number} x
     * @param {number} y
     * @returns {number}
     */
    _GenNoiseSingleR2(seed, x, y) {
        switch (this._NoiseType) {
            case FastNoiseLite.NoiseType.OpenSimplex2:
                return this._SingleOpenSimplex2R2(seed, x, y);
            case FastNoiseLite.NoiseType.OpenSimplex2S:
                return this._SingleOpenSimplex2SR2(seed, x, y);
            case FastNoiseLite.NoiseType.Cellular:
                return this._SingleCellularR2(seed, x, y);
            case FastNoiseLite.NoiseType.Perlin:
                return this._SinglePerlinR2(seed, x, y);
            case FastNoiseLite.NoiseType.ValueCubic:
                return this._SingleValueCubicR2(seed, x, y);
            case FastNoiseLite.NoiseType.Value:
                return this._SingleValueR2(seed, x, y);
            default:
                return 0;
        }
    }

    /**
     * @private
     * @param {number} seed
     * @param {number} x
     * @param {number} y
     * @param {number} z
     * @returns {number}
     */
    _GenNoiseSingleR3(seed, x, y, z){
        switch (this._NoiseType) {
            case FastNoiseLite.NoiseType.OpenSimplex2:
                return this._SingleOpenSimplex2R3(seed, x, y, z);
            case FastNoiseLite.NoiseType.OpenSimplex2S:
                return this._SingleOpenSimplex2SR3(seed, x, y, z);
            case FastNoiseLite.NoiseType.Cellular:
                return this._SingleCellularR3(seed, x, y, z);
            case FastNoiseLite.NoiseType.Perlin:
                return this._SinglePerlinR3(seed, x, y, z);
            case FastNoiseLite.NoiseType.ValueCubic:
                return this._SingleValueCubicR3(seed, x, y, z);
            case FastNoiseLite.NoiseType.Value:
                return this._SingleValueR3(seed, x, y, z);
            default:
                return 0;
        }
    }

    /**
     * @private
     */
    _UpdateTransformType3D() {
        switch (this._RotationType3D) {
            case FastNoiseLite.RotationType3D.ImproveXYPlanes:
                this._TransformType3D = FastNoiseLite.TransformType3D.ImproveXYPlanes;
                break;
            case FastNoiseLite.RotationType3D.ImproveXZPlanes:
                this._TransformType3D = FastNoiseLite.TransformType3D.ImproveXZPlanes;
                break;
            default:
                switch (this._NoiseType) {
                    case FastNoiseLite.NoiseType.OpenSimplex2:
                    case FastNoiseLite.NoiseType.OpenSimplex2S:
                        this._TransformType3D = FastNoiseLite.TransformType3D.DefaultOpenSimplex2;
                        break;
                    default:
                        this._TransformType3D = FastNoiseLite.TransformType3D.None;
                        break;
                }
                break;
        }
    }

    /**
     * @private
     */
    _UpdateWarpTransformType3D() {
        switch (this._RotationType3D) {
            case FastNoiseLite.RotationType3D.ImproveXYPlanes:
                this._WarpTransformType3D = FastNoiseLite.TransformType3D.ImproveXYPlanes;
                break;
            case FastNoiseLite.RotationType3D.ImproveXZPlanes:
                this._WarpTransformType3D = FastNoiseLite.TransformType3D.ImproveXZPlanes;
                break;
            default:
                switch (this._DomainWarpType) {
                    case FastNoiseLite.DomainWarpType.OpenSimplex2:
                    case FastNoiseLite.DomainWarpType.OpenSimplex2Reduced:
                        this._WarpTransformType3D = FastNoiseLite.TransformType3D.DefaultOpenSimplex2;
                        break;
                    default:
                        this._WarpTransformType3D = FastNoiseLite.TransformType3D.None;
                        break;
                }
                break;
        }
    }

    /**
     * @private
     * @param {number} x
     * @param {number} y
     * @returns {number}
     */
    _GenFractalFBmR2(x,y) {
        let seed = this._Seed;
        let sum = 0;
        let amp = this._FractalBounding;

        for (let i = 0; i < this._Octaves; i++) {
            let noise = this._GenNoiseSingleR2(seed++, x, y);
            sum += noise * amp;
            amp *= FastNoiseLite._Lerp(1.0, Math.min(noise + 1, 2) * 0.5, this._WeightedStrength);

            x *= this._Lacunarity;
            y *= this._Lacunarity;
            amp *= this._Gain;
        }
        return sum;
    }

    /**
     * @private
     * @param {number} x
     * @param {number} y
     * @param {number} z
     * @returns {number}
     */
    _GenFractalFBmR3(x,y,z){
        let seed = this._Seed;
        let sum = 0;
        let amp = this._FractalBounding;

        for (let i = 0; i < this._Octaves; i++) {
            let noise = this._GenNoiseSingleR3(seed++, x, y, z);
            sum += noise * amp;
            amp *= FastNoiseLite._Lerp(1.0, (noise + 1) * 0.5, this._WeightedStrength);

            x *= this._Lacunarity;
            y *= this._Lacunarity;
            z *= this._Lacunarity;
            amp *= this._Gain;
        }
        return sum;
    }

    /**
     * @private
     * @param {number} x
     * @param {number} y
     * @returns {number}
     */
    _GenFractalRidgedR2(x,y) {
        let seed = this._Seed;
        let sum = 0;
        let amp = this._FractalBounding;

        for (let i = 0; i < this._Octaves; i++) {
            let noise = Math.abs(this._GenNoiseSingleR2(seed++, x, y));
            sum += (noise * -2 + 1) * amp;
            amp *= FastNoiseLite._Lerp(1.0, 1 - noise, this._WeightedStrength);

            x *= this._Lacunarity;
            y *= this._Lacunarity;
            amp *= this._Gain;
        }
        return sum;
    }

    /**
     * @private
     * @param {number} x
     * @param {number} y
     * @param {number} z
     * @returns {number}
     */
    _GenFractalRidgedR3(x,y,z){
        let seed = this._Seed;
        let sum = 0;
        let amp = this._FractalBounding;

        for (let i = 0; i < this._Octaves; i++) {
            let noise = Math.abs(this._GenNoiseSingleR3(seed++, x, y, z));
            sum += (noise * -2 + 1) * amp;
            amp *= FastNoiseLite._Lerp(1.0, 1 - noise, this._WeightedStrength);

            x *= this._Lacunarity;
            y *= this._Lacunarity;
            z *= this._Lacunarity;
            amp *= this._Gain;
        }
        return sum;
    }

    /**
     * @private
     * @param {number} x
     * @param {number} y
     * @returns {number}
     */
    _GenFractalPingPongR2(x,y) {
        let seed = this._Seed;
        let sum = 0;
        let amp = this._FractalBounding;

        for (let i = 0; i < this._Octaves; i++) {
            let noise = FastNoiseLite._PingPong(
                (this._GenNoiseSingleR2(seed++, x, y) + 1) * this._PingPongStrength
            );
            sum += (noise - 0.5) * 2 * amp;
            amp *= FastNoiseLite._Lerp(1.0, noise, this._WeightedStrength);

            x *= this._Lacunarity;
            y *= this._Lacunarity;
            amp *= this._Gain;
        }
        return sum;
    }

    /**
     * @private
     * @param {number} x
     * @param {number} y
     * @param {number} z
     * @returns {number}
     */
    _GenFractalPingPongR3(x,y,z){
        let seed = this._Seed;
        let sum = 0;
        let amp = this._FractalBounding;

        for (let i = 0; i < this._Octaves; i++) {
            let noise = FastNoiseLite._PingPong(
                (this._GenNoiseSingleR3(seed++, x, y, z) + 1) * this._PingPongStrength
            );
            sum += (noise - 0.5) * 2 * amp;
            amp *= FastNoiseLite._Lerp(1.0, noise, this._WeightedStrength);

            x *= this._Lacunarity;
            y *= this._Lacunarity;
            z *= this._Lacunarity;
            amp *= this._Gain;
        }
        return sum;
    }

    /**
     *
     * @param {number} seed
     * @param {number} x
     * @param {number} y
     * @returns {number}
     */
    _SingleOpenSimplex2R2(seed,x,y) {
        const SQRT3 = 1.7320508075688772935274463415059;
        const G2 = (3 - SQRT3) / 6;

        let i = Math.floor(x);
        let j = Math.floor(y);
        let xi = x - i;
        let yi = y - j;

        let t = (xi + yi) * G2;
        let x0 = xi - t;
        let y0 = yi - t;

        i = Math.imul(i, this._PrimeX);
        j = Math.imul(j, this._PrimeY);

        let n0, n1, n2;

        let a = 0.5 - x0 * x0 - y0 * y0;

        if (a <= 0) {
            n0 = 0;
        } else {
            n0 = a * a * (a * a) * this._GradCoordR2(seed, i, j, x0, y0);
        }

        let c = 2 * (1 - 2 * G2) * (1 / G2 - 2) * t + (-2 * (1 - 2 * G2) * (1 - 2 * G2) + a);

        if (c <= 0) {
            n2 = 0;
        } else {
            let x2 = x0 + (2 * G2 - 1);
            let y2 = y0 + (2 * G2 - 1);
            n2 = c * c * (c * c) * this._GradCoordR2(seed, i + this._PrimeX, j + this._PrimeY, x2, y2);
        }

        if (y0 > x0) {
            let x1 = x0 + G2;
            let y1 = y0 + (G2 - 1);
            let b = 0.5 - x1 * x1 - y1 * y1;
            if (b <= 0) {
                n1 = 0;
            } else {
                n1 = b * b * (b * b) * this._GradCoordR2(seed, i, j + this._PrimeY, x1, y1);
            }
        } else {
            let x1 = x0 + (G2 - 1);
            let y1 = y0 + G2;
            let b = 0.5 - x1 * x1 - y1 * y1;
            if (b <= 0) {
                n1 = 0;
            } else {
                n1 = b * b * (b * b) * this._GradCoordR2(seed, i + this._PrimeX, j, x1, y1);
            }
        }
        return (n0 + n1 + n2) * 99.83685446303647;
    }

    /**
     * @private
     * @param {number} seed
     * @param {number} x
     * @param {number} y
     * @param {number} z
     * @returns {number}
     */
    _SingleOpenSimplex2R3(seed,x,y,z){
        let i = Math.round(x);
        let j = Math.round(y);
        let k = Math.round(z);
        let x0 = x - i;
        let y0 = y - j;
        let z0 = z - k;

        let yNSign = Math.trunc((-1.0 - y0) | 1);
        let xNSign = Math.trunc((-1.0 - x0) | 1);
        let zNSign = Math.trunc((-1.0 - z0) | 1);

        let ax0 = xNSign * -x0;
        let ay0 = yNSign * -y0;
        let az0 = zNSign * -z0;
        i = Math.imul(i, this._PrimeX);
        j = Math.imul(j, this._PrimeY);
        k = Math.imul(k, this._PrimeZ);

        let value = 0;
        let a = 0.6 - x0 * x0 - (y0 * y0 + z0 * z0);

        for (let l = 0; ; l++) {
            if (a > 0) {
                value += a * a * (a * a) * this._GradCoordR3(seed, i, j, k, x0, y0, z0);
            }

            if (ax0 >= ay0 && ax0 >= az0) {
                let b = a + ax0 + ax0;
                if (b > 1) {
                    b -= 1;
                    value +=
                        b *
                        b *
                        (b * b) *
                        this._GradCoordR3(
                            seed,
                            i - xNSign * this._PrimeX,
                            j,
                            k,
                            x0 + xNSign,
                            y0,
                            z0
                        );
                }
            } else if (ay0 > ax0 && ay0 >= az0) {
                let b = a + ay0 + ay0;
                if (b > 1) {
                    b -= 1;
                    value +=
                        b *
                        b *
                        (b * b) *
                        this._GradCoordR3(
                            seed,
                            i,
                            j - yNSign * this._PrimeY,
                            k,
                            x0,
                            y0 + yNSign,
                            z0
                        );
                }
            } else {
                let b = a + az0 + az0;
                if (b > 1) {
                    b -= 1;
                    value +=
                        b *
                        b *
                        (b * b) *
                        this._GradCoordR3(
                            seed,
                            i,
                            j,
                            k - zNSign * this._PrimeZ,
                            x0,
                            y0,
                            z0 + zNSign
                        );
                }
            }

            if (l === 1) {
                break;
            }

            ax0 = 0.5 - ax0;
            ay0 = 0.5 - ay0;
            az0 = 0.5 - az0;

            x0 = xNSign * ax0;
            y0 = yNSign * ay0;
            z0 = zNSign * az0;

            a += 0.75 - ax0 - (ay0 + az0);

            i += (xNSign >> 1) & this._PrimeX;
            j += (yNSign >> 1) & this._PrimeY;
            k += (zNSign >> 1) & this._PrimeZ;

            xNSign = -xNSign;
            yNSign = -yNSign;
            zNSign = -zNSign;

            seed = ~seed;
        }
        return value * 32.69428253173828125;
    }

    /**
     * @private
     * @param {number} seed
     * @param {number} x
     * @param {number} y
     * @returns {number}
     */
    _SingleOpenSimplex2SR2(seed,x,y) {
        // 2D OpenSimplex2S case is a modified 2D simplex noise.

        const SQRT3 = 1.7320508075688772935274463415059;
        const G2 = (3 - SQRT3) / 6;

        /*
         * --- Skew moved to TransformNoiseCoordinate method ---
         * final FNLfloat F2 = 0.5f * (SQRT3 - 1);
         * FNLfloat s = (x + y) * F2;
         * x += s; y += s;
         */

        let i = Math.floor(x);
        let j = Math.floor(y);
        let xi = x - i;
        let yi = y - j;

        i = Math.imul(i, this._PrimeX);
        j = Math.imul(j, this._PrimeY);
        let i1 = i + this._PrimeX;
        let j1 = j + this._PrimeY;

        let t = (xi + yi) * G2;
        let x0 = xi - t;
        let y0 = yi - t;

        let a0 = 2.0 / 3.0 - x0 * x0 - y0 * y0;
        let value = a0 * a0 * (a0 * a0) * this._GradCoordR2(seed, i, j, x0, y0);
        let a1 = 2 * (1 - 2 * G2) * (1 / G2 - 2) * t + (-2 * (1 - 2 * G2) * (1 - 2 * G2) + a0);
        let x1 = x0 - (1 - 2 * G2);
        let y1 = y0 - (1 - 2 * G2);
        value += a1 * a1 * (a1 * a1) * this._GradCoordR2(seed, i1, j1, x1, y1);

        // Nested conditionals were faster than compact bit logic/arithmetic.
        let xmyi = xi - yi;
        if (t > G2) {
            if (xi + xmyi > 1) {
                let x2 = x0 + (3 * G2 - 2);
                let y2 = y0 + (3 * G2 - 1);
                let a2 = 2.0 / 3.0 - x2 * x2 - y2 * y2;
                if (a2 > 0) {
                    value +=
                        a2 *
                        a2 *
                        (a2 * a2) *
                        this._GradCoordR2(seed, i + (this._PrimeX << 1), j + this._PrimeY, x2, y2);
                }
            } else {
                let x2 = x0 + G2;
                let y2 = y0 + (G2 - 1);
                let a2 = 2.0 / 3.0 - x2 * x2 - y2 * y2;
                if (a2 > 0) {
                    value +=
                        a2 * a2 * (a2 * a2) * this._GradCoordR2(seed, i, j + this._PrimeY, x2, y2);
                }
            }

            if (yi - xmyi > 1) {
                let x3 = x0 + (3 * G2 - 1);
                let y3 = y0 + (3 * G2 - 2);
                let a3 = 2.0 / 3.0 - x3 * x3 - y3 * y3;
                if (a3 > 0) {
                    value +=
                        a3 *
                        a3 *
                        (a3 * a3) *
                        this._GradCoordR2(seed, i + this._PrimeX, j + (this._PrimeY << 1), x3, y3);
                }
            } else {
                let x3 = x0 + (G2 - 1);
                let y3 = y0 + G2;
                let a3 = 2.0 / 3.0 - x3 * x3 - y3 * y3;
                if (a3 > 0) {
                    value +=
                        a3 * a3 * (a3 * a3) * this._GradCoordR2(seed, i + this._PrimeX, j, x3, y3);
                }
            }
        } else {
            if (xi + xmyi < 0) {
                let x2 = x0 + (1 - G2);
                let y2 = y0 - G2;
                let a2 = 2.0 / 3.0 - x2 * x2 - y2 * y2;
                if (a2 > 0) {
                    value +=
                        a2 * a2 * (a2 * a2) * this._GradCoordR2(seed, i - this._PrimeX, j, x2, y2);
                }
            } else {
                let x2 = x0 + (G2 - 1);
                let y2 = y0 + G2;
                let a2 = 2.0 / 3.0 - x2 * x2 - y2 * y2;
                if (a2 > 0) {
                    value +=
                        a2 * a2 * (a2 * a2) * this._GradCoordR2(seed, i + this._PrimeX, j, x2, y2);
                }
            }

            if (yi < xmyi) {
                let x2 = x0 - G2;
                let y2 = y0 - (G2 - 1);
                let a2 = 2.0 / 3.0 - x2 * x2 - y2 * y2;
                if (a2 > 0) {
                    value +=
                        a2 * a2 * (a2 * a2) * this._GradCoordR2(seed, i, j - this._PrimeY, x2, y2);
                }
            } else {
                let x2 = x0 + G2;
                let y2 = y0 + (G2 - 1);
                let a2 = 2.0 / 3.0 - x2 * x2 - y2 * y2;
                if (a2 > 0) {
                    value +=
                        a2 * a2 * (a2 * a2) * this._GradCoordR2(seed, i, j + this._PrimeY, x2, y2);
                }
            }
        }

        return value * 18.24196194486065;
    }

    /**
     * @private
     * @param {number} seed
     * @param {number} x
     * @param {number} y
     * @param {number} z
     * @returns {number}
     */
    _SingleOpenSimplex2SR3 (seed, x, y, z) {
        // 3D OpenSimplex2S case uses two offset rotated cube grids.

        /*
         * --- Rotation moved to TransformNoiseCoordinate method ---
         * final FNLfloat R3 = (FNLfloat)(2.0 / 3.0);
         * FNLfloat r = (x + y + z) * R3; // Rotation, not skew
         * x = r - x; y = r - y; z = r - z;
         */

        let i = Math.floor(x);
        let j = Math.floor(y);
        let k = Math.floor(z);
        let xi = x - i;
        let yi = y - j;
        let zi = z - k;

        i = Math.imul(i, this._PrimeX);
        j = Math.imul(j, this._PrimeY);
        k = Math.imul(k, this._PrimeZ);
        let seed2 = seed + 1293373;

        let xNMask = Math.trunc(-0.5 - xi);
        let yNMask = Math.trunc(-0.5 - yi);
        let zNMask = Math.trunc(-0.5 - zi);

        let x0 = xi + xNMask;
        let y0 = yi + yNMask;
        let z0 = zi + zNMask;
        let a0 = 0.75 - x0 * x0 - y0 * y0 - z0 * z0;
        let value =
            a0 *
            a0 *
            (a0 * a0) *
            this._GradCoordR3(
                seed,
                i + (xNMask & this._PrimeX),
                j + (yNMask & this._PrimeY),
                k + (zNMask & this._PrimeZ),
                x0,
                y0,
                z0
            );

        let x1 = xi - 0.5;
        let y1 = yi - 0.5;
        let z1 = zi - 0.5;
        let a1 = 0.75 - x1 * x1 - y1 * y1 - z1 * z1;
        value +=
            a1 *
            a1 *
            (a1 * a1) *
            this._GradCoordR3(seed2, i + this._PrimeX, j + this._PrimeY, k + this._PrimeZ, x1, y1, z1);

        let xAFlipMask0 = ((xNMask | 1) << 1) * x1;
        let yAFlipMask0 = ((yNMask | 1) << 1) * y1;
        let zAFlipMask0 = ((zNMask | 1) << 1) * z1;
        let xAFlipMask1 = (-2 - (xNMask << 2)) * x1 - 1.0;
        let yAFlipMask1 = (-2 - (yNMask << 2)) * y1 - 1.0;
        let zAFlipMask1 = (-2 - (zNMask << 2)) * z1 - 1.0;

        let skip5 = false;
        let a2 = xAFlipMask0 + a0;
        if (a2 > 0) {
            let x2 = x0 - (xNMask | 1);
            value +=
                a2 *
                a2 *
                (a2 * a2) *
                this._GradCoordR3(
                    seed,
                    i + (~xNMask & this._PrimeX),
                    j + (yNMask & this._PrimeY),
                    k + (zNMask & this._PrimeZ),
                    x2,
                    y0,
                    z0
                );
        } else {
            let a3 = yAFlipMask0 + zAFlipMask0 + a0;

            if (a3 > 0) {
                let x3 = x0;
                let y3 = y0 - (yNMask | 1);
                let z3 = z0 - (zNMask | 1);
                value +=
                    a3 *
                    a3 *
                    (a3 * a3) *
                    this._GradCoordR3(
                        seed,
                        i + (xNMask & this._PrimeX),
                        j + (~yNMask & this._PrimeY),
                        k + (~zNMask & this._PrimeZ),
                        x3,
                        y3,
                        z3
                    );
            }

            let a4 = xAFlipMask1 + a1;
            if (a4 > 0) {
                let x4 = (xNMask | 1) + x1;
                value +=
                    a4 *
                    a4 *
                    (a4 * a4) *
                    this._GradCoordR3(
                        seed2,
                        i + (xNMask & (this._PrimeX * 2)),
                        j + this._PrimeY,
                        k + this._PrimeZ,
                        x4,
                        y1,
                        z1
                    );
                skip5 = true;
            }
        }

        let skip9 = false;
        let a6 = yAFlipMask0 + a0;
        if (a6 > 0) {
            let x6 = x0;
            let y6 = y0 - (yNMask | 1);
            value +=
                a6 *
                a6 *
                (a6 * a6) *
                this._GradCoordR3(
                    seed,
                    i + (xNMask & this._PrimeX),
                    j + (~yNMask & this._PrimeY),
                    k + (zNMask & this._PrimeZ),
                    x6,
                    y6,
                    z0
                );
        } else {
            let a7 = xAFlipMask0 + zAFlipMask0 + a0;
            if (a7 > 0) {
                let x7 = x0 - (xNMask | 1);
                let y7 = y0;
                let z7 = z0 - (zNMask | 1);
                value +=
                    a7 *
                    a7 *
                    (a7 * a7) *
                    this._GradCoordR3(
                        seed,
                        i + (~xNMask & this._PrimeX),
                        j + (yNMask & this._PrimeY),
                        k + (~zNMask & this._PrimeZ),
                        x7,
                        y7,
                        z7
                    );
            }

            let a8 = yAFlipMask1 + a1;
            if (a8 > 0) {
                let x8 = x1;
                let y8 = (yNMask | 1) + y1;
                value +=
                    a8 *
                    a8 *
                    (a8 * a8) *
                    this._GradCoordR3(
                        seed2,
                        i + this._PrimeX,
                        j + (yNMask & (this._PrimeY << 1)),
                        k + this._PrimeZ,
                        x8,
                        y8,
                        z1
                    );
                skip9 = true;
            }
        }

        let skipD = false;
        let aA = zAFlipMask0 + a0;
        if (aA > 0) {
            let xA = x0;
            let yA = y0;
            let zA = z0 - (zNMask | 1);
            value +=
                aA *
                aA *
                (aA * aA) *
                this._GradCoordR3(
                    seed,
                    i + (xNMask & this._PrimeX),
                    j + (yNMask & this._PrimeY),
                    k + (~zNMask & this._PrimeZ),
                    xA,
                    yA,
                    zA
                );
        } else {
            let aB = xAFlipMask0 + yAFlipMask0 + a0;
            if (aB > 0) {
                let xB = x0 - (xNMask | 1);
                let yB = y0 - (yNMask | 1);
                value +=
                    aB *
                    aB *
                    (aB * aB) *
                    this._GradCoordR3(
                        seed,
                        i + (~xNMask & this._PrimeX),
                        j + (~yNMask & this._PrimeY),
                        k + (zNMask & this._PrimeZ),
                        xB,
                        yB,
                        z0
                    );
            }

            let aC = zAFlipMask1 + a1;
            if (aC > 0) {
                let xC = x1;
                let yC = y1;
                let zC = (zNMask | 1) + z1;
                value +=
                    aC *
                    aC *
                    (aC * aC) *
                    this._GradCoordR3(
                        seed2,
                        i + this._PrimeX,
                        j + this._PrimeY,
                        k + (zNMask & (this._PrimeZ << 1)),
                        xC,
                        yC,
                        zC
                    );
                skipD = true;
            }
        }

        if (!skip5) {
            let a5 = yAFlipMask1 + zAFlipMask1 + a1;
            if (a5 > 0) {
                let x5 = x1;
                let y5 = (yNMask | 1) + y1;
                let z5 = (zNMask | 1) + z1;
                value +=
                    a5 *
                    a5 *
                    (a5 * a5) *
                    this._GradCoordR3(
                        seed2,
                        i + this._PrimeX,
                        j + (yNMask & (this._PrimeY << 1)),
                        k + (zNMask & (this._PrimeZ << 1)),
                        x5,
                        y5,
                        z5
                    );
            }
        }

        if (!skip9) {
            let a9 = xAFlipMask1 + zAFlipMask1 + a1;
            if (a9 > 0) {
                let x9 = (xNMask | 1) + x1;
                let y9 = y1;
                let z9 = (zNMask | 1) + z1;
                value +=
                    a9 *
                    a9 *
                    (a9 * a9) *
                    this._GradCoordR3(
                        seed2,
                        i + (xNMask & (this._PrimeX * 2)),
                        j + this._PrimeY,
                        k + (zNMask & (this._PrimeZ << 1)),
                        x9,
                        y9,
                        z9
                    );
            }
        }

        if (!skipD) {
            let aD = xAFlipMask1 + yAFlipMask1 + a1;
            if (aD > 0) {
                let xD = (xNMask | 1) + x1;
                let yD = (yNMask | 1) + y1;
                value +=
                    aD *
                    aD *
                    (aD * aD) *
                    this._GradCoordR3(
                        seed2,
                        i + (xNMask & (this._PrimeX << 1)),
                        j + (yNMask & (this._PrimeY << 1)),
                        k + this._PrimeZ,
                        xD,
                        yD,
                        z1
                    );
            }
        }

        return value * 9.046026385208288;
    }

    /**
     * @private
     * @param {number} seed
     * @param {number} x
     * @param {number} y
     * @returns {number}
     */
    _SingleCellularR2(seed,x,y) {
        /**
         *
         * @param {number} seed
         * @param {number} x
         * @param {number} y
         * @returns {number}
         */
        let xr = Math.round(x);
        let yr = Math.round(y);

        let distance0 = Number.MAX_VALUE;
        let distance1 = Number.MAX_VALUE;

        let closestHash = 0;

        let cellularJitter = 0.43701595 * this._CellularJitterModifier;

        let xPrimed = (xr - 1) * this._PrimeX;
        let yPrimedBase = (yr - 1) * this._PrimeY;

        switch (this._CellularDistanceFunction) {
            default:
            case FastNoiseLite.CellularDistanceFunction.Euclidean:
            case FastNoiseLite.CellularDistanceFunction.EuclideanSq:
                for (let xi = xr - 1; xi <= xr + 1; xi++) {
                    let yPrimed = yPrimedBase;

                    for (let yi = yr - 1; yi <= yr + 1; yi++) {
                        let hash = this._HashR2(seed, xPrimed, yPrimed);
                        let idx = hash & (255 << 1);

                        let vecX = xi - x + this._RandVecs2D[idx] * cellularJitter;
                        let vecY = yi - y + this._RandVecs2D[idx | 1] * cellularJitter;

                        let newDistance = vecX * vecX + vecY * vecY;

                        distance1 = Math.max(Math.min(distance1, newDistance), distance0);
                        if (newDistance < distance0) {
                            distance0 = newDistance;
                            closestHash = hash;
                        }
                        yPrimed += this._PrimeY;
                    }
                    xPrimed += this._PrimeX;
                }
                break;
            case FastNoiseLite.CellularDistanceFunction.Manhattan:
                for (let xi = xr - 1; xi <= xr + 1; xi++) {
                    let yPrimed = yPrimedBase;

                    for (let yi = yr - 1; yi <= yr + 1; yi++) {
                        let hash = this._HashR2(seed, xPrimed, yPrimed);
                        let idx = hash & (255 << 1);

                        let vecX = xi - x + this._RandVecs2D[idx] * cellularJitter;
                        let vecY = yi - y + this._RandVecs2D[idx | 1] * cellularJitter;

                        let newDistance = Math.abs(vecX) + Math.abs(vecY);

                        distance1 = Math.max(Math.min(distance1, newDistance), distance0);
                        if (newDistance < distance0) {
                            distance0 = newDistance;
                            closestHash = hash;
                        }
                        yPrimed += this._PrimeY;
                    }
                    xPrimed += this._PrimeX;
                }
                break;
            case FastNoiseLite.CellularDistanceFunction.Hybrid:
                for (let xi = xr - 1; xi <= xr + 1; xi++) {
                    let yPrimed = yPrimedBase;

                    for (let yi = yr - 1; yi <= yr + 1; yi++) {
                        let hash = this._HashR2(seed, xPrimed, yPrimed);
                        let idx = hash & (255 << 1);

                        let vecX = xi - x + this._RandVecs2D[idx] * cellularJitter;
                        let vecY = yi - y + this._RandVecs2D[idx | 1] * cellularJitter;

                        let newDistance =
                            Math.abs(vecX) + Math.abs(vecY) + (vecX * vecX + vecY * vecY);

                        distance1 = Math.max(Math.min(distance1, newDistance), distance0);
                        if (newDistance < distance0) {
                            distance0 = newDistance;
                            closestHash = hash;
                        }
                        yPrimed += this._PrimeY;
                    }
                    xPrimed += this._PrimeX;
                }
                break;
        }

        if (
            this._CellularDistanceFunction === FastNoiseLite.CellularDistanceFunction.Euclidean &&
            this._CellularReturnType !== FastNoiseLite.CellularReturnType.CellValue
        ) {
            distance0 = Math.sqrt(distance0);

            if (this._CellularReturnType !== FastNoiseLite.CellularReturnType.CellValue) {
                distance1 = Math.sqrt(distance1);
            }
        }

        switch (this._CellularReturnType) {
            case FastNoiseLite.CellularReturnType.CellValue:
                return closestHash * (1 / 2147483648.0);
            case FastNoiseLite.CellularReturnType.Distance:
                return distance0 - 1;
            case FastNoiseLite.CellularReturnType.Distance2:
                return distance1 - 1;
            case FastNoiseLite.CellularReturnType.Distance2Add:
                return (distance1 + distance0) * 0.5 - 1;
            case FastNoiseLite.CellularReturnType.Distance2Sub:
                return distance1 - distance0 - 1;
            case FastNoiseLite.CellularReturnType.Distance2Mul:
                return distance1 * distance0 * 0.5 - 1;
            case FastNoiseLite.CellularReturnType.Distance2Div:
                return distance0 / distance1 - 1;
            default:
                return 0;
        }

    }

    /**
     * @private
     * @param {number} seed
     * @param {number} x
     * @param {number} y
     * @param {number} z
     * @returns {number}
     */
    _SingleCellularR3 (seed, x, y, z) {
        let xr = Math.round(x);
        let yr = Math.round(y);
        let zr = Math.round(z);

        let distance0 = Number.MAX_VALUE;
        let distance1 = Number.MAX_VALUE;
        let closestHash = 0;

        let cellularJitter = 0.39614353 * this._CellularJitterModifier;

        let xPrimed = (xr - 1) * this._PrimeX;
        let yPrimedBase = (yr - 1) * this._PrimeY;
        let zPrimedBase = (zr - 1) * this._PrimeZ;

        switch (this._CellularDistanceFunction) {
            case FastNoiseLite.CellularDistanceFunction.Euclidean:
            case FastNoiseLite.CellularDistanceFunction.EuclideanSq:
                for (let xi = xr - 1; xi <= xr + 1; xi++) {
                    let yPrimed = yPrimedBase;

                    for (let yi = yr - 1; yi <= yr + 1; yi++) {
                        let zPrimed = zPrimedBase;

                        for (let zi = zr - 1; zi <= zr + 1; zi++) {
                            let hash = this._HashR3(seed, xPrimed, yPrimed, zPrimed);
                            let idx = hash & (255 << 2);

                            let vecX = xi - x + this._RandVecs3D[idx] * cellularJitter;
                            let vecY = yi - y + this._RandVecs3D[idx | 1] * cellularJitter;
                            let vecZ = zi - z + this._RandVecs3D[idx | 2] * cellularJitter;

                            let newDistance = vecX * vecX + vecY * vecY + vecZ * vecZ;

                            distance1 = Math.max(Math.min(distance1, newDistance), distance0);
                            if (newDistance < distance0) {
                                distance0 = newDistance;
                                closestHash = hash;
                            }
                            zPrimed += this._PrimeZ;
                        }
                        yPrimed += this._PrimeY;
                    }
                    xPrimed += this._PrimeX;
                }
                break;
            case FastNoiseLite.CellularDistanceFunction.Manhattan:
                for (let xi = xr - 1; xi <= xr + 1; xi++) {
                    let yPrimed = yPrimedBase;

                    for (let yi = yr - 1; yi <= yr + 1; yi++) {
                        let zPrimed = zPrimedBase;

                        for (let zi = zr - 1; zi <= zr + 1; zi++) {
                            let hash = this._HashR3(seed, xPrimed, yPrimed, zPrimed);
                            let idx = hash & (255 << 2);

                            let vecX = xi - x + this._RandVecs3D[idx] * cellularJitter;
                            let vecY = yi - y + this._RandVecs3D[idx | 1] * cellularJitter;
                            let vecZ = zi - z + this._RandVecs3D[idx | 2] * cellularJitter;

                            let newDistance = Math.abs(vecX) + Math.abs(vecY) + Math.abs(vecZ);

                            distance1 = Math.max(Math.min(distance1, newDistance), distance0);
                            if (newDistance < distance0) {
                                distance0 = newDistance;
                                closestHash = hash;
                            }
                            zPrimed += this._PrimeZ;
                        }
                        yPrimed += this._PrimeY;
                    }
                    xPrimed += this._PrimeX;
                }
                break;
            case FastNoiseLite.CellularDistanceFunction.Hybrid:
                for (let xi = xr - 1; xi <= xr + 1; xi++) {
                    let yPrimed = yPrimedBase;

                    for (let yi = yr - 1; yi <= yr + 1; yi++) {
                        let zPrimed = zPrimedBase;

                        for (let zi = zr - 1; zi <= zr + 1; zi++) {
                            let hash = this._HashR3(seed, xPrimed, yPrimed, zPrimed);
                            let idx = hash & (255 << 2);

                            let vecX = xi - x + this._RandVecs3D[idx] * cellularJitter;
                            let vecY = yi - y + this._RandVecs3D[idx | 1] * cellularJitter;
                            let vecZ = zi - z + this._RandVecs3D[idx | 2] * cellularJitter;

                            let newDistance =
                                Math.abs(vecX) +
                                Math.abs(vecY) +
                                Math.abs(vecZ) +
                                (vecX * vecX + vecY * vecY + vecZ * vecZ);

                            distance1 = Math.max(Math.min(distance1, newDistance), distance0);
                            if (newDistance < distance0) {
                                distance0 = newDistance;
                                closestHash = hash;
                            }
                            zPrimed += this._PrimeZ;
                        }
                        yPrimed += this._PrimeY;
                    }
                    xPrimed += this._PrimeX;
                }
                break;
            default:
                break;
        }

        if (
            this._CellularDistanceFunction === FastNoiseLite.CellularDistanceFunction.Euclidean &&
            this._CellularReturnType !== FastNoiseLite.CellularReturnType.CellValue
        ) {
            distance0 = Math.sqrt(distance0);

            if (this._CellularReturnType !== FastNoiseLite.CellularReturnType.CellValue) {
                distance1 = Math.sqrt(distance1);
            }
        }

        switch (this._CellularReturnType) {
            case FastNoiseLite.CellularReturnType.CellValue:
                return closestHash * (1 / 2147483648.0);
            case FastNoiseLite.CellularReturnType.Distance:
                return distance0 - 1;
            case FastNoiseLite.CellularReturnType.Distance2:
                return distance1 - 1;
            case FastNoiseLite.CellularReturnType.Distance2Add:
                return (distance1 + distance0) * 0.5 - 1;
            case FastNoiseLite.CellularReturnType.Distance2Sub:
                return distance1 - distance0 - 1;
            case FastNoiseLite.CellularReturnType.Distance2Mul:
                return distance1 * distance0 * 0.5 - 1;
            case FastNoiseLite.CellularReturnType.Distance2Div:
                return distance0 / distance1 - 1;
            default:
                return 0;
        }
    }

    /**
     * @private
     * @param {number} seed
     * @param {number} x
     * @param {number} y
     * @returns {number}
     */
    _SinglePerlinR2(seed, x, y) {
        let x0 = Math.floor(x);
        let y0 = Math.floor(y);

        let xd0 = x - x0;
        let yd0 = y - y0;
        let xd1 = xd0 - 1;
        let yd1 = yd0 - 1;

        let xs = FastNoiseLite._InterpQuintic(xd0);
        let ys = FastNoiseLite._InterpQuintic(yd0);

        x0 = Math.imul(x0, this._PrimeX);
        y0 = Math.imul(y0, this._PrimeY);
        let x1 = x0 + this._PrimeX;
        let y1 = y0 + this._PrimeY;

        let xf0 = FastNoiseLite._Lerp(
            this._GradCoordR2(seed, x0, y0, xd0, yd0),
            this._GradCoordR2(seed, x1, y0, xd1, yd0),
            xs
        );
        let xf1 = FastNoiseLite._Lerp(
            this._GradCoordR2(seed, x0, y1, xd0, yd1),
            this._GradCoordR2(seed, x1, y1, xd1, yd1),
            xs
        );

        return FastNoiseLite._Lerp(xf0, xf1, ys) * 1.4247691104677813;
    }

    /**
     * @private
     * @param {number} seed
     * @param {number} x
     * @param {number} y
     * @param {number} z
     * @returns {number}
     */
    _SinglePerlinR3 (seed, x, y, z) {
        let x0 = Math.floor(x);
        let y0 = Math.floor(y);
        let z0 = Math.floor(z);

        let xd0 = x - x0;
        let yd0 = y - y0;
        let zd0 = z - z0;
        let xd1 = xd0 - 1;
        let yd1 = yd0 - 1;
        let zd1 = zd0 - 1;

        let xs = FastNoiseLite._InterpQuintic(xd0);
        let ys = FastNoiseLite._InterpQuintic(yd0);
        let zs = FastNoiseLite._InterpQuintic(zd0);

        x0 = Math.imul(x0, this._PrimeX);
        y0 = Math.imul(y0, this._PrimeY);
        z0 = Math.imul(z0, this._PrimeZ);
        let x1 = x0 + this._PrimeX;
        let y1 = y0 + this._PrimeY;
        let z1 = z0 + this._PrimeZ;

        let xf00 = FastNoiseLite._Lerp(
            this._GradCoordR3(seed, x0, y0, z0, xd0, yd0, zd0),
            this._GradCoordR3(seed, x1, y0, z0, xd1, yd0, zd0),
            xs
        );
        let xf10 = FastNoiseLite._Lerp(
            this._GradCoordR3(seed, x0, y1, z0, xd0, yd1, zd0),
            this._GradCoordR3(seed, x1, y1, z0, xd1, yd1, zd0),
            xs
        );
        let xf01 = FastNoiseLite._Lerp(
            this._GradCoordR3(seed, x0, y0, z1, xd0, yd0, zd1),
            this._GradCoordR3(seed, x1, y0, z1, xd1, yd0, zd1),
            xs
        );
        let xf11 = FastNoiseLite._Lerp(
            this._GradCoordR3(seed, x0, y1, z1, xd0, yd1, zd1),
            this._GradCoordR3(seed, x1, y1, z1, xd1, yd1, zd1),
            xs
        );

        let yf0 = FastNoiseLite._Lerp(xf00, xf10, ys);
        let yf1 = FastNoiseLite._Lerp(xf01, xf11, ys);

        return FastNoiseLite._Lerp(yf0, yf1, zs) * 0.964921414852142333984375;
    }

    /**
     * @private
     * @param {number} seed
     * @param {number} x
     * @param {number} y
     * @returns {number}
     */
    _SingleValueCubicR2(seed, x, y) {
        let x1 = Math.floor(x);
        let y1 = Math.floor(y);

        let xs = x - x1;
        let ys = y - y1;

        x1 = Math.imul(x1, this._PrimeX);
        y1 = Math.imul(y1, this._PrimeY);
        let x0 = x1 - this._PrimeX;
        let y0 = y1 - this._PrimeY;
        let x2 = x1 + this._PrimeX;
        let y2 = y1 + this._PrimeY;
        let x3 = x1 + (this._PrimeX << 1);
        let y3 = y1 + (this._PrimeY << 1);

        return (
            FastNoiseLite._CubicLerp(
                FastNoiseLite._CubicLerp(
                    this._ValCoordR2(seed, x0, y0),
                    this._ValCoordR2(seed, x1, y0),
                    this._ValCoordR2(seed, x2, y0),
                    this._ValCoordR2(seed, x3, y0),
                    xs
                ),
                FastNoiseLite._CubicLerp(
                    this._ValCoordR2(seed, x0, y1),
                    this._ValCoordR2(seed, x1, y1),
                    this._ValCoordR2(seed, x2, y1),
                    this._ValCoordR2(seed, x3, y1),
                    xs
                ),
                FastNoiseLite._CubicLerp(
                    this._ValCoordR2(seed, x0, y2),
                    this._ValCoordR2(seed, x1, y2),
                    this._ValCoordR2(seed, x2, y2),
                    this._ValCoordR2(seed, x3, y2),
                    xs
                ),
                FastNoiseLite._CubicLerp(
                    this._ValCoordR2(seed, x0, y3),
                    this._ValCoordR2(seed, x1, y3),
                    this._ValCoordR2(seed, x2, y3),
                    this._ValCoordR2(seed, x3, y3),
                    xs
                ),
                ys
            ) *
            (1 / (1.5 * 1.5))
        );
    }

    /**
     * @private
     * @param {number} seed
     * @param {number} x
     * @param {number} y
     * @param {number} z
     * @returns {number}
     */
    _SingleValueCubicR3(seed, x, y, z) {
        let x1 = Math.floor(x);
        let y1 = Math.floor(y);
        let z1 = Math.floor(z);

        let xs = x - x1;
        let ys = y - y1;
        let zs = z - z1;

        x1 = Math.imul(x1, this._PrimeX);
        y1 = Math.imul(y1, this._PrimeY);
        z1 = Math.imul(z1, this._PrimeZ);

        let x0 = x1 - this._PrimeX;
        let y0 = y1 - this._PrimeY;
        let z0 = z1 - this._PrimeZ;
        let x2 = x1 + this._PrimeX;
        let y2 = y1 + this._PrimeY;
        let z2 = z1 + this._PrimeZ;
        let x3 = x1 + (this._PrimeX << 1);
        let y3 = y1 + (this._PrimeY << 1);
        let z3 = z1 + (this._PrimeZ << 1);

        return (
            FastNoiseLite._CubicLerp(
                FastNoiseLite._CubicLerp(
                    FastNoiseLite._CubicLerp(
                        this._ValCoordR3(seed, x0, y0, z0),
                        this._ValCoordR3(seed, x1, y0, z0),
                        this._ValCoordR3(seed, x2, y0, z0),
                        this._ValCoordR3(seed, x3, y0, z0),
                        xs
                    ),
                    FastNoiseLite._CubicLerp(
                        this._ValCoordR3(seed, x0, y1, z0),
                        this._ValCoordR3(seed, x1, y1, z0),
                        this._ValCoordR3(seed, x2, y1, z0),
                        this._ValCoordR3(seed, x3, y1, z0),
                        xs
                    ),
                    FastNoiseLite._CubicLerp(
                        this._ValCoordR3(seed, x0, y2, z0),
                        this._ValCoordR3(seed, x1, y2, z0),
                        this._ValCoordR3(seed, x2, y2, z0),
                        this._ValCoordR3(seed, x3, y2, z0),
                        xs
                    ),
                    FastNoiseLite._CubicLerp(
                        this._ValCoordR3(seed, x0, y3, z0),
                        this._ValCoordR3(seed, x1, y3, z0),
                        this._ValCoordR3(seed, x2, y3, z0),
                        this._ValCoordR3(seed, x3, y3, z0),
                        xs
                    ),
                    ys
                ),
                FastNoiseLite._CubicLerp(
                    FastNoiseLite._CubicLerp(
                        this._ValCoordR3(seed, x0, y0, z1),
                        this._ValCoordR3(seed, x1, y0, z1),
                        this._ValCoordR3(seed, x2, y0, z1),
                        this._ValCoordR3(seed, x3, y0, z1),
                        xs
                    ),
                    FastNoiseLite._CubicLerp(
                        this._ValCoordR3(seed, x0, y1, z1),
                        this._ValCoordR3(seed, x1, y1, z1),
                        this._ValCoordR3(seed, x2, y1, z1),
                        this._ValCoordR3(seed, x3, y1, z1),
                        xs
                    ),
                    FastNoiseLite._CubicLerp(
                        this._ValCoordR3(seed, x0, y2, z1),
                        this._ValCoordR3(seed, x1, y2, z1),
                        this._ValCoordR3(seed, x2, y2, z1),
                        this._ValCoordR3(seed, x3, y2, z1),
                        xs
                    ),
                    FastNoiseLite._CubicLerp(
                        this._ValCoordR3(seed, x0, y3, z1),
                        this._ValCoordR3(seed, x1, y3, z1),
                        this._ValCoordR3(seed, x2, y3, z1),
                        this._ValCoordR3(seed, x3, y3, z1),
                        xs
                    ),
                    ys
                ),
                FastNoiseLite._CubicLerp(
                    FastNoiseLite._CubicLerp(
                        this._ValCoordR3(seed, x0, y0, z2),
                        this._ValCoordR3(seed, x1, y0, z2),
                        this._ValCoordR3(seed, x2, y0, z2),
                        this._ValCoordR3(seed, x3, y0, z2),
                        xs
                    ),
                    FastNoiseLite._CubicLerp(
                        this._ValCoordR3(seed, x0, y1, z2),
                        this._ValCoordR3(seed, x1, y1, z2),
                        this._ValCoordR3(seed, x2, y1, z2),
                        this._ValCoordR3(seed, x3, y1, z2),
                        xs
                    ),
                    FastNoiseLite._CubicLerp(
                        this._ValCoordR3(seed, x0, y2, z2),
                        this._ValCoordR3(seed, x1, y2, z2),
                        this._ValCoordR3(seed, x2, y2, z2),
                        this._ValCoordR3(seed, x3, y2, z2),
                        xs
                    ),
                    FastNoiseLite._CubicLerp(
                        this._ValCoordR3(seed, x0, y3, z2),
                        this._ValCoordR3(seed, x1, y3, z2),
                        this._ValCoordR3(seed, x2, y3, z2),
                        this._ValCoordR3(seed, x3, y3, z2),
                        xs
                    ),
                    ys
                ),
                FastNoiseLite._CubicLerp(
                    FastNoiseLite._CubicLerp(
                        this._ValCoordR3(seed, x0, y0, z3),
                        this._ValCoordR3(seed, x1, y0, z3),
                        this._ValCoordR3(seed, x2, y0, z3),
                        this._ValCoordR3(seed, x3, y0, z3),
                        xs
                    ),
                    FastNoiseLite._CubicLerp(
                        this._ValCoordR3(seed, x0, y1, z3),
                        this._ValCoordR3(seed, x1, y1, z3),
                        this._ValCoordR3(seed, x2, y1, z3),
                        this._ValCoordR3(seed, x3, y1, z3),
                        xs
                    ),
                    FastNoiseLite._CubicLerp(
                        this._ValCoordR3(seed, x0, y2, z3),
                        this._ValCoordR3(seed, x1, y2, z3),
                        this._ValCoordR3(seed, x2, y2, z3),
                        this._ValCoordR3(seed, x3, y2, z3),
                        xs
                    ),
                    FastNoiseLite._CubicLerp(
                        this._ValCoordR3(seed, x0, y3, z3),
                        this._ValCoordR3(seed, x1, y3, z3),
                        this._ValCoordR3(seed, x2, y3, z3),
                        this._ValCoordR3(seed, x3, y3, z3),
                        xs
                    ),
                    ys
                ),
                zs
            ) *
            (1 / (1.5 * 1.5 * 1.5))
        );
    }

    /**
     * @private
     * @param {number} seed
     * @param {number} x
     * @param {number} y
     * @returns {number}
     */
    _SingleValueR2(seed, x, y) {
        let x0 = Math.floor(x);
        let y0 = Math.floor(y);

        let xs = FastNoiseLite._InterpHermite(x - x0);
        let ys = FastNoiseLite._InterpHermite(y - y0);

        x0 = Math.imul(x0, this._PrimeX);
        y0 = Math.imul(y0, this._PrimeY);
        let x1 = x0 + this._PrimeX;
        let y1 = y0 + this._PrimeY;

        let xf0 = FastNoiseLite._Lerp(this._ValCoordR2(seed, x0, y0), this._ValCoordR2(seed, x1, y0), xs);
        let xf1 = FastNoiseLite._Lerp(this._ValCoordR2(seed, x0, y1), this._ValCoordR2(seed, x1, y1), xs);

        return FastNoiseLite._Lerp(xf0, xf1, ys);
    }

    /**
     * @private
     * @param {number} seed
     * @param {number} x
     * @param {number} y
     * @param {number} z
     * @returns {number}
     */
    _SingleValueR3(seed, x, y, z) {
        let x0 = Math.floor(x);
        let y0 = Math.floor(y);
        let z0 = Math.floor(z);

        let xs = FastNoiseLite._InterpHermite(x - x0);
        let ys = FastNoiseLite._InterpHermite(y - y0);
        let zs = FastNoiseLite._InterpHermite(z - z0);

        x0 = Math.imul(x0, this._PrimeX);
        y0 = Math.imul(y0, this._PrimeY);
        z0 = Math.imul(z0, this._PrimeZ);
        let x1 = x0 + this._PrimeX;
        let y1 = y0 + this._PrimeY;
        let z1 = z0 + this._PrimeZ;

        let xf00 = FastNoiseLite._Lerp(
            this._ValCoordR3(seed, x0, y0, z0),
            this._ValCoordR3(seed, x1, y0, z0),
            xs
        );
        let xf10 = FastNoiseLite._Lerp(
            this._ValCoordR3(seed, x0, y1, z0),
            this._ValCoordR3(seed, x1, y1, z0),
            xs
        );
        let xf01 = FastNoiseLite._Lerp(
            this._ValCoordR3(seed, x0, y0, z1),
            this._ValCoordR3(seed, x1, y0, z1),
            xs
        );
        let xf11 = FastNoiseLite._Lerp(
            this._ValCoordR3(seed, x0, y1, z1),
            this._ValCoordR3(seed, x1, y1, z1),
            xs
        );

        let yf0 = FastNoiseLite._Lerp(xf00, xf10, ys);
        let yf1 = FastNoiseLite._Lerp(xf01, xf11, ys);

        return FastNoiseLite._Lerp(yf0, yf1, zs);
    }

    /**
     * @private
     */
    _DoSingleDomainWarp() {
        /**
         *
         * @param {number} seed
         * @param {number} amp
         * @param {number} freq
         * @param {Vector2} coord
         * @param {number} x
         * @param {number} y
         */
        let R2 = (seed, amp, freq, coord, x, y) => {
            switch (this._DomainWarpType) {
                case FastNoiseLite.DomainWarpType.OpenSimplex2:
                    this._SingleDomainWarpOpenSimplex2Gradient(
                        seed,
                        amp * 38.283687591552734375,
                        freq,
                        coord,
                        false,
                        x,
                        y
                    );
                    break;
                case FastNoiseLite.DomainWarpType.OpenSimplex2Reduced:
                    this._SingleDomainWarpOpenSimplex2Gradient(
                        seed,
                        amp * 16.0,
                        freq,
                        coord,
                        true,
                        x,
                        y
                    );
                    break;
                case FastNoiseLite.DomainWarpType.BasicGrid:
                    this._SingleDomainWarpBasicGrid(seed, amp, freq, coord, x, y);
                    break;
            }
        };

        /**
         *
         * @param {number} seed
         * @param {number} amp
         * @param {number} freq
         * @param {Vector3} coord
         * @param {number} x
         * @param {number} y
         * @param {number} z
         */
        let R3 = (seed, amp, freq, coord, x, y, z) => {
            switch (this._DomainWarpType) {
                case FastNoiseLite.DomainWarpType.OpenSimplex2:
                    this._SingleDomainWarpOpenSimplex2Gradient(
                        seed,
                        amp * 32.69428253173828125,
                        freq,
                        coord,
                        false,
                        x,
                        y,
                        z
                    );
                    break;
                case FastNoiseLite.DomainWarpType.OpenSimplex2Reduced:
                    this._SingleDomainWarpOpenSimplex2Gradient(
                        seed,
                        amp * 7.71604938271605,
                        freq,
                        coord,
                        true,
                        x,
                        y,
                        z
                    );
                    break;
                case FastNoiseLite.DomainWarpType.BasicGrid:
                    this._SingleDomainWarpBasicGrid(seed, amp, freq, coord, x, y, z);
                    break;
            }
        };

        if (arguments.length === 6 && arguments[3] instanceof Vector2) {
            return R2(arguments[0], arguments[1], arguments[2], arguments[3], arguments[4], arguments[5]);
        }

        if (arguments.length === 7 && arguments[3] instanceof Vector3) {
            return R3(
                arguments[0],
                arguments[1],
                arguments[2],
                arguments[3],
                arguments[4],
                arguments[5],
                arguments[6]
            );
        }
    }

    /**
     * @private
     */
    _DomainWarpSingle() {
        /**
         *
         * @param {Vector2} coord
         */
        let R2 = coord => {
            let seed = this._Seed;
            let amp = this._DomainWarpAmp * this._FractalBounding;
            let freq = this._Frequency;

            let xs = coord.x;
            let ys = coord.y;
            switch (this._DomainWarpType) {
                case FastNoiseLite.DomainWarpType.OpenSimplex2:
                case FastNoiseLite.DomainWarpType.OpenSimplex2Reduced:
                    const SQRT3 = 1.7320508075688772935274463415059;
                    const F2 = 0.5 * (SQRT3 - 1);
                    let t = (xs + ys) * F2;
                    xs += t;
                    ys += t;
                    break;
                default:
                    break;
            }

            this._DoSingleDomainWarp(seed, amp, freq, coord, xs, ys);
        };

        /**
         *
         * @param {Vector3} coord
         */
        let R3 = coord => {
            let seed = this._Seed;
            let amp = this._DomainWarpAmp * this._FractalBounding;
            let freq = this._Frequency;

            let xs = coord.x;
            let ys = coord.y;
            let zs = coord.z;
            switch (this._WarpTransformType3D) {
                case FastNoiseLite.TransformType3D.ImproveXYPlanes:
                {
                    let xy = xs + ys;
                    let s2 = xy * -0.211324865405187;
                    zs *= 0.577350269189626;
                    xs += s2 - zs;
                    ys = ys + s2 - zs;
                    zs += xy * 0.577350269189626;
                }
                    break;

                case FastNoiseLite.TransformType3D.ImproveXZPlanes:
                {
                    let xz = xs + zs;
                    let s2 = xz * -0.211324865405187;
                    ys *= 0.577350269189626;
                    xs += s2 - ys;
                    zs += s2 - ys;
                    ys += xz * 0.577350269189626;
                }
                    break;
                case FastNoiseLite.TransformType3D.DefaultOpenSimplex2:
                    const R3 = 2.0 / 3.0;
                    let r = (xs + ys + zs) * R3; // Rotation, not skew
                    xs = r - xs;
                    ys = r - ys;
                    zs = r - zs;
                    break;
                default:
                    break;
            }

            this._DoSingleDomainWarp(seed, amp, freq, coord, xs, ys, zs);
        };

        if (arguments.length === 1 && arguments[0] instanceof Vector2) {
            return R2(arguments[0]);
        }

        if (arguments.length === 1 && arguments[0] instanceof Vector3) {
            return R3(arguments[0]);
        }
    }

    _DomainWarpFractalProgressive() {
        /**
         *
         * @param {Vector2} coord
         */
        let R2 = coord => {
            let seed = this._Seed;
            let amp = this._DomainWarpAmp * this._FractalBounding;
            let freq = this._Frequency;

            for (let i = 0; i < this._Octaves; i++) {
                let xs = coord.x;
                let ys = coord.y;
                switch (this._DomainWarpType) {
                    case FastNoiseLite.DomainWarpType.OpenSimplex2:
                    case FastNoiseLite.DomainWarpType.OpenSimplex2Reduced:
                        const SQRT3 = 1.7320508075688772935274463415059;
                        const F2 = 0.5 * (SQRT3 - 1);
                        let t = (xs + ys) * F2;
                        xs += t;
                        ys += t;
                        break;
                    default:
                        break;
                }

                this._DoSingleDomainWarp(seed, amp, freq, coord, xs, ys);

                seed++;
                amp *= this._Gain;
                freq *= this._Lacunarity;
            }
        };

        /**
         *
         * @param {Vector3} coord
         */
        let R3 = coord => {
            let seed = this._Seed;
            let amp = this._DomainWarpAmp * this._FractalBounding;
            let freq = this._Frequency;

            for (let i = 0; i < this._Octaves; i++) {
                let xs = coord.x;
                let ys = coord.y;
                let zs = coord.z;
                switch (this._WarpTransformType3D) {
                    case FastNoiseLite.TransformType3D.ImproveXYPlanes:
                    {
                        let xy = xs + ys;
                        let s2 = xy * -0.211324865405187;
                        zs *= 0.577350269189626;
                        xs += s2 - zs;
                        ys = ys + s2 - zs;
                        zs += xy * 0.577350269189626;
                    }
                        break;
                    case FastNoiseLite.TransformType3D.ImproveXZPlanes:
                    {
                        let xz = xs + zs;
                        let s2 = xz * -0.211324865405187;
                        ys *= 0.577350269189626;
                        xs += s2 - ys;
                        zs += s2 - ys;
                        ys += xz * 0.577350269189626;
                    }
                        break;
                    case FastNoiseLite.TransformType3D.DefaultOpenSimplex2:
                    {
                        const R3 = 2.0 / 3.0;
                        let r = (xs + ys + zs) * R3; // Rotation, not skew
                        xs = r - xs;
                        ys = r - ys;
                        zs = r - zs;
                    }
                        break;
                    default:
                        break;
                }

                this._DoSingleDomainWarp(seed, amp, freq, coord, xs, ys, zs);

                seed++;
                amp *= this._Gain;
                freq *= this._Lacunarity;
            }
        };

        if (arguments.length === 1 && arguments[0] instanceof Vector2) {
            return R2(arguments[0]);
        }

        if (arguments.length === 1 && arguments[0] instanceof Vector3) {
            return R3(arguments[0]);
        }
    }

    /**
     * @private
     */
    _DomainWarpFractalIndependent() {
        /**
         *
         * @param {Vector2} coord
         */
        let R2 = coord => {
            let xs = coord.x;
            let ys = coord.y;
            switch (this._DomainWarpType) {
                case FastNoiseLite.DomainWarpType.OpenSimplex2:
                case FastNoiseLite.DomainWarpType.OpenSimplex2Reduced:
                    const SQRT3 = 1.7320508075688772935274463415059;
                    const F2 = 0.5 * (SQRT3 - 1);
                    let t = (xs + ys) * F2;
                    xs += t;
                    ys += t;
                    break;
                default:
                    break;
            }
            let seed = this._Seed;
            let amp = this._DomainWarpAmp * this._FractalBounding;
            let freq = this._Frequency;

            for (let i = 0; i < this._Octaves; i++) {
                this._DoSingleDomainWarp(seed, amp, freq, coord, xs, ys);

                seed++;
                amp *= this._Gain;
                freq *= this._Lacunarity;
            }
        };

        /**
         *
         * @param {Vector3} coord
         */
        let R3 = coord => {
            let xs = coord.x;
            let ys = coord.y;
            let zs = coord.z;
            switch (this._WarpTransformType3D) {
                case FastNoiseLite.TransformType3D.ImproveXYPlanes:
                {
                    let xy = xs + ys;
                    let s2 = xy * -0.211324865405187;
                    zs *= 0.577350269189626;
                    xs += s2 - zs;
                    ys = ys + s2 - zs;
                    zs += xy * 0.577350269189626;
                }
                    break;
                case FastNoiseLite.TransformType3D.ImproveXZPlanes:
                {
                    let xz = xs + zs;
                    let s2 = xz * -0.211324865405187;
                    ys *= 0.577350269189626;
                    xs += s2 - ys;
                    zs += s2 - ys;
                    ys += xz * 0.577350269189626;
                }
                    break;
                case FastNoiseLite.TransformType3D.DefaultOpenSimplex2:
                {
                    const R3 = 2.0 / 3.0;
                    let r = (xs + ys + zs) * R3; // Rotation, not skew
                    xs = r - xs;
                    ys = r - ys;
                    zs = r - zs;
                }
                    break;
                default:
                    break;
            }

            let seed = this._Seed;
            let amp = this._DomainWarpAmp * this._FractalBounding;
            let freq = this._Frequency;
            for (let i = 0; i < this._Octaves; i++) {
                this._DoSingleDomainWarp(seed, amp, freq, coord, xs, ys, zs);

                seed++;
                amp *= this._Gain;
                freq *= this._Lacunarity;
            }
        };

        if (arguments.length === 1 && arguments[0] instanceof Vector2) {
            return R2(arguments[0]);
        }

        if (arguments.length === 1 && arguments[0] instanceof Vector3) {
            return R3(arguments[0]);
        }
    }

    /**
     * @private
     */
    _SingleDomainWarpBasicGrid() {
        /**
         *
         * @param {number} seed
         * @param {number} warpAmp
         * @param {number} frequency
         * @param {Vector2} coord
         * @param {number} x
         * @param {number} y
         */

        let R2 = (seed, warpAmp, frequency, coord, x, y) => {
            let xf = x * frequency;
            let yf = y * frequency;

            let x0 = Math.floor(xf);
            let y0 = Math.floor(yf);

            let xs = FastNoiseLite._InterpHermite(xf - x0);
            let ys = FastNoiseLite._InterpHermite(yf - y0);

            x0 = Math.imul(x0, this._PrimeX);
            y0 = Math.imul(y0, this._PrimeY);
            let x1 = x0 + this._PrimeX;
            let y1 = y0 + this._PrimeY;

            let hash0 = this._HashR2(seed, x0, y0) & (255 << 1);
            let hash1 = this._HashR2(seed, x1, y0) & (255 << 1);

            let lx0x = FastNoiseLite._Lerp(this._RandVecs2D[hash0], this._RandVecs2D[hash1], xs);
            let ly0x = FastNoiseLite._Lerp(this._RandVecs2D[hash0 | 1], this._RandVecs2D[hash1 | 1], xs);

            hash0 = this._HashR2(seed, x0, y1) & (255 << 1);
            hash1 = this._HashR2(seed, x1, y1) & (255 << 1);

            let lx1x = FastNoiseLite._Lerp(this._RandVecs2D[hash0], this._RandVecs2D[hash1], xs);
            let ly1x = FastNoiseLite._Lerp(this._RandVecs2D[hash0 | 1], this._RandVecs2D[hash1 | 1], xs);

            coord.x += FastNoiseLite._Lerp(lx0x, lx1x, ys) * warpAmp;
            coord.y += FastNoiseLite._Lerp(ly0x, ly1x, ys) * warpAmp;
        };

        /**
         *
         * @param {number} seed
         * @param {number} warpAmp
         * @param {number} frequency
         * @param {Vector3} coord
         * @param {number} x
         * @param {number} y
         * @param {number} z
         */
        let R3 = (seed, warpAmp, frequency, coord, x, y, z) => {
            let xf = x * frequency;
            let yf = y * frequency;
            let zf = z * frequency;

            let x0 = Math.floor(xf);
            let y0 = Math.floor(yf);
            let z0 = Math.floor(zf);

            let xs = FastNoiseLite._InterpHermite(xf - x0);
            let ys = FastNoiseLite._InterpHermite(yf - y0);
            let zs = FastNoiseLite._InterpHermite(zf - z0);

            x0 = Math.imul(x0, this._PrimeX);
            y0 = Math.imul(y0, this._PrimeY);
            z0 = Math.imul(z0, this._PrimeZ);
            let x1 = x0 + this._PrimeX;
            let y1 = y0 + this._PrimeY;
            let z1 = z0 + this._PrimeZ;

            let hash0 = this._HashR3(seed, x0, y0, z0) & (255 << 2);
            let hash1 = this._HashR3(seed, x1, y0, z0) & (255 << 2);

            let lx0x = FastNoiseLite._Lerp(this._RandVecs3D[hash0], this._RandVecs3D[hash1], xs);
            let ly0x = FastNoiseLite._Lerp(this._RandVecs3D[hash0 | 1], this._RandVecs3D[hash1 | 1], xs);
            let lz0x = FastNoiseLite._Lerp(this._RandVecs3D[hash0 | 2], this._RandVecs3D[hash1 | 2], xs);

            hash0 = this._HashR3(seed, x0, y1, z0) & (255 << 2);
            hash1 = this._HashR3(seed, x1, y1, z0) & (255 << 2);

            let lx1x = FastNoiseLite._Lerp(this._RandVecs3D[hash0], this._RandVecs3D[hash1], xs);
            let ly1x = FastNoiseLite._Lerp(this._RandVecs3D[hash0 | 1], this._RandVecs3D[hash1 | 1], xs);
            let lz1x = FastNoiseLite._Lerp(this._RandVecs3D[hash0 | 2], this._RandVecs3D[hash1 | 2], xs);

            let lx0y = FastNoiseLite._Lerp(lx0x, lx1x, ys);
            let ly0y = FastNoiseLite._Lerp(ly0x, ly1x, ys);
            let lz0y = FastNoiseLite._Lerp(lz0x, lz1x, ys);

            hash0 = this._HashR3(seed, x0, y0, z1) & (255 << 2);
            hash1 = this._HashR3(seed, x1, y0, z1) & (255 << 2);

            lx0x = FastNoiseLite._Lerp(this._RandVecs3D[hash0], this._RandVecs3D[hash1], xs);
            ly0x = FastNoiseLite._Lerp(this._RandVecs3D[hash0 | 1], this._RandVecs3D[hash1 | 1], xs);
            lz0x = FastNoiseLite._Lerp(this._RandVecs3D[hash0 | 2], this._RandVecs3D[hash1 | 2], xs);

            hash0 = this._HashR3(seed, x0, y1, z1) & (255 << 2);
            hash1 = this._HashR3(seed, x1, y1, z1) & (255 << 2);

            lx1x = FastNoiseLite._Lerp(this._RandVecs3D[hash0], this._RandVecs3D[hash1], xs);
            ly1x = FastNoiseLite._Lerp(this._RandVecs3D[hash0 | 1], this._RandVecs3D[hash1 | 1], xs);
            lz1x = FastNoiseLite._Lerp(this._RandVecs3D[hash0 | 2], this._RandVecs3D[hash1 | 2], xs);

            coord.x += FastNoiseLite._Lerp(lx0y, FastNoiseLite._Lerp(lx0x, lx1x, ys), zs) * warpAmp;
            coord.y += FastNoiseLite._Lerp(ly0y, FastNoiseLite._Lerp(ly0x, ly1x, ys), zs) * warpAmp;
            coord.z += FastNoiseLite._Lerp(lz0y, FastNoiseLite._Lerp(lz0x, lz1x, ys), zs) * warpAmp;
        };

        if (arguments.length === 6 && arguments[3] instanceof Vector2) {
            R2(arguments[0], arguments[1], arguments[2], arguments[3], arguments[4], arguments[5]);
        }

        if (arguments.length === 7 && arguments[3] instanceof Vector3) {
            R3(
                arguments[0],
                arguments[1],
                arguments[2],
                arguments[3],
                arguments[4],
                arguments[5],
                arguments[6]
            );
        }
    }

    /**
     * @private
     */
    _SingleDomainWarpOpenSimplex2Gradient() {
        /**
         *
         * @param {number} seed
         * @param {number} warpAmp
         * @param {number} frequency
         * @param {Vector2} coord
         * @param {boolean} outGradOnly
         * @param {number} x
         * @param {number} y
         */
        let R2 = (seed, warpAmp, frequency, coord, outGradOnly, x, y) => {
            const SQRT3 = 1.7320508075688772935274463415059;
            const G2 = (3 - SQRT3) / 6;

            x *= frequency;
            y *= frequency;

            let i = Math.floor(x);
            let j = Math.floor(y);
            let xi = x - i;
            let yi = y - j;

            let t = (xi + yi) * G2;
            let x0 = xi - t;
            let y0 = yi - t;

            i = Math.imul(i, this._PrimeX);
            j = Math.imul(j, this._PrimeY);

            let vx, vy;
            vx = vy = 0;

            let a = 0.5 - x0 * x0 - y0 * y0;
            if (a > 0) {
                let aaaa = a * a * (a * a);
                let xo, yo;
                if (outGradOnly) {
                    let hash = this._HashR2(seed, i, j) & (255 << 1);
                    xo = this._RandVecs2D[hash];
                    yo = this._RandVecs2D[hash | 1];
                } else {
                    let hash = this._HashR2(seed, i, j);
                    let index1 = hash & (127 << 1);
                    let index2 = (hash >> 7) & (255 << 1);
                    let xg = this._Gradients2D[index1];
                    let yg = this._Gradients2D[index1 | 1];
                    let value = x0 * xg + y0 * yg;
                    let xgo = this._RandVecs2D[index2];
                    let ygo = this._RandVecs2D[index2 | 1];
                    xo = value * xgo;
                    yo = value * ygo;
                }
                vx += aaaa * xo;
                vy += aaaa * yo;
            }

            let c = 2 * (1 - 2 * G2) * (1 / G2 - 2) * t + (-2 * (1 - 2 * G2) * (1 - 2 * G2) + a);
            if (c > 0) {
                let x2 = x0 + (2 * G2 - 1);
                let y2 = y0 + (2 * G2 - 1);
                let cccc = c * c * (c * c);
                let xo, yo;
                if (outGradOnly) {
                    let hash = this._HashR2(seed, i + this._PrimeX, j + this._PrimeY) & (255 << 1);
                    xo = this._RandVecs2D[hash];
                    yo = this._RandVecs2D[hash | 1];
                } else {
                    let hash = this._HashR2(seed, i + this._PrimeX, j + this._PrimeY);
                    let index1 = hash & (127 << 1);
                    let index2 = (hash >> 7) & (255 << 1);
                    let xg = this._Gradients2D[index1];
                    let yg = this._Gradients2D[index1 | 1];
                    let value = x2 * xg + y2 * yg;
                    let xgo = this._RandVecs2D[index2];
                    let ygo = this._RandVecs2D[index2 | 1];
                    xo = value * xgo;
                    yo = value * ygo;
                }
                vx += cccc * xo;
                vy += cccc * yo;
            }

            if (y0 > x0) {
                let x1 = x0 + G2;
                let y1 = y0 + (G2 - 1);
                let b = 0.5 - x1 * x1 - y1 * y1;
                if (b > 0) {
                    let bbbb = b * b * (b * b);
                    let xo, yo;
                    if (outGradOnly) {
                        let hash = this._HashR2(seed, i, j + this._PrimeY) & (255 << 1);
                        xo = this._RandVecs2D[hash];
                        yo = this._RandVecs2D[hash | 1];
                    } else {
                        let hash = this._HashR2(seed, i, j + this._PrimeY);
                        let index1 = hash & (127 << 1);
                        let index2 = (hash >> 7) & (255 << 1);
                        let xg = this._Gradients2D[index1];
                        let yg = this._Gradients2D[index1 | 1];
                        let value = x1 * xg + y1 * yg;
                        let xgo = this._RandVecs2D[index2];
                        let ygo = this._RandVecs2D[index2 | 1];
                        xo = value * xgo;
                        yo = value * ygo;
                    }
                    vx += bbbb * xo;
                    vy += bbbb * yo;
                }
            } else {
                let x1 = x0 + (G2 - 1);
                let y1 = y0 + G2;
                let b = 0.5 - x1 * x1 - y1 * y1;
                if (b > 0) {
                    let bbbb = b * b * (b * b);
                    let xo, yo;
                    if (outGradOnly) {
                        let hash = this._HashR2(seed, i + this._PrimeX, j) & (255 << 1);
                        xo = this._RandVecs2D[hash];
                        yo = this._RandVecs2D[hash | 1];
                    } else {
                        let hash = this._HashR2(seed, i + this._PrimeX, j);
                        let index1 = hash & (127 << 1);
                        let index2 = (hash >> 7) & (255 << 1);
                        let xg = this._Gradients2D[index1];
                        let yg = this._Gradients2D[index1 | 1];
                        let value = x1 * xg + y1 * yg;
                        let xgo = this._RandVecs2D[index2];
                        let ygo = this._RandVecs2D[index2 | 1];
                        xo = value * xgo;
                        yo = value * ygo;
                    }
                    vx += bbbb * xo;
                    vy += bbbb * yo;
                }
            }

            coord.x += vx * warpAmp;
            coord.y += vy * warpAmp;
        };

        /**
         *
         * @param {number} seed
         * @param {number} warpAmp
         * @param {number} frequency
         * @param {Vector3} coord
         * @param {boolean} outGradOnly
         * @param {number} x
         * @param {number} y
         * @param {number} z
         */
        let R3 = (seed, warpAmp, frequency, coord, outGradOnly, x, y, z) => {
            x *= frequency;
            y *= frequency;
            z *= frequency;

            let i = Math.round(x);
            let j = Math.round(y);
            let k = Math.round(z);
            let x0 = x - i;
            let y0 = y - j;
            let z0 = z - k;

            let xNSign = (-x0 - 1.0) | 1;
            let yNSign = (-y0 - 1.0) | 1;
            let zNSign = (-z0 - 1.0) | 1;

            let ax0 = xNSign * -x0;
            let ay0 = yNSign * -y0;
            let az0 = zNSign * -z0;

            i = Math.imul(i, this._PrimeX);
            j = Math.imul(j, this._PrimeY);
            k = Math.imul(k, this._PrimeZ);

            let vx, vy, vz;
            vx = vy = vz = 0;

            let a = 0.6 - x0 * x0 - (y0 * y0 + z0 * z0);
            for (let l = 0; ; l++) {
                if (a > 0) {
                    let aaaa = a * a * (a * a);
                    let xo, yo, zo;
                    if (outGradOnly) {
                        let hash = this._HashR3(seed, i, j, k) & (255 << 2);
                        xo = this._RandVecs3D[hash];
                        yo = this._RandVecs3D[hash | 1];
                        zo = this._RandVecs3D[hash | 2];
                    } else {
                        let hash = this._HashR3(seed, i, j, k);
                        let index1 = hash & (63 << 2);
                        let index2 = (hash >> 6) & (255 << 2);
                        let xg = this._Gradients3D[index1];
                        let yg = this._Gradients3D[index1 | 1];
                        let zg = this._Gradients3D[index1 | 2];
                        let value = x0 * xg + y0 * yg + z0 * zg;
                        let xgo = this._RandVecs3D[index2];
                        let ygo = this._RandVecs3D[index2 | 1];
                        let zgo = this._RandVecs3D[index2 | 2];
                        xo = value * xgo;
                        yo = value * ygo;
                        zo = value * zgo;
                    }
                    vx += aaaa * xo;
                    vy += aaaa * yo;
                    vz += aaaa * zo;
                }

                let b = a;
                let i1 = i;
                let j1 = j;
                let k1 = k;
                let x1 = x0;
                let y1 = y0;
                let z1 = z0;

                if (ax0 >= ay0 && ax0 >= az0) {
                    x1 += xNSign;
                    b = b + ax0 + ax0;
                    i1 -= xNSign * this._PrimeX;
                } else if (ay0 > ax0 && ay0 >= az0) {
                    y1 += yNSign;
                    b = b + ay0 + ay0;
                    j1 -= yNSign * this._PrimeY;
                } else {
                    z1 += zNSign;
                    b = b + az0 + az0;
                    k1 -= zNSign * this._PrimeZ;
                }

                if (b > 1) {
                    b -= 1;
                    let bbbb = b * b * (b * b);
                    let xo, yo, zo;
                    if (outGradOnly) {
                        let hash = this._HashR3(seed, i1, j1, k1) & (255 << 2);
                        xo = this._RandVecs3D[hash];
                        yo = this._RandVecs3D[hash | 1];
                        zo = this._RandVecs3D[hash | 2];
                    } else {
                        let hash = this._HashR3(seed, i1, j1, k1);
                        let index1 = hash & (63 << 2);
                        let index2 = (hash >> 6) & (255 << 2);
                        let xg = this._Gradients3D[index1];
                        let yg = this._Gradients3D[index1 | 1];
                        let zg = this._Gradients3D[index1 | 2];
                        let value = x1 * xg + y1 * yg + z1 * zg;
                        let xgo = this._RandVecs3D[index2];
                        let ygo = this._RandVecs3D[index2 | 1];
                        let zgo = this._RandVecs3D[index2 | 2];
                        xo = value * xgo;
                        yo = value * ygo;
                        zo = value * zgo;
                    }
                    vx += bbbb * xo;
                    vy += bbbb * yo;
                    vz += bbbb * zo;
                }

                if (l === 1) break;

                ax0 = 0.5 - ax0;
                ay0 = 0.5 - ay0;
                az0 = 0.5 - az0;

                x0 = xNSign * ax0;
                y0 = yNSign * ay0;
                z0 = zNSign * az0;

                a += 0.75 - ax0 - (ay0 + az0);

                i += (xNSign >> 1) & this._PrimeX;
                j += (yNSign >> 1) & this._PrimeY;
                k += (zNSign >> 1) & this._PrimeZ;

                xNSign = -xNSign;
                yNSign = -yNSign;
                zNSign = -zNSign;

                seed += 1293373;
            }

            coord.x += vx * warpAmp;
            coord.y += vy * warpAmp;
            coord.z += vz * warpAmp;
        };

        if (arguments.length === 7) {
            R2(
                arguments[0],
                arguments[1],
                arguments[2],
                arguments[3],
                arguments[4],
                arguments[5],
                arguments[6]
            );
        }

        if (arguments.length === 8) {
            R3(
                arguments[0],
                arguments[1],
                arguments[2],
                arguments[3],
                arguments[4],
                arguments[5],
                arguments[6],
                arguments[7]
            );
        }
    }
}

class Vector2 {
    /**
     * 2d Vector
     * @param {number} x
     * @param {number} y
     */
    constructor(x, y) {
        this.x = x;
        this.y = y;
    }
}

class Vector3 {
    /**
     * 3d Vector
     * @param {number} x
     * @param {number} y
     * @param {number} z
     */
    constructor(x, y, z) {
        this.x = x;
        this.y = y;
        this.z = z;
    }
}

return FastNoiseLite;
})();
/*
The MIT License (MIT)

Copyright (c) 2014 Kevin Chapelier

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

*/
const MFWFC=(()=>{const modules=Object.create(null);function load(name,fn){const module={exports:{}};fn(module,module.exports,n=>{if(!(n in modules))throw Error('Missing WFC dependency '+n);return modules[n]});modules[name]=module.exports;}
load("./random-indice",function(module,exports,require){
"use strict";

/**
 *
 * @param {number[]} array
 * @param {float} r
 */
function randomIndice (array, r) {
  let sum = 0;
  let x = 0;
  let i = 0;

  for (; i < array.length; i++) {
    sum += array[i];
  }

  i = 0;
  r *= sum;

  while (r && i < array.length) {
    x += array[i];
    if (r <= x) {
      return i;
    }
    i++;
  }

  return 0;
}

module.exports = randomIndice;

});
load("./model",function(module,exports,require){
"use strict";

const randomIndice = require('./random-indice');

const Model = function Model () {};

Model.prototype.FMX = 0;
Model.prototype.FMY = 0;
Model.prototype.FMXxFMY = 0;
Model.prototype.T = 0;
Model.prototype.N = 0;

Model.prototype.initiliazedField = false;
Model.prototype.generationComplete = false;

Model.prototype.wave = null;
Model.prototype.compatible = null;
Model.prototype.weightLogWeights = null;
Model.prototype.sumOfWeights = 0;
Model.prototype.sumOfWeightLogWeights = 0;

Model.prototype.startingEntropy = 0;

Model.prototype.sumsOfOnes = null;
Model.prototype.sumsOfWeights = null;
Model.prototype.sumsOfWeightLogWeights = null;
Model.prototype.entropies = null;

Model.prototype.propagator = null;
Model.prototype.observed = null;
Model.prototype.distribution = null;

Model.prototype.stack = null;
Model.prototype.stackSize = 0;

Model.prototype.DX = [-1, 0, 1, 0];
Model.prototype.DY = [0, 1, 0, -1];
Model.prototype.opposite = [2, 3, 0, 1];

/**
 * @protected
 */
Model.prototype.initialize = function () {
  this.distribution = new Array(this.T);

  this.wave = new Array(this.FMXxFMY);
  this.compatible = new Array(this.FMXxFMY);

  for (let i = 0; i < this.FMXxFMY; i++) {
    this.wave[i] = new Array(this.T);
    this.compatible[i] = new Array(this.T);

    for (let t = 0; t < this.T; t++) {
      this.compatible[i][t] = [0,0,0,0];
    }
  }

  this.weightLogWeights = new Array(this.T);
  this.sumOfWeights = 0;
  this.sumOfWeightLogWeights = 0;

  for (let t = 0; t < this.T; t++) {
    this.weightLogWeights[t] = this.weights[t] * Math.log(this.weights[t]);
    this.sumOfWeights += this.weights[t];
    this.sumOfWeightLogWeights += this.weightLogWeights[t];
  }

  this.startingEntropy = Math.log(this.sumOfWeights) - this.sumOfWeightLogWeights / this.sumOfWeights;

  this.sumsOfOnes = new Array(this.FMXxFMY);
  this.sumsOfWeights = new Array(this.FMXxFMY);
  this.sumsOfWeightLogWeights = new Array(this.FMXxFMY);
  this.entropies = new Array(this.FMXxFMY);

  this.stack = new Array(this.FMXxFMY * this.T);
  this.stackSize = 0;
};

/**
 *
 * @param {Function} rng Random number generator function
 *
 * @returns {*}
 *
 * @protected
 */
Model.prototype.observe = function (rng) {

  let min = 1000;
  let argmin = -1;

  for (let i = 0; i < this.FMXxFMY; i++) {
    if (this.onBoundary(i % this.FMX, i / this.FMX | 0)) continue;

    const amount = this.sumsOfOnes[i];

    if (amount === 0) return false;

    const entropy = this.entropies[i];

    if (amount > 1 && entropy <= min) {
      const noise = 0.000001 * rng();

      if (entropy + noise < min) {
        min = entropy + noise;
        argmin = i;
      }
    }
  }

  if (argmin === -1) {
    this.observed = new Array(this.FMXxFMY);

    for (let i = 0; i < this.FMXxFMY; i++) {
      for (let t = 0; t < this.T; t++) {
        if (this.wave[i][t]) {
          this.observed[i] = t;
          break;
        }
      }
    }

    return true;
  }

  for (let t = 0; t < this.T; t++) {
    this.distribution[t] = this.wave[argmin][t] ? this.weights[t] : 0;
  }
  const r = randomIndice(this.distribution, rng());

  const w = this.wave[argmin];
  for (let t = 0; t < this.T; t++) {
    if (w[t] !== (t === r)) this.ban(argmin, t);
  }

  return null;
};

/**
 * @protected
 */
Model.prototype.propagate = function () {
  while (this.stackSize > 0) {
    const e1 = this.stack[this.stackSize - 1];
    this.stackSize--;

    const i1 = e1[0];
    const x1 = i1 % this.FMX;
    const y1 = i1 / this.FMX | 0;

    for (let d = 0; d < 4; d++) {
      const dx = this.DX[d];
      const dy = this.DY[d];

      let x2 = x1 + dx;
      let y2 = y1 + dy;

      if (this.onBoundary(x2, y2)) continue;

      if (x2 < 0) x2 += this.FMX;
      else if (x2 >= this.FMX) x2 -= this.FMX;
      if (y2 < 0) y2 += this.FMY;
      else if (y2 >= this.FMY) y2 -= this.FMY;

      const i2 = x2 + y2 * this.FMX;
      const p = this.propagator[d][e1[1]];
      const compat = this.compatible[i2];

      for (let l = 0; l < p.length; l++) {
        const t2 = p[l];
        const comp = compat[t2];
        comp[d]--;
        if (comp[d] == 0) this.ban(i2, t2);
      }
    }
  }
};

/**
 * Execute a single iteration
 *
 * @param {Function} rng Random number generator function
 *
 * @returns {boolean|null}
 *
 * @protected
 */
Model.prototype.singleIteration = function (rng) {
  const result = this.observe(rng);

  if (result !== null) {
    this.generationComplete = result;

    return !!result;
  }

  this.propagate();

  return null;
};

/**
 * Execute a fixed number of iterations. Stop when the generation is successful or reaches a contradiction.
 *
 * @param {int} [iterations=0] Maximum number of iterations to execute (0 = infinite)
 * @param {Function|null} [rng=Math.random] Random number generator function
 *
 * @returns {boolean} Success
 *
 * @public
 */
Model.prototype.iterate = function (iterations, rng) {
  if (!this.wave) this.initialize();

  if (!this.initiliazedField) {
    this.clear();
  }

  iterations = iterations || 0;
  rng = rng || Math.random;

  for (let i = 0; i < iterations || iterations === 0; i++) {
    const result = this.singleIteration(rng);

    if (result !== null) {
      return !!result;
    }
  }

  return true;
};

/**
 * Execute a complete new generation
 *
 * @param {Function|null} [rng=Math.random] Random number generator function
 *
 * @returns {boolean} Success
 *
 * @public
 */
Model.prototype.generate = function (rng) {
  rng = rng || Math.random;

  if (!this.wave) this.initialize();

  this.clear();

  while(true) {
    const result = this.singleIteration(rng);

    if (result !== null) {
      return !!result;
    }
  }
};

/**
 * Check whether the previous generation completed successfully
 *
 * @returns {boolean}
 *
 * @public
 */
Model.prototype.isGenerationComplete = function () {
  return this.generationComplete;
};

/**
 *
 * @param {int} i
 * @param {int} t
 *
 * @protected
 */
Model.prototype.ban = function (i, t) {
  const comp = this.compatible[i][t];

  for (let d = 0; d < 4; d++) {
    comp[d] = 0;
  }

  this.wave[i][t] = false;

  this.stack[this.stackSize] = [i, t];
  this.stackSize++;

  this.sumsOfOnes[i] -= 1;
  this.sumsOfWeights[i] -= this.weights[t];
  this.sumsOfWeightLogWeights[i] -= this.weightLogWeights[t];

  const sum = this.sumsOfWeights[i];
  this.entropies[i] = Math.log(sum) - this.sumsOfWeightLogWeights[i] / sum;
};

/**
 * Clear the internal state to start a new generation
 *
 * @public
 */
Model.prototype.clear = function () {
  for (let i = 0; i < this.FMXxFMY; i++) {
    for (let t = 0; t < this.T; t++) {
      this.wave[i][t] = true;

      for (let d = 0; d < 4; d++) {
        this.compatible[i][t][d] = this.propagator[this.opposite[d]][t].length;
      }
    }

    this.sumsOfOnes[i] = this.weights.length;
    this.sumsOfWeights[i] = this.sumOfWeights;
    this.sumsOfWeightLogWeights[i] = this.sumOfWeightLogWeights;
    this.entropies[i] = this.startingEntropy;
  }

  this.initiliazedField = true;
  this.generationComplete = false;
};

module.exports = Model;
});
load("./overlapping-model",function(module,exports,require){
"use strict";

const Model = require('./model');

/**
 *
 * @param {Uint8Array|Uint8ClampedArray} data The RGBA data of the source image
 * @param {int} dataWidth The width of the source image
 * @param {int} dataHeight The height of the source image
 * @param {int} N Size of the patterns
 * @param {int} width The width of the generation
 * @param {int} height The height of the generation
 * @param {boolean} periodicInput Whether the source image is to be considered as periodic / as a repeatable texture
 * @param {boolean} periodicOutput Whether the generation should be periodic / a repeatable texture
 * @param {int} symmetry Allowed symmetries from 1 (no symmetry) to 8 (all mirrored / rotated variations)
 * @param {int} [ground=0] Id of the specific pattern to use as the bottom of the generation ( see https://github.com/mxgmn/WaveFunctionCollapse/issues/3#issuecomment-250995366 )
 *
 * @constructor
 */
const OverlappingModel = function OverlappingModel (data, dataWidth, dataHeight, N, width, height, periodicInput, periodicOutput, symmetry, ground) {
  ground = ground || 0;

  this.N = N;
  this.FMX = width;
  this.FMY = height;
  this.FMXxFMY = width * height;
  this.periodic = periodicOutput;

  const SMX = dataWidth;
  const SMY = dataHeight;
  const sample = new Array(SMX);
  for (let i = 0; i < SMX; i++) {
    sample[i] = new Array(dataHeight);
  }

  this.colors = [];
  const colorMap = {};

  for (let y = 0; y < dataHeight; y++) {
    for (let x = 0; x < dataWidth; x++) {
      const indexPixel = (y * dataWidth + x) * 4;
      const color = [data[indexPixel], data[indexPixel + 1], data[indexPixel + 2], data[indexPixel + 3]];
      const colorMapIndex = color.join('-');

      if (!colorMap.hasOwnProperty(colorMapIndex)) {
        colorMap[colorMapIndex] = this.colors.length;
        this.colors.push(color);
      }

      sample[x][y] = colorMap[colorMapIndex];
    }
  }

  const C = this.colors.length;
  const W = Math.pow(C, N * N);

  const pattern = function pattern (f) {
    let result = new Array(N * N);
    for (let y = 0; y < N; y++) {
      for (let x = 0; x < N; x++) {
        result[x + y * N] = f(x, y);
      }
    }

    return result;
  };

  const patternFromSample = function patternFromSample (x, y) {
    return pattern(function (dx, dy) {
      return sample[(x + dx) % dataWidth][(y + dy) % dataHeight];
    });
  };

  const rotate = function rotate (p) {
    return pattern(function (x, y) {
      return p[N - 1 - y + x * N];
    });
  };

  const reflect = function reflect (p) {
    return pattern(function (x, y) {
      return p[N - 1 - x + y * N];
    });
  };

  const index = function index (p) {
    let result = 0;
    let power = 1;

    for (let i = 0; i < p.length; i++) {
      result += p[p.length - 1 - i] * power;
      power *= C;
    }

    return result;
  };

  const patternFromIndex = function patternFromIndex (ind) {
    let residue = ind;
    let power = W;
    const result = new Array(N * N);

    for (let i = 0; i < result.length; i++) {
      power /= C;
      let count = 0;

      while (residue >= power) {
        residue -= power;
        count++;
      }

      result[i] = count;
    }

    return result;
  };

  const weights = {};
  const weightsKeys = []; // Object.keys won't preserve the order of creation, so we store them separately in an array

  for (let y = 0; y < (periodicInput ? dataHeight : dataHeight - N + 1); y++) {
    for (let x = 0; x < (periodicInput ? dataWidth : dataWidth - N + 1); x++) {
      const ps = new Array(8);
      ps[0] = patternFromSample(x, y);
      ps[1] = reflect(ps[0]);
      ps[2] = rotate(ps[0]);
      ps[3] = reflect(ps[2]);
      ps[4] = rotate(ps[2]);
      ps[5] = reflect(ps[4]);
      ps[6] = rotate(ps[4]);
      ps[7] = reflect(ps[6]);

      for (let k = 0; k < symmetry; k++) {
        const ind = index(ps[k]);

        if (!!weights[ind]) {
          weights[ind]++;
        } else {
          weightsKeys.push(ind);
          weights[ind] = 1;
        }
      }
    }
  }

  this.T = weightsKeys.length;
  this.ground = (ground + this.T) % this.T;
  this.patterns = new Array(this.T);
  this.weights = new Array(this.T);

  for (let i = 0; i < this.T; i++) {
    const w = parseInt(weightsKeys[i], 10);

    this.patterns[i] = patternFromIndex(w);
    this.weights[i] = weights[w]
  }

  const agrees = function agrees (p1, p2, dx, dy) {
    const xmin = dx < 0 ? 0 : dx;
    const xmax = dx < 0 ? dx + N : N;
    const ymin = dy < 0 ? 0 : dy;
    const ymax = dy < 0 ? dy + N : N;

    for (let y = ymin; y < ymax; y++) {
      for (let x = xmin; x < xmax; x++) {
        if (p1[x + N * y] != p2[x - dx + N * (y - dy)]) {
          return false;
        }
      }
    }

    return true;
  };

  this.propagator = new Array(4);

  for (let d = 0; d < 4; d++) {
    this.propagator[d] = new Array(this.T);
    for (let t = 0; t < this.T; t++) {
      const list = [];

      for (let t2 = 0; t2 < this.T; t2++) {
        if (agrees(this.patterns[t], this.patterns[t2], this.DX[d], this.DY[d])) {
          list.push(t2);
        }
      }

      this.propagator[d][t] = list;
    }
  }
};

OverlappingModel.prototype = Object.create(Model.prototype);
OverlappingModel.prototype.constructor = OverlappingModel;

/**
 * @param {int} x
 * @param {int} y
 *
 * @returns {boolean}
 *
 * @protected
 */
OverlappingModel.prototype.onBoundary = function (x, y) {
  return !this.periodic && (x + this.N  > this.FMX || y + this.N > this.FMY || x < 0 || y < 0);
};

/**
 * Clear the internal state
 *
 * @protected
 */
OverlappingModel.prototype.clear = function () {
  Model.prototype.clear.call(this);

  if (this.ground !== 0) {
    for (let x = 0; x < this.FMX; x++) {
      for (let t = 0; t < this.T; t++) {
        if (t !== this.ground) {
          this.ban(x + (this.FMY - 1) * this.FMX, t);
        }
      }

      for (let y = 0; y < this.FMY - 1; y++) {
        this.ban(x + y * this.FMX, this.ground);
      }
    }

    this.propagate();
  }
};

/**
 * Retrieve the RGBA data
 *
 * @param {Array|Uint8Array|Uint8ClampedArray} [array] Array to write the RGBA data into (must already be set to the correct size), if not set a new Uint8Array will be created and returned
 *
 * @returns {Array|Uint8Array|Uint8ClampedArray} RGBA data
 *
 * @public
 */
OverlappingModel.prototype.graphics = function (array) {
  array = array || new Uint8Array(this.FMXxFMY * 4);

  if (this.isGenerationComplete()) {
    this.graphicsComplete(array);
  } else {
    this.graphicsIncomplete(array);
  }

  return array;
};

/**
 * Set the RGBA data for a complete generation in a given array
 *
 * @param {Array|Uint8Array|Uint8ClampedArray} array Array to write the RGBA data into
 *
 * @protected
 */
OverlappingModel.prototype.graphicsComplete = function (array) {
  for (let y = 0; y < this.FMY; y++) {
    const dy = y < this.FMY - this.N + 1 ? 0 : this.N - 1;
    for (let x = 0; x < this.FMX; x++) {
      const dx = x < this.FMX - this.N + 1 ? 0 : this.N - 1;

      const pixelIndex = (y * this.FMX + x) * 4;
      const color = this.colors[this.patterns[this.observed[x - dx + (y - dy) * this.FMX]][dx + dy * this.N]];

      array[pixelIndex] = color[0];
      array[pixelIndex + 1] = color[1];
      array[pixelIndex + 2] = color[2];
      array[pixelIndex + 3] = color[3];
    }
  }
};

/**
 * Set the RGBA data for an incomplete generation in a given array
 *
 * @param {Array|Uint8Array|Uint8ClampedArray} array Array to write the RGBA data into
 *
 * @protected
 */
OverlappingModel.prototype.graphicsIncomplete = function (array) {
  for (let i = 0; i < this.FMXxFMY; i++) {
    const x = i % this.FMX;
    const y = i / this.FMX | 0;

    let contributors = 0;
    let r = 0;
    let g = 0;
    let b = 0;
    let a = 0;

    for (let dy = 0; dy < this.N; dy++) {
      for (let dx = 0; dx < this.N; dx++) {
        let sx = x - dx;
        if (sx < 0) sx += this.FMX;

        let sy = y - dy;
        if (sy < 0) sy += this.FMY;

        if (this.onBoundary(sx, sy)) continue;

        const s = sx + sy * this.FMX;

        for (let t = 0; t < this.T; t++) {
          if (this.wave[s][t]) {
            contributors++;

            const color = this.colors[this.patterns[t][dx + dy * this.N]];

            r += color[0];
            g += color[1];
            b += color[2];
            a += color[3];
          }
        }
      }
    }

    const pixelIndex = i * 4;

    array[pixelIndex] = r / contributors;
    array[pixelIndex + 1] = g / contributors;
    array[pixelIndex + 2] = b / contributors;
    array[pixelIndex + 3] = a / contributors;
  }
};

module.exports = OverlappingModel;
});
return modules['./overlapping-model'];})();
function mfLayoutForSeed(seed){const sample=['020202020','010301030','020202020','030101030','020202020','010301010','020202020'];const raw=new Uint8Array(9*7*4);let k=0;for(const row of sample)for(const ch of row){raw[k++]=+ch*70;raw[k++]=0;raw[k++]=0;raw[k++]=255}let s=(seed^0xa1b2c3d4)>>>0;const rand=()=>{s=(s+0x6D2B79F5)>>>0;let t=s;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return ((t^t>>>14)>>>0)/4294967296};for(let i=0;i<8;i++){const model=new MFWFC(raw,9,7,2,7,5,true,false,1);if(model.generate(rand)&&model.isGenerationComplete()){const g=model.graphics(),tiles=Array.from({length:35},(_,j)=>Math.round(g[j*4]/70));if(tiles.every(v=>v>=0&&v<=3)&&new Set(tiles).size>=3)return tiles}}throw Error('WFC layout contradiction')}
function mfNoiseForSeed(seed){let n=new MFNoise(seed|0);n.SetSeed(seed|0);n.SetNoiseType(MFNoise.NoiseType.OpenSimplex2);n.SetFrequency(5.2);n.SetFractalType(MFNoise.FractalType.FBm);n.SetFractalOctaves(3);return (x,y,z)=>n.GetNoise(x,y,z)}
function mfLayoutDistance(a,b){if(!a.wfc||!b.wfc)return 1;return a.wfc.reduce((s,v,i)=>s+(v!==b.wfc[i]),0)/a.wfc.length}
/*
TopoTopo half-edge constructor adapted from commit dbbd5764af885ec580c57feaa395aa50cf46ba82. Copyright (c) 2026 MB Faxcorp. Apache License 2.0; TypeScript types and unused methods removed.

                                 Apache License
                           Version 2.0, January 2004
                        http://www.apache.org/licenses/

   TERMS AND CONDITIONS FOR USE, REPRODUCTION, AND DISTRIBUTION

   1. Definitions.

      "License" shall mean the terms and conditions for use, reproduction,
      and distribution as defined by Sections 1 through 9 of this document.

      "Licensor" shall mean the copyright owner or entity authorized by
      the copyright owner that is granting the License.

      "Legal Entity" shall mean the union of the acting entity and all
      other entities that control, are controlled by, or are under common
      control with that entity. For the purposes of this definition,
      "control" means (i) the power, direct or indirect, to cause the
      direction or management of such entity, whether by contract or
      otherwise, or (ii) ownership of fifty percent (50%) or more of the
      outstanding shares, or (iii) beneficial ownership of such entity.

      "You" (or "Your") shall mean an individual or Legal Entity
      exercising permissions granted by this License.

      "Source" form shall mean the preferred form for making modifications,
      including but not limited to software source code, documentation
      source, and configuration files.

      "Object" form shall mean any form resulting from mechanical
      transformation or translation of a Source form, including but
      not limited to compiled object code, generated documentation,
      and conversions to other media types.

      "Work" shall mean the work of authorship, whether in Source or
      Object form, made available under the License, as indicated by a
      copyright notice that is included in or attached to the work
      (an example is provided in the Appendix below).

      "Derivative Works" shall mean any work, whether in Source or Object
      form, that is based on (or derived from) the Work and for which the
      editorial revisions, annotations, elaborations, or other modifications
      represent, as a whole, an original work of authorship. For the purposes
      of this License, Derivative Works shall not include works that remain
      separable from, or merely link (or bind by name) to the interfaces of,
      the Work and Derivative Works thereof.

      "Contribution" shall mean any work of authorship, including
      the original version of the Work and any modifications or additions
      to that Work or Derivative Works thereof, that is intentionally
      submitted to Licensor for inclusion in the Work by the copyright owner
      or by an individual or Legal Entity authorized to submit on behalf of
      the copyright owner. For the purposes of this definition, "submitted"
      means any form of electronic, verbal, or written communication sent
      to the Licensor or its representatives, including but not limited to
      communication on electronic mailing lists, source code control systems,
      and issue tracking systems that are managed by, or on behalf of, the
      Licensor for the purpose of discussing and improving the Work, but
      excluding communication that is conspicuously marked or otherwise
      designated in writing by the copyright owner as "Not a Contribution."

      "Contributor" shall mean Licensor and any individual or Legal Entity
      on behalf of whom a Contribution has been received by Licensor and
      subsequently incorporated within the Work.

   2. Grant of Copyright License. Subject to the terms and conditions of
      this License, each Contributor hereby grants to You a perpetual,
      worldwide, non-exclusive, no-charge, royalty-free, irrevocable
      copyright license to reproduce, prepare Derivative Works of,
      publicly display, publicly perform, sublicense, and distribute the
      Work and such Derivative Works in Source or Object form.

   3. Grant of Patent License. Subject to the terms and conditions of
      this License, each Contributor hereby grants to You a perpetual,
      worldwide, non-exclusive, no-charge, royalty-free, irrevocable
      (except as stated in this section) patent license to make, have made,
      use, offer to sell, sell, import, and otherwise transfer the Work,
      where such license applies only to those patent claims licensable
      by such Contributor that are necessarily infringed by their
      Contribution(s) alone or by combination of their Contribution(s)
      with the Work to which such Contribution(s) was submitted. If You
      institute patent litigation against any entity (including a
      cross-claim or counterclaim in a lawsuit) alleging that the Work
      or a Contribution incorporated within the Work constitutes direct
      or contributory patent infringement, then any patent licenses
      granted to You under this License for that Work shall terminate
      as of the date such litigation is filed.

   4. Redistribution. You may reproduce and distribute copies of the
      Work or Derivative Works thereof in any medium, with or without
      modifications, and in Source or Object form, provided that You
      meet the following conditions:

      (a) You must give any other recipients of the Work or
          Derivative Works a copy of this License; and

      (b) You must cause any modified files to carry prominent notices
          stating that You changed the files; and

      (c) You must retain, in the Source form of any Derivative Works
          that You distribute, all copyright, patent, trademark, and
          attribution notices from the Source form of the Work,
          excluding those notices that do not pertain to any part of
          the Derivative Works; and

      (d) If the Work includes a "NOTICE" text file as part of its
          distribution, then any Derivative Works that You distribute must
          include a readable copy of the attribution notices contained
          within such NOTICE file, excluding those notices that do not
          pertain to any part of the Derivative Works, in at least one
          of the following places: within a NOTICE text file distributed
          as part of the Derivative Works; within the Source form or
          documentation, if provided along with the Derivative Works; or,
          within a display generated by the Derivative Works, if and
          wherever such third-party notices normally appear. The contents
          of the NOTICE file are for informational purposes only and
          do not modify the License. You may add Your own attribution
          notices within Derivative Works that You distribute, alongside
          or as an addendum to the NOTICE text from the Work, provided
          that such additional attribution notices cannot be construed
          as modifying the License.

      You may add Your own copyright statement to Your modifications and
      may provide additional or different license terms and conditions
      for use, reproduction, or distribution of Your modifications, or
      for any such Derivative Works as a whole, provided Your use,
      reproduction, and distribution of the Work otherwise complies with
      the conditions stated in this License.

   5. Submission of Contributions. Unless You explicitly state otherwise,
      any Contribution intentionally submitted for inclusion in the Work
      by You to the Licensor shall be under the terms and conditions of
      this License, without any additional terms or conditions.
      Notwithstanding the above, nothing herein shall supersede or modify
      the terms of any separate license agreement you may have executed
      with Licensor regarding such Contributions.

   6. Trademarks. This License does not grant permission to use the trade
      names, trademarks, service marks, or product names of the Licensor,
      except as required for reasonable and customary use in describing the
      origin of the Work and reproducing the content of the NOTICE file.

   7. Disclaimer of Warranty. Unless required by applicable law or
      agreed to in writing, Licensor provides the Work (and each
      Contributor provides its Contributions) on an "AS IS" BASIS,
      WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or
      implied, including, without limitation, any warranties or conditions
      of TITLE, NON-INFRINGEMENT, MERCHANTABILITY, or FITNESS FOR A
      PARTICULAR PURPOSE. You are solely responsible for determining the
      appropriateness of using or redistributing the Work and assume any
      risks associated with Your exercise of permissions under this License.

   8. Limitation of Liability. In no event and under no legal theory,
      whether in tort (including negligence), contract, or otherwise,
      unless required by applicable law (such as deliberate and grossly
      negligent acts) or agreed to in writing, shall any Contributor be
      liable to You for damages, including any direct, indirect, special,
      incidental, or consequential damages of any character arising as a
      result of this License or out of the use or inability to use the
      Work (including but not limited to damages for loss of goodwill,
      work stoppage, computer failure or malfunction, or any and all
      other commercial damages or losses), even if such Contributor
      has been advised of the possibility of such damages.

   9. Accepting Warranty or Additional Liability. While redistributing
      the Work or Derivative Works thereof, You may choose to offer,
      and charge a fee for, acceptance of support, warranty, indemnity,
      or other liability obligations and/or rights consistent with this
      License. However, in accepting such obligations, You may act only
      on Your own behalf and on Your sole responsibility, not on behalf
      of any other Contributor, and only if You agree to indemnify,
      defend, and hold each Contributor harmless for any liability
      incurred by, or claims asserted against, such Contributor by reason
      of your accepting any such warranty or additional liability.

   END OF TERMS AND CONDITIONS

   APPENDIX: How to apply the Apache License to your work.

      To apply the Apache License to your work, attach the following
      boilerplate notice, with the fields enclosed by brackets "[]"
      replaced with your own identifying information. (Don't include
      the brackets!)  The text should be enclosed in the appropriate
      comment syntax for the file format. We also recommend that a
      file or class name and description of purpose be included on the
      same "printed page" as the copyright notice for easier
      identification within third-party archives.

   Copyright [yyyy] [name of copyright owner]

   Licensed under the Apache License, Version 2.0 (the "License");
   you may not use this file except in compliance with the License.
   You may obtain a copy of the License at

       http://www.apache.org/licenses/LICENSE-2.0

   Unless required by applicable law or agreed to in writing, software
   distributed under the License is distributed on an "AS IS" BASIS,
   WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
   See the License for the specific language governing permissions and
   limitations under the License.

*/
// JSDF src/mesh/surface-net.ts, upstream blob 7043e8bfe1ec1466f2c5bbae82b5fe0140cf05f6.
// Type annotations removed; algorithm preserved. Copyright (C) 2021 Michael Fogleman.
// Permission is hereby granted, free of charge, to any person obtaining a copy
// of this software and associated documentation files (the "Software"), to deal
// in the Software without restriction, including without limitation the rights
// to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
// copies of the Software, and to permit persons to whom the Software is
// furnished to do so, subject to the following conditions:
// The above copyright notice and this permission notice shall be included in all
// copies or substantial portions of the Software.
// THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
// IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
// FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
// AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
// LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
// OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
// THE SOFTWARE.
function surfaceNetVolume(volume) {
 const cornerOffsets=[[0,0,0],[1,0,0],[1,1,0],[0,1,0],[0,0,1],[1,0,1],[1,1,1],[0,1,1]];
 const cubeEdges=[[0,1],[1,2],[2,3],[3,0],[4,5],[5,6],[6,7],[7,4],[0,4],[1,5],[2,6],[3,7]];
 const {values,dims,bounds,step}=volume;const [nx,ny,nz]=dims;const cx=nx-1,cy=ny-1,cz=nz-1;
 const vertices=new Array(cx*cy*cz).fill(null),cubeValues=new Array(8);
 const sampleIndex=(x,y,z)=>x+y*nx+z*nx*ny,cellIndex=(x,y,z)=>x+y*cx+z*cx*cy;
 for(let z=0;z<cz;z++)for(let y=0;y<cy;y++)for(let x=0;x<cx;x++){
  let lo=Infinity,hi=-Infinity;for(let i=0;i<8;i++){const o=cornerOffsets[i],value=values[sampleIndex(x+o[0],y+o[1],z+o[2])];cubeValues[i]=value;lo=Math.min(lo,value);hi=Math.max(hi,value);}
  if(lo>=0||hi<0)continue;const point=[0,0,0];let crossings=0;
  for(const [a,b] of cubeEdges){const va=cubeValues[a],vb=cubeValues[b];if((va<0)===(vb<0))continue;const oa=cornerOffsets[a],ob=cornerOffsets[b],t=Math.abs(va-vb)<1e-12?.5:va/(va-vb);point[0]+=bounds[0][0]+(x+oa[0]+(ob[0]-oa[0])*t)*step[0];point[1]+=bounds[0][1]+(y+oa[1]+(ob[1]-oa[1])*t)*step[1];point[2]+=bounds[0][2]+(z+oa[2]+(ob[2]-oa[2])*t)*step[2];crossings++;}
  if(crossings>0)vertices[cellIndex(x,y,z)]=point.map(value=>value/crossings);
 }
 const triangles=[],vertex=(x,y,z)=>vertices[cellIndex(x,y,z)];
 const sameSign=(a,b)=>(a<0)===(b<0);
 const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
 const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
 const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
 function orientTriangle(triangle,gradient){const normal=cross(sub(triangle[1],triangle[0]),sub(triangle[2],triangle[0]));return dot(normal,gradient)<0?[triangle[0],triangle[2],triangle[1]]:triangle;}
 function addQuad(a,b,c,d,gradient,triangles){if(!a||!b||!c||!d)return;triangles.push(orientTriangle([a,b,c],gradient),orientTriangle([a,c,d],gradient));}
 function edgeGradient(volume,x,y,z){const {values,dims,step}=volume,[nx,ny,nz]=dims;const clampIndex=(v,s)=>Math.min(Math.max(v,0),s-1);const sample=(ix,iy,iz)=>values[clampIndex(ix,nx)+clampIndex(iy,ny)*nx+clampIndex(iz,nz)*nx*ny];return [(sample(x+1,y,z)-sample(x-1,y,z))/(2*step[0]),(sample(x,y+1,z)-sample(x,y-1,z))/(2*step[1]),(sample(x,y,z+1)-sample(x,y,z-1))/(2*step[2])];}
 for(let z=1;z<nz-1;z++)for(let y=1;y<ny-1;y++)for(let x=0;x<nx-1;x++){if(sameSign(values[sampleIndex(x,y,z)],values[sampleIndex(x+1,y,z)]))continue;addQuad(vertex(x,y-1,z-1),vertex(x,y,z-1),vertex(x,y,z),vertex(x,y-1,z),edgeGradient(volume,x,y,z),triangles);}
 for(let z=1;z<nz-1;z++)for(let y=0;y<ny-1;y++)for(let x=1;x<nx-1;x++){if(sameSign(values[sampleIndex(x,y,z)],values[sampleIndex(x,y+1,z)]))continue;addQuad(vertex(x-1,y,z-1),vertex(x,y,z-1),vertex(x,y,z),vertex(x-1,y,z),edgeGradient(volume,x,y,z),triangles);}
 for(let z=0;z<nz-1;z++)for(let y=1;y<ny-1;y++)for(let x=1;x<nx-1;x++){if(sameSign(values[sampleIndex(x,y,z)],values[sampleIndex(x,y,z+1)]))continue;addQuad(vertex(x-1,y-1,z),vertex(x,y-1,z),vertex(x,y,z),vertex(x-1,y,z),edgeGradient(volume,x,y,z),triangles);}
 return triangles;
}
// JSDF src/mesh/polygonize.ts blob 46bf8538ffe116c88b27d88b0468493d92a5b647; adapted JS, same tetrahedra and triangulation.
function polygonizeVolume(volume){const {values,dims,bounds,step}=volume,[nx,ny,nz]=dims,triangles=[];const corners=[[0,0,0],[1,0,0],[1,1,0],[0,1,0],[0,0,1],[1,0,1],[1,1,1],[0,1,1]],tets=[[0,5,1,6],[0,1,2,6],[0,2,3,6],[0,3,7,6],[0,7,4,6],[0,4,5,6]];const idx=(x,y,z)=>x+y*nx+z*nx*ny;const sub=(a,b)=>a.map((v,i)=>v-b[i]),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
for(let z=0;z<nz-1;z++)for(let y=0;y<ny-1;y++)for(let x=0;x<nx-1;x++){const vals=corners.map(o=>values[idx(x+o[0],y+o[1],z+o[2])]);if(vals.every(v=>v>=0)||vals.every(v=>v<0))continue;const pts=corners.map(o=>[bounds[0][0]+(x+o[0])*step[0],bounds[0][1]+(y+o[1])*step[1],bounds[0][2]+(z+o[2])*step[2]]);for(const tet of tets){const inside=tet.filter(i=>vals[i]<0),outside=tet.filter(i=>vals[i]>=0);if(!inside.length||!outside.length)continue;const g=sub(pts[outside[0]],pts[inside[0]]); // same orientation as tetra gradient along the inside-outside edge
const ip=(a,b)=>{if(a>b)[a,b]=[b,a];let va=vals[a],vb=vals[b],t=Math.abs(va-vb)<1e-12?.5:va/(va-vb);return pts[a].map((v,i)=>v+(pts[b][i]-v)*t)};const emit=(a,b,c)=>triangles.push(dot(cross(sub(b,a),sub(c,a)),g)<0?[a,c,b]:[a,b,c]);if(inside.length===1){let i=inside[0];emit(ip(i,outside[0]),ip(i,outside[1]),ip(i,outside[2]))}else if(inside.length===3){let o=outside[0];emit(ip(o,inside[0]),ip(o,inside[2]),ip(o,inside[1]))}else{let [i,j]=inside,[k,l]=outside,a=ip(i,k),b=ip(i,l),c=ip(j,k),d=ip(j,l);emit(a,c,d);emit(a,d,b)}}}return triangles;}
// META adapter: exact CPU transcription of demo sculpture GLSL, for offline mesh baking.
function field(mode,time,cut){
 const clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),mix=(a,b,t)=>a+(b-a)*t,sm=(a,b,k)=>{let h=clamp(.5+.5*(b-a)/k,0,1);return mix(b,a,h)-k*h*(1-h)},rot=(a,x,y)=>[Math.cos(a)*x+Math.sin(a)*y,-Math.sin(a)*x+Math.cos(a)*y],ball=(x,y,z,r)=>Math.hypot(x,y,z)-r,tor=(x,y,z,a,b)=>Math.hypot(Math.hypot(x,z)-a,y)-b;
 const cap=(x,y,z,ax,ay,az,bx,by,bz,r)=>{let vx=bx-ax,vy=by-ay,vz=bz-az,px=x-ax,py=y-ay,pz=z-az,h=clamp((px*vx+py*vy+pz*vz)/(vx*vx+vy*vy+vz*vz),0,1);return Math.hypot(px-vx*h,py-vy*h,pz-vz*h)-r};
 const branches=Array.from({length:7},(_,i)=>{let a=i*6.283185/7,vx=Math.cos(a),vz=Math.sin(a),r=1.35+.22*Math.sin(time*.9+i),s=.65+.15*Math.sin(time*.8+i);return [vx,vz,vx*r,.75+.35*Math.cos(a*2),vz*r,vx*s,1.92,vz*s]});
 return (x,y,z)=>{y-=2.15;if(mode===1){let h=clamp((y+2)/3.8,0,1);[x,z]=rot(.12*y+.15*Math.sin(time*.7)*h*h*(3-2*h),x,z)}let d=1000;
 if(mode===0){let ay=y+.25,outer=Math.max(Math.hypot(x,Math.max(ay,0))-1.66,Math.abs(z)-.63,-ay-1.68),inner=Math.max(Math.hypot(x,Math.max(ay,0))-1.13,Math.abs(z)-1.3,-ay-2);d=Math.max(-inner,outer);for(let i=0;i<5;i++){let bz=z-(i*.29-.58),rib=Math.max(Math.abs(Math.hypot(x,Math.max(y+.25,0))-1.69)-.075,Math.abs(bz)-.052,-y-1.93);d=Math.min(d,rib)}for(let s of [-1,1]){d=sm(d,cap(x,y,z,s*1.35,-1.8,0,s*2.05,-1.8,.82,.24),.18);d=Math.min(d,cap(x,y,z,s*2.05,-1.8,.82,s*1.42,.75,.43,.15))}d=Math.min(d,tor(x,y-1.82,z,.35,.10));}
 else if(mode===1){d=cap(x,y,z,0,-2,0,0,1.1,0,.39);for(let [vx,vz,bx,by,bz,ex,ey,ez] of branches){d=sm(d,cap(x,y,z,0,-.9,0,bx,by,bz,.22),.25);d=sm(d,cap(x,y,z,bx,by,bz,ex,ey,ez,.19),.22);d=sm(d,ball(x-ex,y-ey,z-ez,.27),.18);d=sm(d,cap(x,y,z,0,-1.35,0,vx*1.7,-2,vz*1.7,.18),.24)}d=Math.max(-ball(x,y-1.3,z,.47),d)}
 else {let [ax,ay]=rot(.28*time,x,y),[by,bz]=rot(-.23*time,y,z),[zx,zz]=rot(.35*time,x,z),[tx,ty]=rot(.6,zx,y);d=Math.min(tor(ax,ay,z,1.36,.13),tor(x,by,bz,1.59,.105),tor(tx,ty,zz,1.11,.09));let core=Math.max(ball(x-.25,y,z,.78),ball(x+.25,y,z,.78));core=Math.max(-Math.abs(y)+.11,core);d=Math.min(d,core,cap(x,y,z,0,-2.1,0,0,-1.5,0,.21));for(let i=0;i<8;i++){let a=i*.785398;d=Math.min(d,ball(x-1.59*Math.cos(a),by,bz-1.59*Math.sin(a),.17))}}
 return Math.max(-ball(x-.82,y-.15,z-.46,mix(-.15,1.02,cut)),d);
 };
}
const meshBounds=[[-2.65,-.4,-2.65],[2.65,4.65,2.65]];
function sampleVolume(mode,time,cut,n=72){let dims=[n,n,n],bounds=meshBounds,step=bounds[0].map((v,i)=>(bounds[1][i]-v)/(n-1)),values=new Float32Array(n*n*n),f=field(mode,time,cut);let i=0;for(let z=0;z<n;z++)for(let y=0;y<n;y++)for(let x=0;x<n;x++){let v=f(bounds[0][0]+x*step[0],bounds[0][1]+y*step[1],bounds[0][2]+z*step[2]);if((x===0||y===0||z===0||x===n-1||y===n-1||z===n-1)&&v<0)throw Error('SDF touches sample bounds');values[i++]=v}return {values,dims,bounds,step};}
function indexMesh(tris){const verts=[],indices=[],map=new Map;for(const tri of tris){let face=[];for(const p of tri){let key=p.map(v=>Math.round(v*1e8)).join(',');let id=map.get(key);if(id===undefined){id=verts.length/3;map.set(key,id);verts.push(...p)}face.push(id)}if(new Set(face).size===3)indices.push(...face)}return {positions:new Float32Array(verts),indices:new Uint32Array(indices)};}
function makeGLB(mesh,mode){let {positions,indices}=mesh,normals=new Float32Array(positions.length);for(let i=0;i<indices.length;i+=3){let a=indices[i]*3,b=indices[i+1]*3,c=indices[i+2]*3,ux=positions[b]-positions[a],uy=positions[b+1]-positions[a+1],uz=positions[b+2]-positions[a+2],vx=positions[c]-positions[a],vy=positions[c+1]-positions[a+1],vz=positions[c+2]-positions[a+2],nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;for(let j of [a,b,c]){normals[j]+=nx;normals[j+1]+=ny;normals[j+2]+=nz}}for(let i=0;i<normals.length;i+=3){let l=Math.hypot(normals[i],normals[i+1],normals[i+2])||1;normals[i]/=l;normals[i+1]/=l;normals[i+2]/=l}let min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];for(let i=0;i<positions.length;i++){let j=i%3;min[j]=Math.min(min[j],positions[i]);max[j]=Math.max(max[j],positions[i])}let a=positions.byteLength,b=normals.byteLength,d=indices.byteLength;let json={asset:{version:'2.0',generator:'META SDF Foundry / JSDF Surface Nets'},scene:0,scenes:[{nodes:[0]}],nodes:[{mesh:0}],meshes:[{name:['Sanctuary','Root organism','Astrolabe'][mode],primitives:[{attributes:{POSITION:0,NORMAL:1},indices:2,material:0}]}],materials:[{pbrMetallicRoughness:{baseColorFactor:[[.51,.46,.32,1],[.21,.45,.34,1],[.42,.53,.56,1]][mode],metallicFactor:mode===2?.65:0,roughnessFactor:.65}}],buffers:[{byteLength:a+b+d}],bufferViews:[{buffer:0,byteOffset:0,byteLength:a,target:34962},{buffer:0,byteOffset:a,byteLength:b,target:34962},{buffer:0,byteOffset:a+b,byteLength:d,target:34963}],accessors:[{bufferView:0,componentType:5126,count:positions.length/3,type:'VEC3',min,max},{bufferView:1,componentType:5126,count:normals.length/3,type:'VEC3'},{bufferView:2,componentType:5125,count:indices.length,type:'SCALAR'}]};let j=new TextEncoder().encode(JSON.stringify(json)),jl=(j.length+3)&~3,total=12+8+jl+8+a+b+d,out=new ArrayBuffer(total),dv=new DataView(out),u=new Uint8Array(out);dv.setUint32(0,0x46546c67,true);dv.setUint32(4,2,true);dv.setUint32(8,total,true);dv.setUint32(12,jl,true);dv.setUint32(16,0x4e4f534a,true);u.fill(32,20,20+jl);u.set(j,20);let o=20+jl;dv.setUint32(o,a+b+d,true);dv.setUint32(o+4,0x004e4942,true);u.set(new Uint8Array(positions.buffer),o+8);u.set(new Uint8Array(normals.buffer),o+8+a);u.set(new Uint8Array(indices.buffer),o+8+a+b);return out;}
function edgeIssues(mesh){let edges=new Map;for(let i=0;i<mesh.indices.length;i+=3){for(let k=0;k<3;k++){let a=mesh.indices[i+k],b=mesh.indices[i+(k+1)%3],key=a<b?a+','+b:b+','+a;edges.set(key,(edges.get(key)||0)+1)}}let bad=0;for(let v of edges.values())if(v!==2)bad++;return bad;}
function bake(mode,time,cut,n=72){let vol=sampleVolume(mode,time,cut,n),m=indexMesh(surfaceNetVolume(vol));m.algorithm='surface-net';if(edgeIssues(m)){m=indexMesh(polygonizeVolume(vol));m.algorithm='tetra';}if(!m.indices.length)throw Error('Empty mesh');m.edgeIssues=edgeIssues(m);return m;}




const families=['carved-sanctuary','viaduct','sun-temple','terraced-palace','cliff-city','guardian-statue'];
function rng(seed){let s=seed>>>0;return ()=>{s=(s+0x6D2B79F5)>>>0;let t=s;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return ((t^t>>>14)>>>0)/4294967296}}
const AG_PROFILES=[[0.0,0.17598,0.24797,0.30257,0.34798,0.38744,0.4227,0.4547,0.4841,0.51132,0.53672,0.56051,0.58293,0.60413,0.62421,0.64328,0.66143,0.67873,0.69524,0.71104,0.72617,0.74066,0.75452,0.76783,0.78062,0.79286,0.80463,0.81593,0.82678,0.8372,0.84719,0.8568,0.86601,0.87485,0.88332,0.89143,0.89921,0.90663,0.91376,0.92053,0.92701,0.93319,0.93904,0.94462,0.94991,0.9549,0.95962,0.96407,0.96823,0.97213,0.97578,0.97914,0.98225,0.98511,0.9877,0.99004,0.99214,0.994,0.99558,0.99693,0.99804,0.99889,0.99949,0.99986,1.0,0.99986,0.99949,0.99889,0.99804,0.99693,0.99558,0.994,0.99214,0.99004,0.9877,0.98511,0.98225,0.97914,0.97578,0.97213,0.96823,0.96407,0.95962,0.9549,0.94991,0.94462,0.93904,0.93319,0.92701,0.92053,0.91376,0.90663,0.89921,0.89143,0.88332,0.87485,0.86601,0.8568,0.84719,0.8372,0.82678,0.81593,0.80463,0.79286,0.78062,0.76783,0.75452,0.74066,0.72617,0.71104,0.69524,0.67873,0.66143,0.64328,0.62421,0.60413,0.58293,0.56051,0.53672,0.51132,0.4841,0.4547,0.4227,0.38744,0.34798,0.30257,0.24797,0.17598,0],[0,0.08983,0.14093,0.18337,0.22098,0.25532,0.28724,0.31724,0.34566,0.37275,0.39868,0.42357,0.44754,0.47067,0.49302,0.51465,0.53561,0.55592,0.57563,0.59476,0.61334,0.63138,0.64891,0.66593,0.68246,0.69852,0.71411,0.72925,0.74393,0.75817,0.77198,0.78535,0.7983,0.81082,0.82293,0.83462,0.8459,0.85677,0.86724,0.8773,0.88695,0.89621,0.90506,0.91352,0.92157,0.92923,0.9365,0.94337,0.94984,0.95592,0.9616,0.9669,0.9718,0.9763,0.98042,0.98414,0.98747,0.99041,0.99295,0.99511,0.99687,0.99824,0.99922,0.9998,1.0,0.9998,0.99922,0.99824,0.99687,0.99511,0.99295,0.99041,0.98747,0.98414,0.98042,0.9763,0.9718,0.9669,0.9616,0.95592,0.94984,0.94337,0.9365,0.92923,0.92157,0.91352,0.90506,0.89621,0.88695,0.8773,0.86724,0.85677,0.8459,0.83462,0.82293,0.81082,0.7983,0.78535,0.77198,0.75817,0.74393,0.72925,0.71411,0.69852,0.68246,0.66593,0.64891,0.63138,0.61334,0.59476,0.57563,0.55592,0.53561,0.51465,0.49302,0.47067,0.44754,0.42357,0.39868,0.37275,0.34566,0.31724,0.28724,0.25532,0.22098,0.18337,0.14093,0.08983,0.0],[0.0,0.16056,0.22698,0.27783,0.32053,0.35797,0.39161,0.42231,0.45063,0.47697,0.50159,0.5247,0.54647,0.56702,0.58644,0.60482,0.62223,0.63872,0.65434,0.66912,0.6831,0.69631,0.70877,0.7205,0.73152,0.74185,0.75149,0.76047,0.7688,0.77647,0.7835,0.7899,0.79567,0.80082,0.80535,0.80927,0.81257,0.81527,0.81736,0.81884,0.81972,0.82,0.82,0.82,0.82,0.82,0.82,0.82,0.82,0.82,0.82,0.82,0.82,0.82,0.82,0.82,0.82,0.82,0.82,0.82,0.82,0.82,0.82,0.82,0.82,0.82,0.82,0.82,0.82,0.82,0.82,0.82,0.82,0.82,0.82,0.82,0.82,0.82,0.82,0.82,0.82,0.82,0.82,0.82,0.82,0.82,0.82,0.82,0.81972,0.81884,0.81736,0.81527,0.81257,0.80927,0.80535,0.80082,0.79567,0.7899,0.7835,0.77647,0.7688,0.76047,0.75149,0.74185,0.73152,0.7205,0.70877,0.69631,0.6831,0.66912,0.65434,0.63872,0.62223,0.60482,0.58644,0.56702,0.54647,0.5247,0.50159,0.47697,0.45063,0.42231,0.39161,0.35797,0.32053,0.27783,0.22698,0.16056,0.0],[0,0.11741,0.17785,0.22855,0.27463,0.31798,0.3594,0.39923,0.43756,0.4743,0.50931,0.54241,0.57338,0.60204,0.62823,0.65186,0.67286,0.69125,0.7071,0.72057,0.73185,0.74121,0.74898,0.75549,0.76113,0.76629,0.77135,0.77669,0.78266,0.78954,0.7976,0.80702,0.8179,0.8303,0.84419,0.85946,0.87593,0.89338,0.91151,0.93,0.94849,0.9666,0.98397,1.00024,1.01507,1.02818,1.03933,1.04835,1.05512,1.05961,1.06186,1.06198,1.06015,1.05661,1.23164,1.22559,1.21881,1.21168,1.20457,1.19785,1.19185,1.18685,1.18311,1.18079,1.18,1.18079,1.18311,1.18685,1.19185,1.19785,1.20457,1.21168,1.21881,1.22559,1.23164,1.05661,1.06015,1.06198,1.06186,1.05961,1.05512,1.04835,1.03933,1.02818,1.01507,1.00024,0.98397,0.9666,0.94849,0.93,0.91151,0.89338,0.87593,0.85946,0.84419,0.8303,0.8179,0.80702,0.7976,0.78954,0.78266,0.77669,0.77135,0.76629,0.76113,0.75549,0.74898,0.74121,0.73185,0.72057,0.7071,0.69125,0.67286,0.65186,0.62823,0.60204,0.57338,0.54241,0.50931,0.4743,0.43756,0.39923,0.3594,0.31798,0.27463,0.22855,0.17785,0.11741,0.0],[0.06,0.1023,0.13517,0.16447,0.19129,0.21617,0.23949,0.26153,0.28255,0.30277,0.32241,0.34166,0.3607,0.37967,0.3987,0.41789,0.4373,0.45697,0.47691,0.4971,0.51747,0.53795,0.55844,0.57883,0.59897,0.61875,0.63801,0.65663,0.6745,0.69149,0.70754,0.72257,0.73655,0.74949,0.76138,0.7723,0.78231,0.79152,0.80004,0.80801,0.81558,0.82289,0.8301,0.83734,0.84475,0.85244,0.8605,0.869,0.87796,0.88741,0.8973,0.9076,0.91822,0.92904,0.93995,0.9508,0.96142,0.97166,0.98134,0.99032,0.99844,1.00556,1.01158,1.01642,1.02,1.0223,1.02332,1.02309,1.02166,1.01911,1.01555,1.01109,1.00587,1.00002,0.99368,0.98698,0.98006,0.97301,0.96592,0.95886,0.95187,0.94496,0.9381,0.93126,0.92437,0.91732,0.91,0.90229,0.89404,0.88511,0.87536,0.86466,0.85287,0.83989,0.82564,0.81006,0.79312,0.77482,0.75519,0.73429,0.71221,0.68905,0.66496,0.64008,0.61458,0.58862,0.56237,0.53599,0.50963,0.48342,0.45748,0.43188,0.40668,0.38192,0.35757,0.3336,0.30994,0.2865,0.26313,0.2397,0.21603,0.19192,0.16717,0.14154,0.11473,0.08641,0.05603,0.02252,0],[0.08,0.08,0.08,0.09702,0.11076,0.12244,0.1333,0.14426,0.15604,0.16925,0.18434,0.20167,0.22152,0.24405,0.26933,0.29735,0.328,0.36108,0.39633,0.43339,0.47184,0.51118,0.55084,0.59014,0.62822,0.66375,0.68358,0.68205,0.67754,0.67163,0.66525,0.65911,0.65381,0.64989,0.6478,0.64792,0.65057,0.65598,0.66431,0.67563,0.68994,0.70735,0.73248,0.76008,0.78983,0.82133,0.85411,0.88762,0.92125,0.95426,0.98565,1.01347,1.0146,1.00577,0.99476,0.98277,0.97061,0.95895,0.94836,0.93933,0.93229,0.9276,0.92553,0.92629,0.93,0.92629,0.92553,0.9276,0.93229,0.93933,0.94836,0.95895,0.97061,0.98277,0.99476,1.00577,1.0146,1.01347,0.98565,0.95426,0.92125,0.88762,0.85411,0.82133,0.78983,0.76008,0.73248,0.70735,0.68994,0.67563,0.66431,0.65598,0.65057,0.64792,0.6478,0.64989,0.65381,0.65911,0.66525,0.67163,0.67754,0.68205,0.68358,0.66375,0.62822,0.59014,0.55084,0.51118,0.47184,0.43339,0.39633,0.36108,0.328,0.29735,0.26933,0.24405,0.22152,0.20167,0.18434,0.16925,0.15604,0.14426,0.1333,0.12244,0.11076,0.09702,0.08,0.08,0.08],[0,0.02726,0.05443,0.08145,0.10822,0.13467,0.16072,0.18629,0.21131,0.2357,0.25939,0.2823,0.30438,0.32555,0.34576,0.36493,0.38302,0.39997,0.41573,0.43026,0.44351,0.45543,0.466,0.47519,0.48296,0.4893,0.49418,0.49759,0.49952,0.50002,0.50072,0.50241,0.50509,0.50876,0.5134,0.51902,0.52559,0.5331,0.54155,0.55091,0.56116,0.57229,0.58427,0.59707,0.61068,0.62506,0.64019,0.65604,0.67257,0.68975,0.70755,0.72594,0.74486,0.7643,0.78421,0.80454,0.82527,0.84634,0.86772,0.88936,0.91122,0.93326,0.95543,0.97769,1.0,0.97769,0.95543,0.93326,0.91122,0.88936,0.86772,0.84634,0.82527,0.80454,0.78421,0.7643,0.74486,0.72594,0.70755,0.68975,0.67257,0.65604,0.64019,0.62506,0.61068,0.59707,0.58427,0.57229,0.56116,0.55091,0.54155,0.5331,0.52559,0.51902,0.5134,0.50876,0.50509,0.50241,0.50072,0.50002,0.49952,0.49759,0.49418,0.4893,0.48296,0.47519,0.466,0.45543,0.44351,0.43026,0.41573,0.39997,0.38302,0.36493,0.34576,0.32555,0.30438,0.2823,0.25939,0.2357,0.21131,0.18629,0.16072,0.13467,0.10822,0.08145,0.05443,0.02726,0],[0,0.03921,0.07804,0.11611,0.15307,0.18856,0.22223,0.25376,0.28284,0.3092,0.33259,0.35277,0.36955,0.38278,0.39231,0.39807,0.4,0.42711,0.4472,0.46529,0.48219,0.49825,0.51368,0.5286,0.5431,0.55724,0.57106,0.58462,0.59793,0.61101,0.6239,0.63661,0.64915,0.66153,0.67376,0.68587,0.69784,0.70969,0.72144,0.73307,0.74461,0.75605,0.7674,0.77866,0.78984,0.80094,0.81196,0.82291,0.83379,0.8446,0.85535,0.86603,0.87665,0.88721,0.89772,0.90817,0.91857,0.92891,0.93921,0.94946,0.95966,0.96981,0.97992,0.98998,1.0,0.98998,0.97992,0.96981,0.95966,0.94946,0.93921,0.92891,0.91857,0.90817,0.89772,0.88721,0.87665,0.86603,0.85535,0.8446,0.83379,0.82291,0.81196,0.80094,0.78984,0.77866,0.7674,0.75605,0.74461,0.73307,0.72144,0.70969,0.69784,0.68587,0.67376,0.66153,0.64915,0.63661,0.6239,0.61101,0.59793,0.58462,0.57106,0.55724,0.5431,0.5286,0.51368,0.49825,0.48219,0.46529,0.4472,0.42711,0.4,0.39807,0.39231,0.38278,0.36955,0.35277,0.33259,0.3092,0.28284,0.25376,0.22223,0.18856,0.15307,0.11611,0.07804,0.03921,0],[0,0.04115,0.06743,0.091,0.11388,0.1371,0.1613,0.18686,0.21402,0.24285,0.2733,0.30518,0.33822,0.37205,0.4062,0.44018,0.47343,0.50538,0.53546,0.56312,0.58787,0.60926,0.62692,0.64059,0.65012,0.65544,0.65663,0.65387,0.64747,0.63784,0.62547,0.61097,0.59497,0.57816,0.56126,0.54496,0.52995,0.51684,0.50618,0.49841,0.49381,0.49253,0.49448,0.49906,0.50605,0.51641,0.53056,0.54867,0.57071,0.59649,0.62565,0.6577,0.69203,0.72795,0.76467,0.80136,0.83716,0.87121,0.90268,0.93079,0.95484,0.97421,0.98841,0.99708,1.0,0.99708,0.98841,0.97421,0.95484,0.93079,0.90268,0.87121,0.83716,0.80136,0.76467,0.72795,0.69203,0.6577,0.62565,0.59649,0.57071,0.54867,0.53056,0.51641,0.50605,0.49906,0.49448,0.49253,0.49381,0.49841,0.50618,0.51684,0.52995,0.54496,0.56126,0.57816,0.59497,0.61097,0.62547,0.63784,0.64747,0.65387,0.65663,0.65544,0.65012,0.64059,0.62692,0.60926,0.58787,0.56312,0.53546,0.50538,0.47343,0.44018,0.4062,0.37205,0.33822,0.30518,0.2733,0.24285,0.21402,0.18686,0.1613,0.1371,0.11388,0.091,0.06743,0.04115,0.0],[0,0.19249,0.2619,0.31354,0.3562,0.39318,0.42615,0.45611,0.48367,0.50928,0.53324,0.55579,0.57711,0.59733,0.61659,0.63496,0.65252,0.66935,0.68548,0.70098,0.71588,0.73021,0.74401,0.7573,0.77011,0.78245,0.79435,0.80582,0.81688,0.82754,0.83782,0.84771,0.85724,0.86642,0.87524,0.88373,0.89188,0.8997,0.9072,0.91438,0.92125,0.92781,0.93407,0.94002,0.94569,0.95105,0.95613,0.96092,0.96542,0.96964,0.97358,0.97725,0.98063,0.98374,0.98657,0.98913,0.99141,0.99343,0.99518,0.99665,0.99786,0.99879,0.99946,0.99987,1.0,0.99987,0.99946,0.99879,0.99786,0.99665,0.99518,0.99343,0.99141,0.98913,0.98657,0.98374,0.98063,0.97725,0.97358,0.96964,0.96542,0.96092,0.95613,0.95105,0.94569,0.94002,0.93407,0.92781,0.92125,0.91438,0.9072,0.8997,0.89188,0.88373,0.87524,0.86642,0.85724,0.84771,0.83782,0.82754,0.81688,0.80582,0.79435,0.78245,0.77011,0.7573,0.74401,0.73021,0.71588,0.70098,0.68548,0.66935,0.65252,0.63496,0.61659,0.59733,0.57711,0.55579,0.53324,0.50928,0.48367,0.45611,0.42615,0.39318,0.3562,0.31354,0.2619,0.19249,0.0],[0,0.00868,0.01723,0.02563,0.03391,0.04204,0.05004,0.0579,0.06563,0.07321,0.08066,0.08798,0.09516,0.1022,0.1091,0.11587,0.1225,0.12899,0.13535,0.14157,0.14766,0.1536,0.15941,0.16509,0.17063,0.17603,0.18129,0.18642,0.19141,0.19626,0.20098,0.20556,0.21,0.21431,0.21848,0.22251,0.22641,0.23017,0.23379,0.23728,0.24063,0.24384,0.24691,0.24985,0.25266,0.25532,0.25785,0.26024,0.2625,0.26462,0.2666,0.26845,0.27016,0.27173,0.27316,0.27446,0.27563,0.27665,0.27754,0.27829,0.27891,0.27938,0.27973,0.27993,0.28,0.27993,0.27973,0.27938,0.27891,0.27829,0.27754,0.27665,0.27563,0.27446,0.27316,0.27173,0.27016,0.26845,0.2666,0.26462,0.2625,0.26024,0.25785,0.25532,0.25266,0.24985,0.24691,0.24384,0.24063,0.23728,0.23379,0.23017,0.22641,0.22251,0.21848,0.21431,0.21,0.20556,0.20098,0.19626,0.19141,0.18642,0.18129,0.17603,0.17063,0.16509,0.15941,0.1536,0.14766,0.14157,0.13535,0.12899,0.1225,0.11587,0.1091,0.1022,0.09516,0.08798,0.08066,0.07321,0.06563,0.0579,0.05004,0.04204,0.03391,0.02563,0.01723,0.00868,0],[0,0.0191,0.03748,0.0552,0.07226,0.08873,0.10462,0.11999,0.13483,0.14919,0.16308,0.17652,0.18954,0.20215,0.21436,0.22618,0.23764,0.24874,0.25949,0.26991,0.28,0.28978,0.29924,0.3084,0.31728,0.32586,0.33417,0.3422,0.34997,0.35747,0.36471,0.3717,0.37844,0.38494,0.3912,0.39722,0.40301,0.40858,0.41391,0.41902,0.4239,0.42858,0.43304,0.43729,0.44131,0.44514,0.44875,0.45217,0.45538,0.45838,0.46119,0.4638,0.46621,0.46842,0.47043,0.47226,0.47389,0.47532,0.47656,0.47761,0.47847,0.47914,0.47961,0.4799,0.48,0.4799,0.47961,0.47914,0.47847,0.47761,0.47656,0.47532,0.47389,0.47226,0.47043,0.46842,0.46621,0.4638,0.46119,0.45838,0.45538,0.45217,0.44875,0.44514,0.44131,0.43729,0.43304,0.42858,0.4239,0.41902,0.41391,0.40858,0.40301,0.39722,0.3912,0.38494,0.37844,0.3717,0.36471,0.35747,0.34997,0.3422,0.33417,0.32586,0.31728,0.3084,0.29924,0.28978,0.28,0.26991,0.25949,0.24874,0.23764,0.22618,0.21436,0.20215,0.18954,0.17652,0.16308,0.14919,0.13483,0.11999,0.10462,0.08873,0.07226,0.0552,0.03748,0.0191,0]];
const AG_NAMES=["roman", "gothic", "bengali", "rajasthani", "bishnupuri", "mughal", "ogee", "tudor", "trefoil", "lancet", "flat", "segmental"];
function profileArch(x,y,z,r,h,d,profile,bottom=-.35){const u=Math.max(0,Math.min(128,(x/r+1)*64)),i=Math.min(127,Math.floor(u)),t=u-i,tab=AG_PROFILES[profile%AG_PROFILES.length],height=r*(tab[i]+(tab[i+1]-tab[i])*t);return Math.max(Math.abs(x)-r,y-h-height,Math.abs(z)-d,-y+bottom)}

const B=(x,y,z,a,b,c,r=0)=>{let u=Math.abs(x)-a,v=Math.abs(y)-b,w=Math.abs(z)-c;return Math.hypot(Math.max(u,0),Math.max(v,0),Math.max(w,0))+Math.min(Math.max(u,v,w),0)-r};
const E=(x,y,z,a,b,c)=>(Math.hypot(x/a,y/b,z/c)-1)*Math.min(a,b,c);
const C=(x,y,z,r,h)=>Math.max(Math.hypot(x,z)-r,Math.abs(y)-h);
const A=(x,y,z,r,h,d,style)=>Math.max(style===0?Math.hypot(x,Math.max(y-h,0))-r:style===1?Math.max(Math.hypot(x-r*.55,Math.max(y-h,0))-r*1.55,Math.hypot(x+r*.55,Math.max(y-h,0))-r*1.55):Math.max(Math.abs(x)-r,Math.max(y-h,0)*.82+Math.abs(x)*.35-r),Math.abs(z)-d,-y-.35);
function capsule(x,y,z,a,b,r){let u=b[0]-a[0],v=b[1]-a[1],w=b[2]-a[2],t=Math.max(0,Math.min(1,((x-a[0])*u+(y-a[1])*v+(z-a[2])*w)/(u*u+v*v+w*w)));return Math.hypot(x-a[0]-u*t,y-a[1]-v*t,z-a[2]-w*t)-r}
const S=(a,b,k)=>Math.min(a,b)-Math.max(k-Math.abs(a-b),0)**2/(4*k);
// A connected graph of modules, not a uniform scale of the reference mesh.
function architecturePlan(family,seed){if(!families.includes(family))throw Error('family');let R=rng(seed),int=(a,b)=>a+Math.floor(R()*(b-a+1)),f=(a,b)=>a+(b-a)*R(),style=int(0,2),n=int(2,4),tiers=int(2,4),layout=int(0,2),towers=int(0,2),roof=int(0,2),nodes=[],links=[];const wfc=mfLayoutForSeed(seed);if(family!=='guardian-statue'){layout=(wfc[8]+wfc[17])%3;roof=(wfc[10]+wfc[24])%3;style=(wfc[3]+wfc[12])%3;}let add=(role,x,y,z,w,h,d)=>{nodes.push({role,x,y,z,w,h,d});return nodes.length-1},link=(a,b)=>links.push([a,b]);let w=f(.65,.95),h=f(1.12,1.6),depth=f(.42,.72);let root=add('foundation',0,.13,0,3.35,.13,1.48);if(family==='carved-sanctuary'){n=int(1,3);tiers=int(1,2);let spacing=2.1;for(let i=0;i<n;i++){let x=(i-(n-1)/2)*spacing;link(root,add('arch',x,.3,0,w,h,depth));if(tiers===2)link(nodes.length-1,add('upper-arch',x,2.3,0,w*.67,.55,depth*.8))}}else if(family==='viaduct'){n=int(2,4);for(let i=0;i<n;i++)link(root,add('span',(i-(n-1)/2)*6.2/n,.25,0,2.5/n,h,depth));link(root,add('deck',0,2.25,0,3.3,.23,.83));if(towers)for(let s of [-1,1])link(root,add('tower',s*2.95,1.75,0,.33,1.5,.37))}else if(family==='sun-temple'||family==='terraced-palace'){let palace=family==='terraced-palace';n=int(3,6);tiers=palace?int(2,4):int(1,3);for(let j=0;j<tiers;j++)link(root,add('hall',layout===1?.16*j:0,(.36+(j+.5)*(2.65/tiers)),0,2.5-j*.42,1.40/tiers,1.25-j*.16));for(let i=0;i<n;i++)for(let s of [-1,1])link(root,add('column',(i-(n-1)/2)*4.6/(n-1),1.60,s*1.18,.15+f(0,.07),1.32,.18));if(towers)for(let s of [-1,1])link(root,add('tower',s*2.62,1.8,layout===2?s*.55:0,.35+f(0,.13),1.48,.42));link(root,add('roof',0,3.68,0,1.55,.38,1.02))}else if(family==='cliff-city'){n=int(2,4);tiers=int(2,4);for(let j=0;j<tiers;j++){let y=.45+j*3.05/tiers,span=2.7-j*.27;link(root,add('terrace',j%2&&layout===1?.26:0,y,.65,span,.1,.75));for(let i=0;i<n;i++)link(nodes.length-1,add('cave',(i-(n-1)/2)*span*1.55/n,y+.1,.58,.25+f(0,.11),.34+f(0,.22),1.1))}}else{n=int(1,3);tiers=int(1,3);link(root,add('body',0,1.55,0,.63+f(0,.18),1.24,.43));link(1,add('head',0,3.26,0,.33+f(0,.09),.48,.35));for(let s of [-1,1])link(1,add('arm',s*.72,layout===0?2.15:layout===1?2.7:1.68,.18,.17,.55,.17));if(towers)link(1,add('staff',layout===1?-.98:.98,1.86,.35,.085,1.5,.085))}return {family,seed:seed>>>0,style,n,tiers,layout,towers,roof,nodes,links,wfc,phase:f(0,6.28),rough:f(.014,.039)}}
function signature(p){return [p.family,p.style,p.n,p.tiers,p.layout,p.towers,p.roof,p.nodes.map(n=>n.role).join(',')].join('|')}
function graphDistance(a,b){if(a.family!==b.family)return 1;let keys=['style','n','tiers','layout','towers','roof'];return keys.reduce((s,k)=>s+(a[k]!==b[k]),0)/keys.length}
function nextPlan(family,seed,history=[]){for(let i=0;i<96;i++){let p=architecturePlan(family,(seed+Math.imul(i,0x9e3779b9))>>>0);if(history.every(q=>graphDistance(p,q)>=.5))return p}throw Error('diversity budget exhausted')}
function infiniteField(p){let {family,style,n,tiers,layout,towers,roof,nodes,rough,phase}=p;const mfNoise=mfNoiseForSeed(p.seed);const A=(x,y,z,r,h,d,style)=>profileArch(x,y,z,r,h,d,(p.seed%12+style)%12);return (x,y,z)=>{let d=1e3;if(family==='carved-sanctuary'){for(let o of nodes){if(o.role==='foundation')continue;let X=x-o.x,Y=y-o.y,r=o.w;let shell=Math.max(A(X,Y,z,r+.29,o.h,o.d,style),-A(X,Y,z,r,o.h,o.d+.25,style));shell=Math.max(shell,-Y-.1);d=Math.min(d,shell);if(o.role==='arch')d=Math.min(d,B(X,y-.16,z,r+.31,.16,o.d+.1,.035))}if(n>1)d=Math.min(d,B(x,y-.08,z,n*1.06,.09,.6,.03));}else if(family==='viaduct'){d=B(x,y-1.24,z,3.25,1.22,.60,.065);for(let o of nodes)if(o.role==='span')d=Math.max(d,-A(x-o.x,y-.10,z,o.w,o.h,.95,style));d=Math.min(d,B(x,y-2.43,z,3.45,.18,.91,.065));for(let s of [-1,1]){for(let j=0;j<=n*2;j++)d=Math.min(d,B(x-(-3.22+j*6.44/(n*2)),y-2.79,z-s*.82,.09,.24,.12,.035));d=Math.min(d,B(x,y-3.02,z-s*.82,3.35,.07,.12,.025))}for(let o of nodes)if(o.role==='tower')d=Math.min(d,C(x-o.x,y-1.8,z,o.w,1.56),E(x-o.x,y-3.44,z,.44,.47,.43));}else if(family==='sun-temple'||family==='terraced-palace'){d=B(x,y-.15,z,3.14,.15,1.6,.055);for(let o of nodes){let X=x-o.x,Y=y-o.y,Z=z-o.z;if(o.role==='hall'){let b=B(X,Y,Z,o.w,o.h,o.d,.07);for(let j=0;j<Math.min(n,4);j++)b=Math.max(b,-A(X-(j-(Math.min(n,4)-1)/2)*o.w*.43,Y+o.h,Z,.19,o.h*.55,o.d+.15,style));d=Math.min(d,b,B(X,Y+o.h,Z,o.w+.12,.095,o.d+.09,.04))}if(o.role==='column')d=Math.min(d,C(X,Y,Z,o.w,o.h),B(X,Y+o.h,Z,o.w+.08,.13,o.w+.08,.035),B(X,Y-o.h,Z,o.w+.09,.13,o.w+.09,.035));if(o.role==='tower')d=Math.min(d,C(X,Y,Z,o.w,o.h),E(X,Y-o.h,Z,o.w*1.25,.45,o.w*1.25));}let height=family==='sun-temple'?2.95:3.37;d=Math.min(d,B(x,y-height,z,2.58,.18,1.42,.055));if(roof===0)for(let j=0;j<3;j++)d=Math.min(d,B(x,y-height-.24-j*.22,z,2.35-j*.58,.16,1.3-j*.32,.055));else if(roof===1)d=Math.min(d,E(x,y-height-.08,z,1.67,.85,1.13));else for(let s of [-1,1])d=Math.min(d,E(x-s*.95,y-height-.12,z,.76,.78,.77));}else if(family==='cliff-city'){let rock=S(E(x+.82,y-1.70,z+.1,2.23,1.92,1.35),E(x-1.03,y-1.85,z+.13,1.8,2.15,1.45),.25);d=Math.max(rock,-y);for(let o of nodes){if(o.role==='terrace')d=Math.min(d,B(x-o.x,y-o.y,z-o.z,o.w,o.h,o.d,.055));if(o.role==='cave')d=Math.max(d,-A(x-o.x,y-o.y,z-o.z,o.w,o.h,o.d,style))}}else{d=B(x,y-.15,z,1.35,.15,.83,.06);d=Math.min(d,B(x,y-.39,z,1.16,.16,.70,.04));let body=nodes[1],head=nodes[2],f=E(x,y-1.52,z,body.w*(layout===2?1.35:.92),1.18,roof===2?.65:.46);f=S(f,E(x,y-2.32,z,.64,.64,.40),.16);f=S(f,E(x,y-2.90,z,.25,.4,.26),.12);f=S(f,E(x,y-head.y,z,head.w,.49,.35),.07);if(roof===2)f=Math.min(f,E(x,y-3.85,z,.43,.29,.41));if(roof!==0)f=Math.min(f,Math.max(E(x,y-head.y,z,.49,.61,.45),-E(x,y-head.y,z-.30,.33,.41,.24)));for(let o of nodes)if(o.role==='arm'){let s=Math.sign(o.x);f=S(f,capsule(x,y,z,[s*.48,2.63,0],[o.x*(layout===1?1.8:1),o.y,.11],.2),.11);f=S(f,capsule(x,y,z,[o.x*(layout===1?1.8:1),o.y,.11],[s*(layout===1?1.78:.61),o.y+(layout===1?.65:-.35),.41],.16),.07)}for(let j=-n;j<=n;j++)f=Math.max(f,-capsule(x,y,z,[j*.14,.68,.38],[j*.10,2.02,.41],.032));if(style===1)f=Math.min(f,E(x+.78,y-1.90,z-.46,.49,.68,.14));if(style===2)f=Math.min(f,E(x,y-2.12,z+.38,.94,.78,.16));d=Math.min(d,f);for(let o of nodes)if(o.role==='staff')d=Math.min(d,C(x-o.x,y-1.85,z-o.z,.085,1.50),E(x-o.x,y-3.47,z-o.z,.15,.22,.15));}let perturb=rough*(.75*mfNoise(x,y,z)+.25*Math.sin(x*12+phase)*Math.sin(y*13-z*7));return Math.max(d+perturb,-y-.08)}}
function normals(p,i){let n=new Float32Array(p.length);for(let j=0;j<i.length;j+=3){let a=i[j]*3,b=i[j+1]*3,c=i[j+2]*3,u=p[b]-p[a],v=p[b+1]-p[a+1],w=p[b+2]-p[a+2],x=p[c]-p[a],y=p[c+1]-p[a+1],z=p[c+2]-p[a+2];for(let k of [a,b,c]){n[k]+=v*z-w*y;n[k+1]+=w*x-u*z;n[k+2]+=u*y-v*x}}for(let j=0;j<n.length;j+=3){let l=Math.hypot(n[j],n[j+1],n[j+2])||1;n[j]/=l;n[j+1]/=l;n[j+2]/=l}return n}
function generateArchitecture(plan,res=76,fieldFactory=infiniteField){let f=fieldFactory(plan),bounds=[[-4.0,-.38,-2.3],[4.0,4.8,2.3]],dims=[res,Math.ceil(res*5.18/8),Math.ceil(res*4.6/8)],step=bounds[0].map((v,i)=>(bounds[1][i]-v)/(dims[i]-1)),values=new Float32Array(dims[0]*dims[1]*dims[2]);let j=0;for(let z=0;z<dims[2];z++)for(let y=0;y<dims[1];y++)for(let x=0;x<dims[0];x++){let d=f(bounds[0][0]+x*step[0],bounds[0][1]+y*step[1],bounds[0][2]+z*step[2]);if(!Number.isFinite(d)||((!x||!y||!z||x===dims[0]-1||y===dims[1]-1||z===dims[2]-1)&&d<=0))throw Error('clipped field');values[j++]=d}let vol={values,dims,bounds,step},m=indexMesh(surfaceNetVolume(vol));if(edgeIssues(m))m=indexMesh(polygonizeVolume(vol));if(!m.indices.length||edgeIssues(m))throw Error('invalid edge incidence');let n=normals(m.positions,m.indices),qp=Int16Array.from(m.positions,x=>Math.round(x*4096)),qn=Int8Array.from(n,x=>Math.round(Math.max(-1,Math.min(1,x))*127));let lo=Infinity,hi=-Infinity,r=0;for(let j=1;j<qp.length;j+=3){lo=Math.min(lo,qp[j]);hi=Math.max(hi,qp[j])}for(let j=0;j<qp.length;j+=3)r=Math.max(r,Math.hypot(qp[j],qp[j+1]-(lo+hi)/2,qp[j+2])/4096);return {recipe:plan.family,qp,qn,i:m.indices,r,plan,signature:signature(plan)}}

function shapeFingerprint(p,fieldFactory=infiniteField){let f=fieldFactory(p),a=new Uint8Array(24*18*14),k=0;for(let z=0;z<14;z++)for(let y=0;y<18;y++)for(let x=0;x<24;x++)a[k++]=f(-3.8+x*7.6/23,y*4.5/17,-2.1+z*4.2/13)<0?1:0;return a;}
function shapeDistance(a,b){let d=0,u=0;for(let i=0;i<a.length;i++){d+=a[i]!==b[i];u+=a[i]||b[i]}return u?d/u:0;}
function createVariant(family,seed,history=[],res=72){for(let i=0;i<48;i++){let plan=architecturePlan(family,(seed+Math.imul(i,0x9e3779b9))>>>0);let fingerprint=shapeFingerprint(plan);if(history.some(h=>graphDistance(plan,h.plan)<.34||shapeDistance(fingerprint,h.fingerprint)<.13))continue;try{let m=generateArchitecture(plan,res);return {...m,fingerprint}}catch(e){if(i===47)throw e}}throw Error('No sufficiently distinct valid variant within budget')}

// Recursive stone grammar: each child has an actual overlap witness in its parent.
// Original geometry is never replaced. All added volumes are included in the sampled SDF.
const clampR=(v,a,b)=>Math.max(a,Math.min(b,v));
function rngR(seed){let s=seed>>>0;return()=>{s=(s+0x6d2b79f5)>>>0;let t=Math.imul(s^s>>>15,s|1);t^=t+Math.imul(t^t>>>7,t|61);return ((t^t>>>14)>>>0)/4294967296}}
function boxR(x,y,z,a,b,c,r=.035){let u=Math.abs(x)-a+r,v=Math.abs(y)-b+r,w=Math.abs(z)-c+r;return Math.hypot(Math.max(0,u),Math.max(0,v),Math.max(0,w))+Math.min(0,Math.max(u,v,w))-r}
function archR(x,y,z,r,h,d,style){return profileArch(x,y,z,r,h,d,style,-.04)}
function nodeR(o,x,y,z){x-=o.x;y-=o.y;z-=o.z;let f=boxR(x,y,z,o.w,o.h,o.d,Math.min(.045,o.w*.18));if(o.role==='arcade'){let opening=archR(x,y+o.h+.025,z,o.w*.53,o.h*.73,o.d+.10,o.style);f=Math.max(f,-opening)}else if(o.role==='buttress'){// sloped stone shoulder and vertical recessed channel
 f=Math.max(f,Math.abs(x)-o.w*(1-.24*clampR((y+o.h)/(2*o.h),0,1)));let niche=archR(x,y+o.h*.54,z-o.side*o.d,o.w*.40,o.h*.58,o.d*.52,o.style);f=Math.max(f,-niche);
 }else if(o.role==='spire'){let taper=1-.72*clampR((y+o.h)/(2*o.h),0,1);f=Math.max(f,Math.abs(x)-o.w*taper,Math.abs(z)-o.d*taper)}
 if(o.role!=='spire'){let cap=boxR(x,y-o.h*.83,z,o.w*1.06,.085,o.d*1.04,.025);f=Math.min(f,cap)}return f}
function overlapsR(a,b,o){for(let j=0;j<7;j++)for(let i=0;i<7;i++)for(let k=0;k<5;k++){let x=o.x+(i/6*2-1)*o.w*.96,y=o.y+(j/6*2-1)*o.h*.96,z=o.z+(k/4*2-1)*o.d*.96;if(a(x,y,z)<-.025&&b(x,y,z)<-.025)return true}return false}
// Cross-linked recursive architecture. Links are load-bearing SDF volumes, not overlays.
function galleryField(b,x,y,z){
 const X=x-b.x,Z=z-b.z,u=X*b.ux+Z*b.uz,v=-X*b.uz+Z*b.ux,Y=y-b.y;
 const outer=boxR(u,Y,v,b.w,b.h,b.d,.035);
 const r=b.open, a=Math.max(0,Math.min(128,(u/r+1)*64)),i=Math.min(127,Math.floor(a)),t=a-i,tab=AG_PROFILES[b.style%AG_PROFILES.length];
 const arch=b.rise*(tab[i]+(tab[i+1]-tab[i])*t)/b.profileMax;
 const opening=Math.max(Math.abs(u)-r,Y+b.h-.045-arch,Math.abs(v)-b.d-.09,-Y-b.h-.18);
 const deck=boxR(u,Y-b.h+.085,v,b.w+.025,.085,b.d+.035,.025);
 return Math.min(Math.max(outer,-opening),deck);
}
function linkRecursiveBranches(p){
 const nodes=p.recursive.nodes,roots=nodes.map((n,i)=>({n,i})).filter(q=>q.n.parent<0);
 if(p.family==='guardian-statue')return []; // never add structures over the original statue
 const R=rngR(p.seed^0xd8b1c051),base=infiniteField(p),pairs=[];
 for(let i=0;i<roots.length;i++)for(let j=i+1;j<roots.length;j++){
  const a=roots[i],b=roots[j],dx=b.n.x-a.n.x,dz=b.n.z-a.n.z,L=Math.hypot(dx,dz);
  if(a.n.side!==b.n.side||L<.95||L>3.05||Math.abs(dz)>.70||Math.abs(dx)<.85)continue;
  pairs.push({a,b,dx,dz,L,score:L+R()*.35});
 }
 pairs.sort((a,b)=>a.score-b.score);const links=[];
 for(const q of pairs){
  if(links.length>=2)break;
  const {a,b,dx,dz,L}=q;if(links.some(l=>l.a===a.i||l.b===a.i||l.a===b.i||l.b===b.i))continue;
  const h=.26+R()*.07,style=(p.seed+Math.floor(R()*12))%12,profileMax=Math.max(...AG_PROFILES[style]);
  const g={a:a.i,b:b.i,x:(a.n.x+b.n.x)/2,z:(a.n.z+b.n.z)/2,y:Math.min(a.n.y+a.n.h,b.n.y+b.n.h)-.18,ux:dx/L,uz:dz/L,w:L/2+.14,h,d:.19+R()*.06,open:Math.max(.20,L/2-.23),rise:h*1.23,style,profileMax};
  if(!Number.isFinite(profileMax)||profileMax<=0||Math.abs(g.x)+Math.abs(g.ux)*g.w+Math.abs(g.uz)*g.d+.08>3.85||Math.abs(g.z)+Math.abs(g.uz)*g.w+Math.abs(g.ux)*g.d+.08>2.16||g.y-g.h<.11)continue;
  const field=(x,y,z)=>galleryField(g,x,y,z);
  if(!overlapsR((x,y,z)=>nodeR(a.n,x,y,z),field,a.n)||!overlapsR((x,y,z)=>nodeR(b.n,x,y,z),field,b.n))continue;
  // At least one section must be exposed outside the base and existing branches.
  let exposed=0;
  for(let i=0;i<7;i++)for(let j=0;j<3;j++){
   const u=(i/6-.5)*L*.66,v=(j-1)*g.d*.65,x=g.x+u*g.ux-v*g.uz,z=g.z+u*g.uz+v*g.ux,y=g.y+g.h*.60;
   if(field(x,y,z)<-.035&&base(x,y,z)>.035&&nodes.every(n=>nodeR(n,x,y,z)>.035))exposed++;
  }
  if(exposed<3)continue;links.push(g);
 }
 return links;
}

function recursivePlan(family,seed){let plan=architecturePlan(family,seed),base=infiniteField(plan),R=rngR(seed^0x9f3a21d7),nodes=[],links=[],maxDepth=3+(R()>.55?1:0),limit=28,style=plan.style;let stat=family==='guardian-statue';let count=family==='carved-sanctuary'?2+Math.floor(R()*2):stat?2:2+Math.floor(R()*4);const side=R()<.5?1:-1;
 function grow(parent,anchor,depth){if(nodes.length>=limit||depth>maxDepth)return;let o={...anchor,depth,parent,style:(seed%12+style+Math.floor(R()*3))%12,side:anchor.side,role:anchor.role|| (depth===0?(R()<.5?'arcade':'buttress'):depth===maxDepth?'spire':R()<.42?'arcade':'buttress')};if(Math.abs(o.x)+o.w*1.08>3.85||Math.abs(o.z)+o.d*1.08>2.16||o.y+o.h+.09>4.62||o.y-o.h<-.10||Math.min(o.w,o.h,o.d)<.14)return;
 let prior=parent<0?base:(x,y,z)=>nodeR(nodes[parent],x,y,z);if(!overlapsR(prior,(x,y,z)=>nodeR(o,x,y,z),o))return;
 let id=nodes.length;nodes.push(o);links.push([parent,id]);if(depth>=maxDepth||stat&&depth>=2)return;
 // A gallery may split into two smaller upper bays; otherwise a single asymmetric tier.
 const branches=o.role==='arcade'&&o.w>.47&&R()<.65?2:1,scale=.68+R()*.13;
 for(let j=0;j<branches;j++){let w=o.w*(branches===2?.49:scale),h=Math.max(.16,o.h*scale*.84),d=o.d*scale;let child={x:o.x+(branches===2?(j?1:-1)*o.w*.43:(R()-.5)*o.w*.34),y:o.y+o.h+h-.25,z:o.z+(R()-.5)*o.d*.32,w,h,d,side:o.side,role:depth+1===maxDepth?'spire':R()<.46?'arcade':'buttress'};grow(id,child,depth+1)}
 // Lower buttresses can branch into a supported side-bay sharing the same footing.
 if(depth<2&&o.role==='buttress'&&o.w>.4&&R()<.58){let h=o.h*.73,w=o.w*.69,d=o.d*.83;grow(id,{x:o.x+(R()<.5?-1:1)*(o.w+w-.18),y:o.y-o.h+h,z:o.z,w,h,d,side:o.side,role:'arcade'},depth+1)}
 }
 const candidates=[];for(let j=0;j<19;j++){let x=-3.15+j*.35;if(stat&&Math.abs(x)>1.1)continue;for(let s of [side,-side]){let y=stat?.2:.36;for(let q=1.92;q>=.08;q-=.06){if(base(x,y,s*q)<-.085){candidates.push({x,y,z:s*q,side:s});break}}}}for(let j=candidates.length-1;j>0;j--){let k=Math.floor(R()*(j+1));[candidates[j],candidates[k]]=[candidates[k],candidates[j]]}if(!stat){const pref=a=>{const col=Math.max(0,Math.min(6,Math.round((a.x+3.15)/6.3*6)));const t=plan.wfc[(a.side===side?1:3)*7+col];return t===3?2:t===2?1:0};candidates.sort((a,b)=>pref(b)-pref(a))}let roots=[];for(let a of candidates){if(roots.length>=count)break;if(roots.some(b=>Math.abs(a.x-b.x)<.88&&a.side===b.side))continue;let w=stat?.32+R()*.10:.42+R()*.30,h=stat?.24+R()*.09:.54+R()*.36,d=stat?.34:.42+R()*.16,z=clampR(a.z+a.side*d*.23,-1.54,1.54);let before=nodes.length;grow(-1,{x:a.x,y:h-.035,z,w,h,d,side:a.side},0);if(nodes.length>before)roots.push(a)}
 if(!nodes.some(o=>o.depth>=2))throw Error('insufficient supported recursive depth');plan.recursive={version:2,maxDepth,nodes,links};plan.recursive.crossLinks=linkRecursiveBranches(plan);if(family!=='guardian-statue'&&!plan.recursive.crossLinks.length)throw Error('no supported exposed gallery');return plan}
function recursiveField(p){let base=infiniteField(p),nodes=p.recursive?.nodes||[],galleries=p.recursive?.crossLinks||[];return (x,y,z)=>{let d=base(x,y,z);for(let o of nodes){if(Math.abs(x-o.x)>o.w*1.1+.12||Math.abs(y-o.y)>o.h+.12||Math.abs(z-o.z)>o.d*1.1+.12)continue;d=Math.min(d,nodeR(o,x,y,z))}for(let g of galleries){if(Math.abs(y-g.y)>g.h+.11||Math.abs(x-g.x)>g.w+g.d+.12||Math.abs(z-g.z)>g.w+g.d+.12)continue;d=Math.min(d,galleryField(g,x,y,z))}return d}}
function recursiveFingerprint(p){return shapeFingerprint(p,recursiveField)}
function recursiveSignature(p){return signature(p)+'|wfc:'+p.wfc.join('')+'|'+p.recursive.nodes.map(o=>[o.parent,o.role,o.depth,Math.round(o.x*10),Math.round(o.z*10)].join(':')).join(',')+'|g:'+ (p.recursive.crossLinks||[]).map(g=>[g.a,g.b,g.style,Math.round(g.w*10)].join(':')).join(',')}
function recursiveGraphDistance(a,b){if(a.family!==b.family)return 1;let keys=p=>new Set([...p.recursive.nodes.map(o=>[o.role,o.depth,Math.round(o.x*2),Math.round(o.z*2),o.parent<0?'root':p.recursive.nodes[o.parent].role].join(':')),...(p.recursive.crossLinks||[]).map(g=>['gallery',Math.round(g.x*2),Math.round(g.z*2),Math.round(g.w*2),g.style].join(':'))]),x=keys(a),y=keys(b),u=new Set([...x,...y]);let d=[...u].filter(k=>x.has(k)!==y.has(k)).length/Math.max(1,u.size);return .55*graphDistance(a,b)+.45*d}
function createRecursiveVariant(family,seed,history=[],res=72){if(!families.includes(family)||!Number.isInteger(seed)||seed<0||seed>0xffffffff||!Number.isInteger(res)||res<48||res>96)throw Error('invalid recursive request');history=history.filter(h=>h?.plan?.family===family&&h.plan.recursive).slice(-3);let last;for(let k=0;k<48;k++){try{let plan=recursivePlan(family,(seed+Math.imul(k,0x9e3779b9))>>>0),fingerprint=recursiveFingerprint(plan);if(history.some(h=>recursiveGraphDistance(plan,h.plan)<.32||shapeDistance(fingerprint,h.fingerprint)<.13||mfLayoutDistance(plan,h.plan)<.20))continue;let mesh=generateArchitecture(plan,res,recursiveField);mesh.topology=topoGate(mesh);mesh.plan.archProfile=AG_NAMES[mesh.plan.seed%12];return {...mesh,signature:recursiveSignature(plan),fingerprint}}catch(e){last=e}}throw last||Error('recursive diversity budget exhausted')}

// TopoTopo (c) 2026 MB Faxcorp; Apache-2.0.
// Adapted from src/core/halfedge.ts, commit dbbd5764af885ec580c57feaa395aa50cf46ba82.
// Original constructor algorithm, TypeScript types removed; query methods omitted.
class TopoHalfEdge {
  nonManifoldEdges = new Set(); flippedEdges = new Set();
  constructor(g) {
    this.geo = g;
    this.srcVertexPoint = g.vertexPoint; this.srcPrimStart = g.primStart; this.srcPrimClosed = g.primClosed; this.srcNumPoints = g.numPoints;
    const vp = g.vertexPoint, np = g.numPoints, nprim = g.numPrims;
    this.faceFirst = new Int32Array(nprim).fill(-1);
    this.vertexHalf = new Int32Array(g.numVertices).fill(-1);
    let nh = 0;
    for (let p = 0; p < nprim; p++) {
      if (!g.primClosed[p]) continue;
      const s = g.primStart[p], e = g.primStart[p + 1];
      if (e - s < 3) continue;
      let ok = true;
      for (let v = s; v < e; v++) if (vp[v] === vp[v + 1 < e ? v + 1 : s]) { ok = false; break; }
      if (!ok) continue;
      for (let v = s; v < e; v++) this.vertexHalf[v] = nh++;
    }
    this.numHalfEdges = nh;
    const O = (this.heOrigin = new Int32Array(nh)), F = (this.heFace = new Int32Array(nh));
    const N = (this.heNext = new Int32Array(nh)), PV = (this.hePrev = new Int32Array(nh));
    const T = (this.heTwin = new Int32Array(nh).fill(-1)), V = (this.heVertex = new Int32Array(nh));
    for (let p = 0; p < nprim; p++) {
      const s = g.primStart[p], first = this.vertexHalf[s];
      if (first < 0) continue;
      const n = g.primStart[p + 1] - s;
      this.faceFirst[p] = first;
      for (let k = 0; k < n; k++) {
        const h = first + k;
        O[h] = vp[s + k]; F[h] = p; V[h] = s + k;
        N[h] = first + (k + 1) % n; PV[h] = first + (k - 1 + n) % n;
      }
    }
    const ps = (this.pointHalfStart = new Int32Array(np + 1));
    for (let h = 0; h < nh; h++) ps[O[h] + 1]++;
    for (let p = 0; p < np; p++) ps[p + 1] += ps[p];
    const ph = (this.pointHalves = new Int32Array(nh)), pfill = ps.slice(0, np);
    for (let h = 0; h < nh; h++) ph[pfill[O[h]]++] = h;
    const E = (this.heEdge = new Int32Array(nh).fill(-1));
    const A = new Int32Array(nh), B = new Int32Array(nh), firstH = new Int32Array(nh), cnt = new Int32Array(nh);
    let ne = 0;
    for (let h = 0; h < nh; h++) {
      if (E[h] >= 0) continue;
      const a = O[h], b = O[N[h]], e = ne++;
      A[e] = Math.min(a, b); B[e] = Math.max(a, b); firstH[e] = h;
      for (let k = ps[a]; k < ps[a + 1]; k++) { const x = ph[k]; if (O[N[x]] === b) { E[x] = e; cnt[e]++; } }
      for (let k = ps[b]; k < ps[b + 1]; k++) { const x = ph[k]; if (O[N[x]] === a) { E[x] = e; cnt[e]++; } }
    }
    this.numEdges = ne;
    this.edgeA = A.slice(0, ne); this.edgeB = B.slice(0, ne); this.edgeHalf = firstH.slice(0, ne);
    const es = (this.edgeHalfStart = new Int32Array(ne + 1));
    for (let e = 0; e < ne; e++) es[e + 1] = es[e] + cnt[e];
    const eh = (this.edgeHalves = new Int32Array(nh)), fill = es.slice(0, ne);
    for (let h = 0; h < nh; h++) eh[fill[E[h]]++] = h;
    for (let e = 0; e < ne; e++) {
      const s = es[e], n = es[e + 1] - s;
      if (n > 2) this.nonManifoldEdges.add(e);
      let paired = false;
      for (let i = 0; i < n && !paired; i++)
        for (let j = i + 1; j < n; j++) {
          const hi = eh[s + i], hj = eh[s + j];
          if (O[hi] !== O[hj]) { T[hi] = hj; T[hj] = hi; paired = true; break; }
        }
      if (n >= 2 && !paired) { this.nonManifoldEdges.add(e); if (n === 2) this.flippedEdges.add(e); }
    }
    const pf = (this.pointFirst = new Int32Array(np).fill(-1));
    for (let h = 0; h < nh; h++) {
      const p = O[h];
      if (pf[p] < 0 || (T[pf[p]] >= 0 && T[h] < 0)) pf[p] = h;
    }
  }
}
// META adapter: validates the *actual* quantized mesh, not an analytic proxy.
function topoGate(m){
  const n=m.qp.length/3, i=m.i, f=i.length/3;
  if(!Number.isInteger(n)||!Number.isInteger(f)||n<4||f<4||i.some(x=>x<0||x>=n))throw Error('invalid topology input');
  const g={vertexPoint:Int32Array.from(i),primStart:Int32Array.from({length:f+1},(_,k)=>3*k),primClosed:new Uint8Array(f).fill(1),numPoints:n,numPrims:f,numVertices:i.length,P:m.qp};
  const h=new TopoHalfEdge(g);let boundary=0,bowtie=0;
  for(let e=0;e<h.numEdges;e++)if(h.edgeHalfStart[e+1]-h.edgeHalfStart[e]!==2)boundary++;
  if(h.numHalfEdges!==i.length||boundary||h.nonManifoldEdges.size)throw Error('TopoTopo: open, flipped or nonmanifold edges');
  for(let p=0;p<n;p++){
    let start=h.pointFirst[p], count=h.pointHalfStart[p+1]-h.pointHalfStart[p];if(start<0)throw Error('unused vertex');
    let k=start,steps=0;do{k=h.heTwin[h.hePrev[k]];steps++;if(k<0||steps>count)break}while(k!==start);
    if(k!==start||steps!==count)bowtie++;
  }
  if(bowtie)throw Error('TopoTopo: disconnected vertex fan');
  return {engine:'TopoTopo halfedge',edges:h.numEdges,boundary,flipped:h.flippedEdges.size,nonManifold:h.nonManifoldEdges.size,bowtie};
}

self.onmessage=e=>{let {id,family,seed,history}=e.data;try{let m=createRecursiveVariant(family,seed,history,72);self.postMessage({id,model:m},[m.qp.buffer,m.qn.buffer,m.i.buffer,m.fingerprint.buffer])}catch(error){self.postMessage({id,error:error.message})}};