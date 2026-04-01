/**
 * Planet Manifest
 * Declarative scene settings for engine-driven planets.
 */
export const PlanetManifest = {
    mercury: {
        slug: 'mercury',
        skin: 'mercury',
        template: {
            background: { tintColor: 'rgba(180, 170, 160, 0.015)', noiseOffset: 200 },
            initialZoom: 28,
            targetRotX: 0.2,
            targetRotY: -0.6
        },
        tilt: { z: 0.03 },
        surface: {
            radius: 5.0,
            particleCount: 45000,
            minCount: 18000,
            pointSize: 0.05,
            opacity: 0.95,
            seed: 'mercury-surface'
        },
        wireframe: { radius: 5.02, wSeg: 24, hSeg: 12, color: '#a0a0a0', opacity: 0.08 },
        tail: { particleCount: 1200, color: '#fff5cc' },
        rotation: { surfaceY: 0.0003 }
    },
    venus: {
        slug: 'venus',
        skin: 'venus',
        template: {
            background: { tintColor: 'rgba(255, 170, 0, 0.03)', noiseOffset: 200 },
            initialZoom: 25,
            targetRotX: -0.2,
            targetRotY: 0.0
        },
        tilt: { z: 177 },
        surface: {
            radius: 5.0,
            particleCount: 40000,
            minCount: 17000,
            pointSize: 0.055,
            opacity: 0.95,
            seed: 'venus-magma-chaos-rock'
        },
        clouds: {
            radius: 5.2,
            spread: 0.4,
            particleCount: 45000,
            minCount: 18000,
            pointSize: 0.06,
            opacity: 0.2,
            seed: 'venus-atmosphere-sulphur',
            flowSeed: 'venus-atmosphere-flow',
            baseColor: '#ffae20'
        },
        wireframe: { radius: 5.1, wSeg: 24, hSeg: 12, color: '#ffc140', opacity: 0.05 },
        rotation: { surfaceY: -0.0002, cloudsY: -0.0015 }
    },
    earth: {
        slug: 'earth',
        skin: 'earth',
        template: {
            initialZoom: 25,
            targetRotX: 0.2,
            targetRotY: 0.0
        },
        tilt: { z: 23.44 },
        surface: {
            radius: 5.0,
            particleCount: 60000,
            minCount: 20000,
            pointSize: 0.045,
            opacity: 0.9,
            seed: 'seed-terra-firma-v2'
        },
        clouds: {
            radius: 5.2,
            spread: 0.1,
            particleCount: 20000,
            minCount: 8000,
            pointSize: 0.06,
            opacity: 0.35,
            seed: 'cloud-layer-v3',
            color: '#ffffff'
        },
        wireframe: { radius: 5.0, wSeg: 24, hSeg: 24, color: '#3b4e6b', opacity: 0.08 },
        moon: {
            orbitRadius: 8.5,
            orbitTiltZ: 5.14,
            radius: 0.8,
            particleCount: 1200,
            minCount: 600,
            pointSize: 0.045,
            seed: 'luna-v2-refined',
            wireframe: { radius: 0.8, wSeg: 16, hSeg: 16, color: '#5d6d7e', opacity: 0.15 }
        },
        leoSatellites: [
            { radius: 6.0, speed: 0.005, inclination: 0, color: 0xffffff },
            { radius: 6.5, speed: -0.003, inclination: Math.PI / 2, color: 0xe06236 },
            { radius: 5.8, speed: 0.006, inclination: Math.PI / 4, color: 0x7da5c6 },
            { radius: 7.0, speed: 0.002, inclination: -Math.PI / 6, color: 0xffffff }
        ],
        rotation: { surfaceY: 0.0015, cloudsY: 0.0005, moonOrbit: 0.0002 }
    },
    mars: {
        slug: 'mars',
        skin: 'mars',
        template: {
            background: { tintColor: 'rgba(221, 79, 49, 0.04)', noiseOffset: 300 },
            initialZoom: 30,
            targetRotX: 0.2,
            targetRotY: 0.0
        },
        tilt: { z: 25.19 },
        surface: {
            radius: 5.0,
            particleCount: 50000,
            minCount: 20000,
            pointSize: 0.055,
            opacity: 0.95,
            seed: 'mars-craters-dust'
        },
        atmosphere: {
            radius: 5.1,
            spread: 0.3,
            particleCount: 15000,
            minCount: 6500,
            pointSize: 0.06,
            opacity: 0.08,
            color: '#ffc840'
        },
        wireframe: { radius: 5.02, wSeg: 24, hSeg: 12, color: '#dd4f31', opacity: 0.08 },
        moons: [
            {
                name: 'Phobos',
                radius: 7.5,
                speed: 0.008,
                baseSize: 0.25,
                scale: { x: 1.3, y: 1.0, z: 0.8 },
                color: 0xcccccc,
                particleCount: 600
            },
            {
                name: 'Deimos',
                radius: 12.0,
                speed: 0.003,
                baseSize: 0.18,
                scale: { x: 0.9, y: 0.7, z: 0.7 },
                color: 0xaaaaaa,
                particleCount: 400
            }
        ],
        rotation: { surfaceY: 0.0025, atmosphereY: 0.003 }
    },
    jupiter: {
        slug: 'jupiter',
        skin: 'jupiter',
        template: {
            background: { noiseOffset: 800 },
            initialZoom: 38,
            targetRotX: 0.2,
            targetRotY: 0.0
        },
        tilt: { z: 3.13 }
    },
    saturn: {
        slug: 'saturn',
        skin: 'saturn',
        template: {
            background: { noiseOffset: 500 },
            initialZoom: 42,
            targetRotX: 0.0,
            targetRotY: 0.0
        },
        tilt: { z: 27, x: 15 }
    },
    uranus: {
        slug: 'uranus',
        skin: 'uranus',
        template: {
            background: { noiseOffset: 800 },
            initialZoom: 38,
            targetRotX: 0.0,
            targetRotY: 0.2
        },
        tilt: { z: -97.77 }
    },
    neptune: {
        slug: 'neptune',
        skin: 'neptune',
        template: {
            background: { tintColor: 'rgba(10, 20, 40, 0.4)', noiseOffset: 500 },
            initialZoom: 30,
            targetRotX: 0.3,
            targetRotY: 0.0
        },
        tilt: { z: 28.32 }
    },
    sun: {
        slug: 'sun',
        skin: 'sun',
        template: {
            background: { tintColor: 'rgba(200, 35, 55, 0.03)' },
            initialZoom: 30,
            targetRotX: 0.0,
            targetRotY: 0.0
        },
        tilt: { z: 0 }
    }
};

export default PlanetManifest;
