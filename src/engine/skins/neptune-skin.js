/**
 * Planet Skins Extra
 * Additional engine-driven skins migrated from legacy per-planet scripts.
 */
import {
    AdditiveBlending,
    Group,
    Color,
    BufferGeometry,
    Float32BufferAttribute,
    BufferAttribute,
    DynamicDrawUsage,
    PointsMaterial,
    Points,
    Mesh,
    MeshBasicMaterial,
    IcosahedronGeometry,
    WireframeGeometry,
    LineSegments,
    LineBasicMaterial,
    SphereGeometry,
    EllipseCurve,
    Line,
    LineDashedMaterial,
    Vector3,
    CubicBezierCurve3,
    MathUtils
} from 'three';
import SimplexNoise from '../../lib/SimplexNoise.js';
import SceneFactory from '../../js/SceneFactory.js';
import SatelliteFactory from '../../js/SatelliteFactory.js';

const THREE = {
    AdditiveBlending,
    Group,
    Color,
    BufferGeometry,
    Float32BufferAttribute,
    BufferAttribute,
    DynamicDrawUsage,
    PointsMaterial,
    Points,
    Mesh,
    MeshBasicMaterial,
    IcosahedronGeometry,
    WireframeGeometry,
    LineSegments,
    LineBasicMaterial,
    SphereGeometry,
    EllipseCurve,
    Line,
    LineDashedMaterial,
    Vector3,
    CubicBezierCurve3,
    MathUtils
};
const NeptuneSkin = {
        neptune({ group, tiltGroup, helpers }) {
            const planetSpinGroup = new THREE.Group();
            tiltGroup.add(planetSpinGroup);
            const moonSystemGroup = new THREE.Group();
            group.add(moonSystemGroup);

            function createNeptuneBody() {
                const particleCount = SceneFactory.scaleParticles(85000, 25000);
                const positions = [];
                const colors = [];
                const noiseGen = new SimplexNoise('neptune-wind-shear');
                const colDeep = new THREE.Color('#1a237e');
                const colMid = new THREE.Color('#2962ff');
                const colBright = new THREE.Color('#448aff');
                const colStorm = new THREE.Color('#0d1238');

                for (let i = 0; i < particleCount; i++) {
                    const r = 5.0 + Math.random() * 0.3;
                    const theta = Math.random() * Math.PI * 2;
                    const phi = Math.acos(2 * Math.random() - 1);
                    const x = r * Math.sin(phi) * Math.cos(theta);
                    const y = r * Math.sin(phi) * Math.sin(theta);
                    const z = r * Math.cos(phi);
                    const nBand = noiseGen.noise3D(x * 0.5, y * 3.0, z * 0.5);
                    const isStorm = y < -1.5 && y > -2.5 && x > 0 && Math.abs(z) < 2.0 && Math.random() > 0.6;
                    positions.push(x, y, z);

                    const c = new THREE.Color();
                    if (isStorm) {
                        c.copy(colStorm);
                    } else {
                        const val = (nBand + 1) / 2;
                        if (val < 0.4) c.copy(colDeep).lerp(colMid, val / 0.4);
                        else c.copy(colMid).lerp(colBright, (val - 0.4) / 0.6);
                    }
                    const depthFactor = (r - 5.0) / 0.3;
                    c.multiplyScalar(0.5 + depthFactor * 0.5);
                    colors.push(c.r, c.g, c.b);
                }

                const geo = new THREE.BufferGeometry();
                geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
                geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
                planetSpinGroup.add(new THREE.Points(geo, new THREE.PointsMaterial({
                    size: 0.055,
                    vertexColors: true,
                    transparent: true,
                    opacity: 0.85,
                    sizeAttenuation: true
                })));

                helpers.createWireframe(tiltGroup, {
                    radius: 5.32,
                    wSeg: 32,
                    hSeg: 16,
                    color: '#448aff',
                    opacity: 0.06
                });
            }

            const ringLayers = [];
            function createNeptuneRings() {
                const ringGroup = new THREE.Group();
                tiltGroup.add(ringGroup);
                const ringsConfig = [
                    { radius: 7.1, width: 0.6, particles: 2500, color: 0x5566aa, isMain: false },
                    { radius: 7.8, width: 0.1, particles: 1200, color: 0x6677cc, isMain: false },
                    { radius: 8.2, width: 0.3, particles: 1000, color: 0x445599, isMain: false },
                    { radius: 8.6, width: 0.1, particles: 1000, color: 0x6677cc, isMain: false },
                    { radius: 9.4, width: 0.4, particles: 12000, color: 0x88aaff, isMain: true }
                ];

                const ringNoise = new SimplexNoise('ring-arcs-separated');
                for (const config of ringsConfig) {
                    const pos = [];
                    const col = [];
                    for (let i = 0; i < config.particles; i++) {
                        const theta = Math.random() * Math.PI * 2;
                        const r = config.radius + (Math.random() - 0.5) * config.width;

                        if (config.isMain) {
                            const arcRaw = ringNoise.noise2D(Math.cos(theta) * 2.0, Math.sin(theta) * 2.0);
                            let presence = (arcRaw + 0.4) / 1.4;
                            presence = Math.max(0, presence);
                            const smoothPresence = Math.pow(presence, 3);
                            const survivalChance = 0.02 + 0.98 * smoothPresence;
                            if (Math.random() > survivalChance) continue;
                        }

                        pos.push(r * Math.cos(theta), 0, r * Math.sin(theta));
                        const c = new THREE.Color(config.color).multiplyScalar(0.7 + Math.random() * 0.5);
                        col.push(c.r, c.g, c.b);
                    }

                    const geo = new THREE.BufferGeometry();
                    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
                    geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));

                    const mesh = new THREE.Points(geo, new THREE.PointsMaterial({
                        size: 0.055,
                        vertexColors: true,
                        transparent: true,
                        opacity: config.isMain ? 0.9 : 0.4,
                        sizeAttenuation: true,
                        blending: THREE.AdditiveBlending
                    }));
                    ringGroup.add(mesh);
                    const speed = 0.008 * Math.pow(7.1 / config.radius, 1.5);
                    ringLayers.push({ mesh, speed });
                }
            }

            let tritonData = null;
            function createTriton() {
                const orbitRadius = 12.5;
                const orbitGroup = new THREE.Group();
                orbitGroup.rotation.z = 20 * (Math.PI / 180);
                orbitGroup.rotation.x = 157 * (Math.PI / 180);
                moonSystemGroup.add(orbitGroup);

                orbitGroup.add(helpers.createOrbitLine({
                    radius: orbitRadius,
                    color: 0x88aaff,
                    opacity: 0.25,
                    dashSize: 0.5,
                    gapSize: 0.5,
                    points: 128
                }));

                const body = new THREE.Group();
                orbitGroup.add(body);

                const noise = new SimplexNoise('triton-cryovolcanism');
                const pos = [];
                const col = [];
                const colBase = new THREE.Color('#d0e0ff');
                const colDark = new THREE.Color('#90a0bb');
                for (let i = 0; i < 800; i++) {
                    const r = 0.35;
                    const theta = Math.random() * Math.PI * 2;
                    const phi = Math.acos(2 * Math.random() - 1);
                    const x = r * Math.sin(phi) * Math.cos(theta);
                    const y = r * Math.sin(phi) * Math.sin(theta);
                    const z = r * Math.cos(phi);
                    pos.push(x, y, z);

                    const n = noise.noise3D(x * 6.0, y * 6.0, z * 6.0);
                    const c = colBase.clone().multiplyScalar(0.8 + Math.random() * 0.2);
                    const noiseFactor = THREE.MathUtils.clamp((n + 1) * 0.75, 0.6, 1.2);
                    c.multiplyScalar(noiseFactor);
                    if (n < -0.3) c.lerp(colDark, 0.4);
                    col.push(c.r, c.g, c.b);
                }

                const geo = new THREE.BufferGeometry();
                geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
                geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
                body.add(new THREE.Points(geo, new THREE.PointsMaterial({
                    size: 0.045,
                    vertexColors: true,
                    transparent: true,
                    opacity: 1.0,
                    blending: THREE.AdditiveBlending
                })));

                helpers.createWireframe(body, {
                    radius: 0.36,
                    wSeg: 12,
                    hSeg: 12,
                    color: 0x88aaff,
                    opacity: 0.1
                });

                tritonData = { mesh: body, angle: 0, speed: -0.004, radius: orbitRadius };
            }

            const minorMoonsData = [];
            function createMinorMoons() {
                const moons = [
                    { radius: 5.5, speed: 0.015, size: 0.05, color: 0x6677aa },
                    { radius: 5.75, speed: 0.0125, size: 0.06, color: 0x556699 },
                    { radius: 6.0, speed: 0.01, size: 0.08, color: 0x6677aa },
                    { radius: 24.0, speed: 0.001, size: 0.07, color: 0x8899cc, eccentric: true }
                ];

                for (const cfg of moons) {
                    const orbitGroup = new THREE.Group();
                    orbitGroup.rotation.x = cfg.eccentric ? 0.3 : Math.random() * 0.05;
                    orbitGroup.rotation.z = cfg.eccentric ? 0.2 : Math.random() * 0.05;
                    tiltGroup.add(orbitGroup);

                    const xRad = cfg.radius;
                    const yRad = cfg.eccentric ? cfg.radius * 0.7 : cfg.radius;
                    const orbitGeo = new THREE.BufferGeometry().setFromPoints(
                        new THREE.EllipseCurve(0, 0, xRad, yRad, 0, 2 * Math.PI).getPoints(cfg.eccentric ? 128 : 64)
                    );
                    const orbitLine = new THREE.Line(orbitGeo, new THREE.LineDashedMaterial({
                        color: 0x445588,
                        transparent: true,
                        opacity: 0.1,
                        dashSize: 0.2,
                        gapSize: 0.2
                    }));
                    orbitLine.computeLineDistances();
                    orbitLine.rotation.x = Math.PI / 2;
                    orbitGroup.add(orbitLine);

                    const mesh = new THREE.Mesh(
                        new THREE.IcosahedronGeometry(cfg.size, 0),
                        new THREE.MeshBasicMaterial({ color: cfg.color, wireframe: true, transparent: true, opacity: 0.6 })
                    );
                    orbitGroup.add(mesh);
                    minorMoonsData.push({ mesh, angle: Math.random() * Math.PI * 2, speed: cfg.speed, xRad, yRad });
                }
            }

            createNeptuneBody();
            createNeptuneRings();
            createTriton();
            createMinorMoons();

            return {
                spinGroup: planetSpinGroup,
                onFrame() {
                    planetSpinGroup.rotation.y += 0.003;
                    for (const layer of ringLayers) {
                        layer.mesh.rotation.y += layer.speed;
                    }

                    if (tritonData) {
                        tritonData.angle += tritonData.speed;
                        tritonData.mesh.position.x = tritonData.radius * Math.cos(tritonData.angle);
                        tritonData.mesh.position.z = tritonData.radius * Math.sin(tritonData.angle);
                        tritonData.mesh.rotation.y += 0.01;
                    }

                    for (const moon of minorMoonsData) {
                        moon.angle += moon.speed;
                        moon.mesh.position.x = moon.xRad * Math.cos(moon.angle);
                        moon.mesh.position.z = moon.yRad * Math.sin(moon.angle);
                        moon.mesh.rotation.x += 0.02;
                        moon.mesh.rotation.y += 0.02;
                    }
                }
            };
        },
};

export default NeptuneSkin.neptune;


