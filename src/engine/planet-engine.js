/**
 * Planet Engine
 * Shared runtime orchestrator for manifest + skin driven planets.
 */
import {
    NormalBlending,
    AdditiveBlending,
    Color,
    BufferGeometry,
    Float32BufferAttribute,
    BufferAttribute,
    DynamicDrawUsage,
    PointsMaterial,
    Points
} from 'three';
import SimplexNoise from '../lib/SimplexNoise.js';
import SceneFactory from '../js/SceneFactory.js';
import SatelliteFactory from '../js/SatelliteFactory.js';
import PlanetTemplate from '../js/PlanetTemplate.js';
import PlanetManifest from './planet-manifest.js';

const BASE_SKIN_KEYS = new Set(['mercury', 'venus', 'earth', 'mars']);
const SKIN_MODULE_LOADERS = {
    base: () => import('./skins/base-skins.js'),
    jupiter: () => import('./skins/jupiter-skin.js'),
    saturn: () => import('./skins/saturn-skin.js'),
    uranus: () => import('./skins/uranus-skin.js'),
    neptune: () => import('./skins/neptune-skin.js'),
    sun: () => import('./skins/sun-skin.js')
};
const skinModuleCache = new Map();

const PlanetEngine = (() => {
    function safeScaleParticles(baseCount, minCount = 1000) {
        return SceneFactory.scaleParticles(baseCount, minCount);
    }

    function createOrbitLine({ radius, color, opacity = 0.15, dashSize = 0.3, gapSize = 0.3, points = 128 }) {
        return SatelliteFactory.createOrbitLine(radius, color, opacity, dashSize, gapSize, points);
    }

    function createWireframe(parent, { radius, wSeg, hSeg, color, opacity }) {
        const mesh = SceneFactory.createWireframe(radius, wSeg, hSeg, color, opacity);
        parent.add(mesh);
        return mesh;
    }

    function createPointSphereLayer(parent, options = {}) {
        const {
            radius = 5,
            spread = 0,
            particleCount = 10000,
            minCount = 1000,
            size = 0.05,
            opacity = 1,
            seed = 'planet-layer',
            blending = NormalBlending,
            depthWrite = true,
            colorTransform,
            pointTransform,
            filter
        } = options;

        const count = safeScaleParticles(particleCount, minCount);
        const noise = new SimplexNoise(seed);
        const positions = [];
        const colors = [];
        const fallbackColor = new Color('#ffffff');

        for (let i = 0; i < count; i++) {
            const localRadius = radius + (spread > 0 ? Math.random() * spread : 0);
            const theta = Math.random() * Math.PI * 2;
            const phi = Math.acos(2 * Math.random() - 1);
            const baseX = localRadius * Math.sin(phi) * Math.cos(theta);
            const baseY = localRadius * Math.sin(phi) * Math.sin(theta);
            const baseZ = localRadius * Math.cos(phi);

            let state = {
                x: baseX,
                y: baseY,
                z: baseZ,
                radius: localRadius,
                index: i,
                noise,
                meta: null
            };

            if (typeof pointTransform === 'function') {
                const transformed = pointTransform(state);
                if (transformed && typeof transformed === 'object') {
                    state = {
                        ...state,
                        ...transformed,
                        meta: Object.prototype.hasOwnProperty.call(transformed, 'meta')
                            ? transformed.meta
                            : state.meta
                    };
                }
            }

            if (typeof filter === 'function' && !filter(state)) {
                continue;
            }

            positions.push(state.x, state.y, state.z);

            let color = fallbackColor;
            if (typeof colorTransform === 'function') {
                const resolved = colorTransform(state);
                if (resolved instanceof Color) {
                    color = resolved;
                } else if (typeof resolved === 'string' || typeof resolved === 'number') {
                    color = new Color(resolved);
                }
            }
            colors.push(color.r, color.g, color.b);
        }

        const geometry = new BufferGeometry();
        geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
        geometry.setAttribute('color', new Float32BufferAttribute(colors, 3));

        const material = new PointsMaterial({
            size,
            vertexColors: true,
            transparent: true,
            opacity,
            sizeAttenuation: true,
            blending,
            depthWrite
        });

        const points = new Points(geometry, material);
        parent.add(points);
        return { points, geometry, material, noise };
    }

    function createSodiumTail(parent, options = {}) {
        const count = options.particleCount || 1200;
        const color = new Color(options.color || '#fff5cc');
        const data = new Array(count);
        const positions = new Float32Array(count * 3);
        const colors = new Float32Array(count * 3);
        const sizes = new Float32Array(count);

        function respawnParticle(particle, warmStart = false) {
            const angle = Math.random() * Math.PI * 2;
            const radius = 2.0 + Math.random() * 2.8;
            particle.y = Math.cos(angle) * radius;
            particle.z = Math.sin(angle) * radius;
            particle.x = -1.0 - Math.random() * 1.5;
            particle.vx = -0.10 - Math.random() * 0.08;
            particle.vy = (Math.random() - 0.5) * 0.01;
            particle.vz = (Math.random() - 0.5) * 0.01;
            particle.age = 0;
            particle.life = 60 + Math.random() * 80;

            if (warmStart) {
                const preTravel = Math.random() * 120;
                particle.x += particle.vx * preTravel;
                particle.y += particle.vy * preTravel;
                particle.z += particle.vz * preTravel;
                particle.age = Math.floor(Math.random() * particle.life);
            }
        }

        for (let i = 0; i < count; i++) {
            colors[i * 3] = color.r;
            colors[i * 3 + 1] = color.g;
            colors[i * 3 + 2] = color.b;

            data[i] = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, age: 0, life: 100 };
            respawnParticle(data[i], true);
            positions[i * 3] = data[i].x;
            positions[i * 3 + 1] = data[i].y;
            positions[i * 3 + 2] = data[i].z;
            sizes[i] = 0;
        }

        const geometry = new BufferGeometry();
        const positionAttr = new BufferAttribute(positions, 3);
        positionAttr.setUsage(DynamicDrawUsage);
        geometry.setAttribute('position', positionAttr);
        geometry.setAttribute('color', new BufferAttribute(colors, 3));
        const sizeAttr = new BufferAttribute(sizes, 1);
        sizeAttr.setUsage(DynamicDrawUsage);
        geometry.setAttribute('size', sizeAttr);

        const material = new PointsMaterial({
            vertexColors: true,
            transparent: true,
            opacity: 0.4,
            size: 0.1,
            blending: AdditiveBlending,
            depthWrite: false,
            sizeAttenuation: true
        });

        const mesh = new Points(geometry, material);
        parent.add(mesh);

        function update() {
            for (let i = 0; i < count; i++) {
                const particle = data[i];
                particle.x += particle.vx;
                particle.y += particle.vy;
                particle.z += particle.vz;
                particle.age++;

                if (particle.age >= particle.life || particle.x < -25.0) {
                    respawnParticle(particle, false);
                    sizes[i] = 0;
                } else {
                    const progress = particle.age / particle.life;
                    let sizeMod = 0;
                    if (progress < 0.15) {
                        sizeMod = progress / 0.15;
                    } else {
                        sizeMod = 1.0 - ((progress - 0.15) / 0.85);
                    }
                    if (particle.x > -3.0) {
                        sizeMod *= 0.8;
                    }
                    sizes[i] = 0.15 * sizeMod;
                }

                positions[i * 3] = particle.x;
                positions[i * 3 + 1] = particle.y;
                positions[i * 3 + 2] = particle.z;
            }

            geometry.attributes.position.needsUpdate = true;
            geometry.attributes.size.needsUpdate = true;
        }

        return { mesh, update };
    }

    function buildHelpers() {
        return {
            createPointSphereLayer,
            createWireframe,
            createOrbitLine,
            createSodiumTail
        };
    }

    function resolveTiltGroup(rootGroup, tilt = {}) {
        const tiltZ = tilt.z || 0;
        const tiltX = tilt.x || 0;
        return SceneFactory.createTiltGroup(rootGroup, tiltZ, tiltX);
    }

    async function loadSkinBuilder(slug, manifest) {
        const skinKey = manifest.skin || slug;
        const moduleKey = BASE_SKIN_KEYS.has(skinKey) ? 'base' : skinKey;
        const loader = SKIN_MODULE_LOADERS[moduleKey];
        if (typeof loader !== 'function') {
            return null;
        }

        if (!skinModuleCache.has(moduleKey)) {
            const mod = await loader();
            skinModuleCache.set(moduleKey, mod.default || null);
        }

        const loadedSkin = skinModuleCache.get(moduleKey);
        if (typeof loadedSkin === 'function') {
            return loadedSkin;
        }
        if (loadedSkin && typeof loadedSkin[skinKey] === 'function') {
            return loadedSkin[skinKey];
        }
        return null;
    }

    async function mountPlanet(slug) {
        if (!slug) {
            console.error('[PlanetEngine] Missing planet slug.');
            return null;
        }

        const manifest = PlanetManifest[slug];
        const skinBuilder = manifest ? await loadSkinBuilder(slug, manifest) : null;

        if (!manifest) {
            console.error(`[PlanetEngine] Missing manifest entry: ${slug}`);
            return null;
        }
        if (typeof skinBuilder !== 'function') {
            console.error(`[PlanetEngine] Missing skin builder for: ${slug}`);
            return null;
        }

        return PlanetTemplate.run({
            ...manifest.template,
            setup({ group, degToRad }) {
                const tiltGroup = resolveTiltGroup(group, manifest.tilt);
                const helpers = buildHelpers();
                const runtime = skinBuilder({
                    manifest,
                    group,
                    tiltGroup,
                    degToRad,
                    helpers
                }) || {};

                return {
                    spinGroup: runtime.spinGroup || tiltGroup,
                    onFrame: runtime.onFrame || (() => {}),
                    onDispose: runtime.onDispose || (() => {})
                };
            }
        });
    }

    async function prefetchSkin(slug) {
        if (!slug) {
            return false;
        }

        const manifest = PlanetManifest[slug];
        if (!manifest) {
            return false;
        }

        const skinBuilder = await loadSkinBuilder(slug, manifest);
        return typeof skinBuilder === 'function';
    }

    return {
        mountPlanet,
        mount: mountPlanet,
        prefetchSkin
    };
})();

export default PlanetEngine;
