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
const SunSkin = {
        sun({ tiltGroup, helpers }) {
            const sunGroup = new THREE.Group();
            tiltGroup.add(sunGroup);

            const sunNoiseGen = new SimplexNoise('sol-core-v1');
            const timeStep = 0.005;
            let sunGeometry;
            let sunParticles;
            let coreParticles;
            const activeLoops = [];
            let coronaMesh;

            function createDynamicSun() {
                const particleCount = SceneFactory.scaleParticles(30000, 12000);
                const positions = [];
                const colors = [];

                for (let i = 0; i < particleCount; i++) {
                    const r = 6.0;
                    const theta = Math.random() * Math.PI * 2;
                    const phi = Math.acos(2 * Math.random() - 1);
                    positions.push(
                        r * Math.sin(phi) * Math.cos(theta),
                        r * Math.sin(phi) * Math.sin(theta),
                        r * Math.cos(phi)
                    );
                    colors.push(1, 1, 1);
                }

                sunGeometry = new THREE.BufferGeometry();
                const positionAttr = new THREE.Float32BufferAttribute(positions, 3);
                positionAttr.setUsage(THREE.DynamicDrawUsage);
                sunGeometry.setAttribute('position', positionAttr);
                const colorAttr = new THREE.Float32BufferAttribute(colors, 3);
                colorAttr.setUsage(THREE.DynamicDrawUsage);
                sunGeometry.setAttribute('color', colorAttr);
                sunGeometry.userData = { originalPositions: positions.slice() };

                sunParticles = new THREE.Points(sunGeometry, new THREE.PointsMaterial({
                    size: 0.09,
                    vertexColors: true,
                    transparent: true,
                    opacity: 0.95,
                    blending: THREE.AdditiveBlending
                }));
                sunGroup.add(sunParticles);
            }

            function createSunCore() {
                const particleCount = SceneFactory.scaleParticles(5000, 2500);
                const positions = [];
                const colors = [];
                const colorCoreHot = new THREE.Color('#ffffff');
                const colorCoreInner = new THREE.Color('#ffb84d');

                for (let i = 0; i < particleCount; i++) {
                    const r = 4.0 + Math.random() * 1.5;
                    const theta = Math.random() * Math.PI * 2;
                    const phi = Math.acos(2 * Math.random() - 1);
                    positions.push(
                        r * Math.sin(phi) * Math.cos(theta),
                        r * Math.sin(phi) * Math.sin(theta),
                        r * Math.cos(phi)
                    );
                    const c = colorCoreHot.clone().lerp(colorCoreInner, (r - 4.0) / 1.5);
                    colors.push(c.r, c.g, c.b);
                }

                const coreGeo = new THREE.BufferGeometry();
                coreGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
                coreGeo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
                coreParticles = new THREE.Points(coreGeo, new THREE.PointsMaterial({
                    size: 0.12,
                    vertexColors: true,
                    transparent: true,
                    opacity: 0.85,
                    blending: THREE.AdditiveBlending
                }));
                sunGroup.add(coreParticles);
            }

            function createMagneticLoops() {
                const magneticGroup = new THREE.Group();
                sunGroup.add(magneticGroup);
                const loopCount = SceneFactory.scaleSegments(12, 6);

                for (let i = 0; i < loopCount; i++) {
                    const r = 5.8;
                    const theta1 = Math.random() * Math.PI * 2;
                    const phi1 = Math.acos(2 * Math.random() - 1);
                    const p1 = new THREE.Vector3().setFromSphericalCoords(r, phi1, theta1);
                    const offset = new THREE.Vector3(
                        (Math.random() - 0.5) * 3,
                        (Math.random() - 0.5) * 3,
                        (Math.random() - 0.5) * 3
                    );
                    const p2 = p1.clone().add(offset).normalize().multiplyScalar(r);
                    const mid = p1.clone().add(p2).multiplyScalar(0.5).normalize().multiplyScalar(r * (1.3 + Math.random() * 0.5));
                    const curve = new THREE.CubicBezierCurve3(
                        p1,
                        p1.clone().lerp(mid, 0.5),
                        p2.clone().lerp(mid, 0.5),
                        p2
                    );
                    const points = curve.getPoints(60);
                    const mesh = new THREE.Points(
                        new THREE.BufferGeometry().setFromPoints(points),
                        new THREE.PointsMaterial({
                            color: Math.random() > 0.6 ? 0xffb84d : (Math.random() < 0.3 ? 0xcc4400 : 0xe06236),
                            size: 0.05,
                            transparent: true,
                            opacity: 0.6,
                            blending: THREE.AdditiveBlending
                        })
                    );
                    magneticGroup.add(mesh);
                    activeLoops.push({ mesh, flowOffset: Math.random() * 100 });
                }
            }

            function createCorona() {
                const coronaGroup = new THREE.Group();
                sunGroup.add(coronaGroup);
                const count = SceneFactory.scaleParticles(6000, 2800);
                const positions = [];
                const colors = [];
                const colInner = new THREE.Color('#ffcc66');
                const colOuter = new THREE.Color('#cc4400');

                for (let i = 0; i < count; i++) {
                    const t = Math.pow(Math.random(), 1.5);
                    const r = 6.1 + t * 3.0;
                    const theta = Math.random() * Math.PI * 2;
                    const phi = Math.acos(2 * Math.random() - 1);
                    const x = r * Math.sin(phi) * Math.cos(theta);
                    const y = r * Math.sin(phi) * Math.sin(theta);
                    const z = r * Math.cos(phi);
                    positions.push(x, y, z);
                    const normalizedDist = (r - 6.1) / 3.0;
                    const c = colInner.clone().lerp(colOuter, normalizedDist).multiplyScalar(0.8 + Math.random() * 0.4);
                    colors.push(c.r, c.g, c.b);
                }

                const geo = new THREE.BufferGeometry();
                const positionAttr = new THREE.Float32BufferAttribute(positions, 3);
                positionAttr.setUsage(THREE.DynamicDrawUsage);
                geo.setAttribute('position', positionAttr);
                geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
                coronaMesh = new THREE.Points(geo, new THREE.PointsMaterial({
                    size: 0.1,
                    vertexColors: true,
                    transparent: true,
                    opacity: 0.4,
                    blending: THREE.AdditiveBlending,
                    depthWrite: false
                }));
                coronaMesh.userData = { baseRadius: 5.1, maxRadius: 8.1, directions: [], speeds: [] };
                for (let i = 0; i < count; i++) {
                    const x = positions[i * 3];
                    const y = positions[i * 3 + 1];
                    const z = positions[i * 3 + 2];
                    coronaMesh.userData.directions.push(new THREE.Vector3(x, y, z).normalize());
                    coronaMesh.userData.speeds.push(0.003 + Math.random() * 0.007);
                }
                coronaGroup.add(coronaMesh);
            }

            function createSunGrid() {
                const gridGroup = new THREE.Group();
                sunGroup.add(gridGroup);
                const inner = helpers.createWireframe(gridGroup, {
                    radius: 6.0,
                    wSeg: 24,
                    hSeg: 24,
                    color: 0xffb84d,
                    opacity: 0.15
                });
                const outer = helpers.createWireframe(gridGroup, {
                    radius: 6.5,
                    wSeg: 32,
                    hSeg: 32,
                    color: 0xcc4400,
                    opacity: 0.05
                });
                return { inner, outer };
            }

            function createEruptions() {
                const maxParticles = SceneFactory.scaleParticles(2000, 900);
                const positions = new Float32Array(maxParticles * 3);
                const colors = new Float32Array(maxParticles * 3);
                const data = [];
                for (let i = 0; i < maxParticles; i++) {
                    colors[i * 3] = 1;
                    colors[i * 3 + 1] = 1;
                    colors[i * 3 + 2] = 1;
                    data.push({ active: false, velocity: new THREE.Vector3(), life: 0, maxLife: 0 });
                }

                const geo = new THREE.BufferGeometry();
                const positionAttr = new THREE.BufferAttribute(positions, 3);
                positionAttr.setUsage(THREE.DynamicDrawUsage);
                geo.setAttribute('position', positionAttr);
                const colorAttr = new THREE.BufferAttribute(colors, 3);
                colorAttr.setUsage(THREE.DynamicDrawUsage);
                geo.setAttribute('color', colorAttr);
                sunGroup.add(new THREE.Points(geo, new THREE.PointsMaterial({
                    size: 0.15,
                    vertexColors: true,
                    transparent: true,
                    opacity: 0.95,
                    blending: THREE.AdditiveBlending
                })));
                return { maxParticles, positions, colors, data, geo };
            }

            createDynamicSun();
            createSunCore();
            createMagneticLoops();
            createCorona();
            const sunGrids = createSunGrid();
            const eruption = createEruptions();

            const photosphereColCore = new THREE.Color('#ffffff');
            const photosphereColSurface = new THREE.Color('#ffb84d');
            const photosphereColEdge = new THREE.Color('#cc4400');
            const photosphereColSpot = new THREE.Color('#8a1c00');
            const eruptionColHot = new THREE.Color('#ffffff');
            const eruptionColMid = new THREE.Color('#ffcc00');
            const eruptionColCool = new THREE.Color('#8a1c00');
            const tmpPhotosphereColor = new THREE.Color();
            const tmpEruptionColor = new THREE.Color();
            const PHOTOSPHERE_UPDATE_INTERVAL_MS = SceneFactory.resolveFrameInterval(33, {
                mediumMultiplier: 1.2,
                lowMultiplier: 1.45,
                maxMs: 48
            });
            const CORONA_UPDATE_INTERVAL_MS = SceneFactory.resolveFrameInterval(33, {
                mediumMultiplier: 1.2,
                lowMultiplier: 1.45,
                maxMs: 48
            });
            const ERUPTION_UPDATE_INTERVAL_MS = SceneFactory.resolveFrameInterval(33, {
                mediumMultiplier: 1.25,
                lowMultiplier: 1.55,
                maxMs: 52
            });

            function triggerEruption() {
                const r = 6.0;
                const theta = Math.random() * Math.PI * 2;
                const phi = Math.acos(2 * Math.random() - 1);
                const startPos = new THREE.Vector3().setFromSphericalCoords(r, phi, theta);
                const normal = startPos.clone().normalize();
                let count = 0;
                const batchSize = 60 + Math.floor(Math.random() * 40);

                for (let i = 0; i < eruption.maxParticles; i++) {
                    const p = eruption.data[i];
                    if (p.active) continue;
                    p.active = true;
                    p.life = 0;
                    p.maxLife = 300 + Math.random() * 200;
                    const offset = new THREE.Vector3(
                        Math.random() - 0.5,
                        Math.random() - 0.5,
                        Math.random() - 0.5
                    ).multiplyScalar(0.2);
                    const pos = startPos.clone().add(offset);
                    eruption.positions[i * 3] = pos.x;
                    eruption.positions[i * 3 + 1] = pos.y;
                    eruption.positions[i * 3 + 2] = pos.z;

                    const speed = 0.05 + Math.random() * 0.04;
                    const spread = new THREE.Vector3(
                        Math.random() - 0.5,
                        Math.random() - 0.5,
                        Math.random() - 0.5
                    ).multiplyScalar(0.02);
                    p.velocity = normal.clone().multiplyScalar(speed).add(spread);
                    count++;
                    if (count >= batchSize) break;
                }
            }

            let time = 0;
            let lastPhotosphereUpdateMs = 0;
            let lastCoronaUpdateMs = 0;
            let lastEruptionUpdateMs = 0;
            return {
                spinGroup: sunGroup,
                onFrame(now) {
                    const nowMs = now || performance.now();
                    time += timeStep;
                    sunGroup.rotation.y += 0.001;

                    if (coreParticles) {
                        coreParticles.rotation.y += 0.002;
                        const pulse = 1.0 + Math.sin(time * 3.0) * 0.005;
                        coreParticles.scale.set(pulse, pulse, pulse);
                    }

                    if (sunGrids) {
                        sunGrids.inner.rotation.y += 0.0005;
                        sunGrids.outer.rotation.y -= 0.0005;
                        sunGrids.outer.rotation.z += 0.0002;
                    }

                    if (
                        sunParticles
                        && sunGeometry
                        && nowMs - lastPhotosphereUpdateMs >= PHOTOSPHERE_UPDATE_INTERVAL_MS
                    ) {
                        const positions = sunGeometry.attributes.position.array;
                        const colors = sunGeometry.attributes.color.array;
                        const orig = sunGeometry.userData.originalPositions;
                        for (let i = 0; i < positions.length / 3; i++) {
                            const x = orig[i * 3];
                            const y = orig[i * 3 + 1];
                            const z = orig[i * 3 + 2];
                            let n = sunNoiseGen.noise3D(x * 0.4, y * 0.4, z * 0.4 + time * 0.3);
                            n += 0.5 * sunNoiseGen.noise3D(x * 1.5, y * 1.5, z * 1.5 - time * 0.5);

                            const limbFactor = z / 6.0;
                            if (n > 0.6) {
                                tmpPhotosphereColor.copy(photosphereColCore);
                            } else if (n > 0.0) {
                                tmpPhotosphereColor.copy(photosphereColSurface)
                                    .lerp(photosphereColCore, n);
                            } else if (n > -0.5) {
                                tmpPhotosphereColor.copy(photosphereColEdge)
                                    .lerp(photosphereColSurface, (n + 0.5) * 2);
                            } else {
                                tmpPhotosphereColor.copy(photosphereColSpot)
                                    .lerp(photosphereColEdge, (n + 1.0) * 2);
                            }
                            if (limbFactor < 0.5) {
                                tmpPhotosphereColor.lerp(photosphereColSpot, (0.5 - limbFactor) * 1.5);
                            }

                            colors[i * 3] = tmpPhotosphereColor.r;
                            colors[i * 3 + 1] = tmpPhotosphereColor.g;
                            colors[i * 3 + 2] = tmpPhotosphereColor.b;

                            const pulse = 1.0 + n * 0.05;
                            positions[i * 3] = x * pulse;
                            positions[i * 3 + 1] = y * pulse;
                            positions[i * 3 + 2] = z * pulse;
                        }
                        sunGeometry.attributes.position.needsUpdate = true;
                        sunGeometry.attributes.color.needsUpdate = true;
                        lastPhotosphereUpdateMs = nowMs;
                    }

                    if (coronaMesh && nowMs - lastCoronaUpdateMs >= CORONA_UPDATE_INTERVAL_MS) {
                        const coronaFrameScale = lastCoronaUpdateMs > 0
                            ? Math.min(4, (nowMs - lastCoronaUpdateMs) / CORONA_UPDATE_INTERVAL_MS)
                            : 1;
                        const positions = coronaMesh.geometry.attributes.position.array;
                        const speeds = coronaMesh.userData.speeds;
                        const directions = coronaMesh.userData.directions;
                        const baseR = coronaMesh.userData.baseRadius;
                        const maxR = coronaMesh.userData.maxRadius;
                        for (let i = 0; i < positions.length / 3; i++) {
                            let x = positions[i * 3];
                            let y = positions[i * 3 + 1];
                            let z = positions[i * 3 + 2];
                            const dir = directions[i];
                            const noiseX = sunNoiseGen.noise4D(x * 0.5, y * 0.5, z * 0.5, time * 0.5) * 0.03;
                            const noiseY = sunNoiseGen.noise4D(y * 0.5, z * 0.5, x * 0.5, time * 0.5 + 100) * 0.03;
                            const noiseZ = sunNoiseGen.noise4D(z * 0.5, x * 0.5, y * 0.5, time * 0.5 + 200) * 0.03;
                            const speed = speeds[i] * (1.0 + Math.sin(time + i) * 0.3) * coronaFrameScale;
                            x += dir.x * speed + noiseX;
                            y += dir.y * speed + noiseY;
                            z += dir.z * speed + noiseZ;
                            const len = Math.sqrt(x * x + y * y + z * z);
                            if (len > maxR) {
                                x = dir.x * baseR;
                                y = dir.y * baseR;
                                z = dir.z * baseR;
                            }
                            positions[i * 3] = x;
                            positions[i * 3 + 1] = y;
                            positions[i * 3 + 2] = z;
                        }
                        coronaMesh.geometry.attributes.position.needsUpdate = true;
                        lastCoronaUpdateMs = nowMs;
                    }

                    for (const loop of activeLoops) {
                        loop.mesh.material.opacity = 0.4 + Math.sin(time * 2 + loop.flowOffset) * 0.2;
                    }

                    if (nowMs - lastEruptionUpdateMs >= ERUPTION_UPDATE_INTERVAL_MS) {
                        if (Math.random() > 0.995) {
                            triggerEruption();
                        }

                        const frameScale = lastEruptionUpdateMs > 0
                            ? Math.min(4, (nowMs - lastEruptionUpdateMs) / (1000 / 60))
                            : 1;
                        const velocityStep = 0.15 * frameScale;
                        const driftStep = 0.002 * velocityStep;
                        const damping = Math.max(0, 1.0 - (0.003 * velocityStep));

                        for (let i = 0; i < eruption.maxParticles; i++) {
                            const p = eruption.data[i];
                            if (!p.active) continue;
                            eruption.positions[i * 3] += p.velocity.x * velocityStep;
                            eruption.positions[i * 3 + 1] += p.velocity.y * velocityStep;
                            eruption.positions[i * 3 + 2] += p.velocity.z * velocityStep;
                            p.life += velocityStep;

                            const cx = eruption.positions[i * 3];
                            const cy = eruption.positions[i * 3 + 1];
                            const cz = eruption.positions[i * 3 + 2];
                            const currentDist = Math.sqrt(cx * cx + cy * cy + cz * cz);
                            const invDist = currentDist > 0.000001 ? (1 / currentDist) : 0;
                            p.velocity.x += (-cx * invDist) * driftStep;
                            p.velocity.y += (-cy * invDist) * driftStep;
                            p.velocity.z += (-cz * invDist) * driftStep;
                            p.velocity.multiplyScalar(damping);

                            const progress = p.life / p.maxLife;
                            if (progress < 0.15) {
                                tmpEruptionColor.copy(eruptionColHot)
                                    .lerp(eruptionColMid, progress / 0.15);
                            } else {
                                tmpEruptionColor.copy(eruptionColMid)
                                    .lerp(eruptionColCool, (progress - 0.15) / 0.85);
                            }
                            eruption.colors[i * 3] = tmpEruptionColor.r;
                            eruption.colors[i * 3 + 1] = tmpEruptionColor.g;
                            eruption.colors[i * 3 + 2] = tmpEruptionColor.b;

                            if (p.life >= p.maxLife || currentDist < 5.8) {
                                p.active = false;
                                eruption.positions[i * 3] = 0;
                                eruption.positions[i * 3 + 1] = 0;
                                eruption.positions[i * 3 + 2] = 0;
                            }
                        }

                        eruption.geo.attributes.position.needsUpdate = true;
                        eruption.geo.attributes.color.needsUpdate = true;
                        lastEruptionUpdateMs = nowMs;
                    }
                }
            };
        }
};

export default SunSkin.sun;


