/**
 * SimplexNoise compatibility wrapper.
 * Provides the same class-based API as the old simplex-noise v2/v3
 * using the modern simplex-noise v4 functional API.
 */
import { createNoise2D, createNoise3D, createNoise4D } from 'simplex-noise';
import alea from 'alea';

export default class SimplexNoise {
    constructor(seed) {
        const rng = seed != null ? alea(seed) : Math.random;
        this.noise2D = createNoise2D(rng);
        this.noise3D = createNoise3D(rng);
        this.noise4D = createNoise4D(rng);
    }
}
