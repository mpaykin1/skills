// Extracted ImprovedNoise + fbm from leoawen/volumetric-clouds@9d6dacc37be7c7b208fdd804fca8477bc98de78c, MIT. See vendor/VolumetricClouds-LICENSE.txt.
// Original local adapter: deterministic small GPU-ready scalar texture, no second renderer.
import * as THREE from 'three';
class ImprovedNoise {
        constructor(seededRandom = Math.random) {
            const p = new Uint8Array(256);
            for (let i = 0; i < 256; i++) { p[i] = i; }
            for (let i = 255; i > 0; i--) {
                const j = Math.floor(seededRandom() * (i + 1));
                [p[i], p[j]] = [p[j], p[i]];
            }
            this.p = new Uint8Array(512);
            for (let i = 0; i < 256; i++) { this.p[i] = this.p[i + 256] = p[i]; }
        }
        noise(x, y, z) {
            const p = this.p;
            const xi = Math.floor(x) & 255; const yi = Math.floor(y) & 255; const zi = Math.floor(z) & 255;
            const xf = x - Math.floor(x); const yf = y - Math.floor(y); const zf = z - Math.floor(z);
            const u = this.fade(xf); const v = this.fade(yf); const w = this.fade(zf);
            const aaa = p[p[p[xi] + yi] + zi]; const aab = p[p[p[xi] + yi] + zi + 1];
            const aba = p[p[p[xi] + yi + 1] + zi]; const abb = p[p[p[xi] + yi + 1] + zi + 1];
            const baa = p[p[p[xi + 1] + yi] + zi]; const bab = p[p[p[xi + 1] + yi] + zi + 1];
            const bba = p[p[p[xi + 1] + yi + 1] + zi]; const bbb = p[p[p[xi + 1] + yi + 1] + zi + 1];
            return this.lerp(w, this.lerp(v, this.lerp(u, this.grad(p[aaa], xf, yf, zf), this.grad(p[baa], xf - 1, yf, zf)),
                                            this.lerp(u, this.grad(p[aba], xf, yf - 1, zf), this.grad(p[bba], xf - 1, yf - 1, zf))),
                            this.lerp(v, this.lerp(u, this.grad(p[aab], xf, yf, zf - 1), this.grad(p[bab], xf - 1, yf, zf - 1)),
                                            this.lerp(u, this.grad(p[abb], xf, yf - 1, zf - 1), this.grad(p[bbb], xf - 1, yf - 1, zf - 1))));
        }
        fade(t) { return t * t * t * (t * (t * 6 - 15) + 10); }
        lerp(t, a, b) { return a + t * (b - a); }
        grad(hash, x, y, z) {
            const h = hash & 15;
            const u = h < 8 ? x : y;
            const v = h < 4 ? y : h === 12 || h === 14 ? x : z;
            return ((h & 1) === 0 ? u : -u) + ((h & 2) === 0 ? v : -v);
        }
    }
    
    // Fractional Brownian Motion (fbm) creates more detailed and natural-looking noise
    // by layering multiple "octaves" of Perlin noise at different frequencies and amplitudes.
    function fbm(perlin, x, y, z, octaves, persistence, lacunarity) {
        let total = 0.0, frequency = 1.0, amplitude = 1.0, maxValue = 0.0;
        for (let i = 0; i < octaves; i++) {
            total += perlin.noise(x * frequency, y * frequency, z * frequency) * amplitude;
            maxValue += amplitude;
            amplitude *= persistence;
            frequency *= lacunarity;
        }
        return total / maxValue;
    }


export function createCloudNoise(seed=214,n=48){
 if(!Number.isInteger(n)||n<16||n>64)throw new Error('Cloud texture budget');
 let state=seed>>>0;
 const rand=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296;};
 const p=new ImprovedNoise(rand), data=new Uint8Array(n*n*n);
 for(let z=0;z<n;z++)for(let y=0;y<n;y++)for(let x=0;x<n;x++){
   const q=fbm(p,7*x/n,7*y/n,7*z/n,4,.52,2);
   data[(z*n+y)*n+x]=Math.round(255*Math.max(0,Math.min(1,.5+q*.65)));
 }
 const texture=new THREE.Data3DTexture(data,n,n,n);
 texture.format=THREE.RedFormat;texture.type=THREE.UnsignedByteType;
 texture.minFilter=texture.magFilter=THREE.LinearFilter;
 texture.unpackAlignment=1;texture.needsUpdate=true;
 return texture;
}
