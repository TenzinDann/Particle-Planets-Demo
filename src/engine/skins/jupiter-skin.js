/**
 * Planet Skins
 * Compose each planet using shared helpers exposed by PlanetEngine.
 */
import {
    AdditiveBlending,
    NormalBlending,
    Group,
    Color,
    BufferGeometry,
    Float32BufferAttribute,
    BufferAttribute,
    DynamicDrawUsage,
    PointsMaterial,
    Points,
    Mesh,
    BoxGeometry,
    MeshBasicMaterial,
    IcosahedronGeometry,
    WireframeGeometry,
    LineSegments,
    LineBasicMaterial,
    SphereGeometry,
    ShaderMaterial,
    Vector3,
    CubicBezierCurve3,
    EllipseCurve,
    Line,
    LineDashedMaterial,
    MathUtils
} from 'three';
import SimplexNoise from '../../lib/SimplexNoise.js';
import SceneFactory from '../../js/SceneFactory.js';
import SatelliteFactory from '../../js/SatelliteFactory.js';

const THREE = {
    AdditiveBlending,
    NormalBlending,
    Group,
    Color,
    BufferGeometry,
    Float32BufferAttribute,
    BufferAttribute,
    DynamicDrawUsage,
    PointsMaterial,
    Points,
    Mesh,
    BoxGeometry,
    MeshBasicMaterial,
    IcosahedronGeometry,
    WireframeGeometry,
    LineSegments,
    LineBasicMaterial,
    SphereGeometry,
    ShaderMaterial,
    Vector3,
    CubicBezierCurve3,
    EllipseCurve,
    Line,
    LineDashedMaterial,
    MathUtils
};

const JupiterSkin = {
    jupiter({ tiltGroup }) {
        const jupiterSpinGroup = new THREE.Group();
        tiltGroup.add(jupiterSpinGroup);

        const redSpotGroup = new THREE.Group();
        jupiterSpinGroup.add(redSpotGroup);

        const moonGroup = new THREE.Group();
        tiltGroup.add(moonGroup);

        let redSpotMesh;
        let jupiterSurface;
        let jupiterAtmos;
        const ringUniforms = { uTime: { value: 0.0 } };

        function createJupiter() {
            const noiseGen = new SimplexNoise('jupiter-ultimate-final');
            const particleCount = SceneFactory.scaleParticles(45000, 18000);
            const positions = [];
            const colors = [];

            const colZoneLight = new THREE.Color('#f0e2c2');
            const colZoneDark = new THREE.Color('#d6c7a5');
            const colBeltBase = new THREE.Color('#c28266');
            const colBeltDeep = new THREE.Color('#8a3f2d');
            const colPolar = new THREE.Color('#787878');

            for (let i = 0; i < particleCount; i++) {
                const r = 6.45 + Math.random() * 0.1;
                const theta = Math.random() * Math.PI * 2;
                const phi = Math.acos(2 * Math.random() - 1);

                const x = r * Math.sin(phi) * Math.cos(theta);
                const y = r * Math.sin(phi) * Math.sin(theta);
                const z = r * Math.cos(phi);
                positions.push(x, y, z);

                const lat = y / 6.5;
                const latNonLinear = Math.sign(lat) * Math.pow(Math.abs(lat), 1.4);
                const noiseBase = noiseGen.noise3D(x * 1.0, y * 0.3, z * 1.0);
                const signal = Math.sin(latNonLinear * 12.0 + noiseBase * 1.2);

                let c = new THREE.Color();
                const dist = Math.abs(lat);

                if (dist > 0.85) {
                    c.copy(colZoneDark).lerp(colPolar, (dist - 0.85) * 4.0);
                    c.multiplyScalar(0.9 + Math.random() * 0.2);
                } else if (signal > 0.1) {
                    const brightness = dist < 0.15 ? 1.0 : signal;
                    c.copy(colZoneDark).lerp(colZoneLight, brightness * 0.8);
                    if (noiseBase > 0.6) {
                        c.lerp(colBeltBase, 0.15);
                    }
                } else {
                    const depth = Math.abs(signal);
                    if (dist > 0.15 && dist < 0.45) {
                        c.copy(colBeltBase).lerp(colBeltDeep, depth * 0.8 + 0.2);
                    } else {
                        c.copy(colBeltBase).lerp(colBeltDeep, depth * 0.5);
                    }
                }

                const depthFactor = (r - 6.45) / 0.1;
                c.multiplyScalar(0.8 + depthFactor * 0.4);
                colors.push(c.r, c.g, c.b);
            }

            const geo = new THREE.BufferGeometry();
            const redSpotPositionAttr = new THREE.Float32BufferAttribute(positions, 3);
            redSpotPositionAttr.setUsage(THREE.DynamicDrawUsage);
            geo.setAttribute('position', redSpotPositionAttr);
            geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));

            const mat = new THREE.PointsMaterial({
                size: 0.07,
                vertexColors: true,
                transparent: true,
                opacity: 0.95,
                sizeAttenuation: true
            });
            jupiterSurface = new THREE.Points(geo, mat);
            jupiterSpinGroup.add(jupiterSurface);

            const atmosCount = SceneFactory.scaleParticles(25000, 12000);
            const atmosPos = [];
            const atmosCol = [];
            const colHaze = new THREE.Color('#ffffff');
            const colGold = new THREE.Color('#ffcc00');

            for (let i = 0; i < atmosCount; i++) {
                const r = 6.6 + Math.random() * 0.2;
                const theta = Math.random() * Math.PI * 2;
                const phi = Math.acos(2 * Math.random() - 1);
                const x = r * Math.sin(phi) * Math.cos(theta);
                const y = r * Math.sin(phi) * Math.sin(theta);
                const z = r * Math.cos(phi);
                atmosPos.push(x, y, z);

                const c = new THREE.Color();
                c.copy(colHaze).lerp(colGold, 0.2);
                atmosCol.push(c.r, c.g, c.b);
            }

            const atmosGeo = new THREE.BufferGeometry();
            atmosGeo.setAttribute('position', new THREE.Float32BufferAttribute(atmosPos, 3));
            atmosGeo.setAttribute('color', new THREE.Float32BufferAttribute(atmosCol, 3));

            const atmosMat = new THREE.PointsMaterial({
                size: 0.1,
                vertexColors: true,
                transparent: true,
                opacity: 0.25,
                sizeAttenuation: true,
                blending: THREE.AdditiveBlending,
                depthWrite: false
            });

            jupiterAtmos = new THREE.Points(atmosGeo, atmosMat);
            jupiterSpinGroup.add(jupiterAtmos);
            jupiterSpinGroup.add(SceneFactory.createWireframe(6.6, 24, 12, '#c29b61', 0.04));
        }

        function createGreatRedSpot() {
            redSpotGroup.clear();

            const particleCount = SceneFactory.scaleParticles(3500, 1500);
            const positions = [];
            const colors = [];
            const particlesData = [];
            const noiseGen = new SimplexNoise('grs-vortex-final');

            const colCore = new THREE.Color('#8a3f2d');
            const colEye = new THREE.Color('#c25e40');
            const colSwirl = new THREE.Color('#e3dccb');
            const colMerge = new THREE.Color('#8c4e38');

            const spotLat = -22 * (Math.PI / 180);
            const spotLon = 0.5;
            const width = 1.6;
            const height = 1.0;
            const radiusBase = 6.5;

            for (let i = 0; i < particleCount; i++) {
                const t = Math.random();
                const dist = Math.pow(t, 0.6);
                const angle = Math.random() * Math.PI * 2;
                if (dist > 0.8 && Math.random() > 0.4) continue;

                const dLat = Math.sin(angle) * dist * 0.22 * height;
                const dLon = Math.cos(angle) * dist * 0.22 * width;
                const finalLat = spotLat + dLat;
                const finalLon = spotLon + dLon;
                const heightOffset = Math.cos(dist * Math.PI / 2) * 0.06;
                const r = radiusBase + heightOffset;

                const pX = r * Math.cos(finalLat) * Math.sin(finalLon);
                const pY = r * Math.sin(finalLat);
                const pZ = r * Math.cos(finalLat) * Math.cos(finalLon);
                positions.push(pX, pY, pZ);

                const n = noiseGen.noise3D(pX * 2.0, pY * 2.0, pZ * 2.0);
                const spiral = Math.sin(dist * 10.0 + angle * 2.0 + n * 2.0);

                const c = new THREE.Color();
                if (dist < 0.7) {
                    c.copy(colCore).lerp(colEye, n * 0.5 + 0.5);
                    if (spiral > 0.6) c.lerp(colSwirl, 0.4);
                } else {
                    const mergeFactor = (dist - 0.7) / 0.3;
                    c.copy(colCore).lerp(colMerge, mergeFactor);
                    c.multiplyScalar(1.0 - mergeFactor * 0.3);
                }

                colors.push(c.r, c.g, c.b);
                particlesData.push({
                    dist,
                    angle,
                    speed: (1.0 - dist) * 0.02 + 0.005,
                    baseLat: spotLat,
                    baseLon: spotLon,
                    width,
                    height,
                    rBase: radiusBase
                });
            }

            const geo = new THREE.BufferGeometry();
            geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
            geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));

            const mat = new THREE.PointsMaterial({
                size: 0.05,
                vertexColors: true,
                transparent: true,
                opacity: 0.9,
                sizeAttenuation: true,
                blending: THREE.NormalBlending
            });

            redSpotMesh = new THREE.Points(geo, mat);
            redSpotMesh.userData = { particles: particlesData };
            redSpotGroup.add(redSpotMesh);
        }

        function createFaintRings() {
            const ringGroup = new THREE.Group();
            jupiterSpinGroup.add(ringGroup);

            const particleCount = SceneFactory.scaleParticles(7000, 2800);
            const positions = [];
            const colors = [];

            const innerR = 14.2;
            const outerR = 16.8;
            const colRockDark = new THREE.Color('#333333');
            const colRockBrown = new THREE.Color('#4a3c31');

            for (let i = 0; i < particleCount; i++) {
                const t = Math.random();
                const r = innerR + Math.pow(t, 1.2) * (outerR - innerR);
                const angle = Math.random() * Math.PI * 2;
                const x = r * Math.cos(angle);
                const z = r * Math.sin(angle);
                const y = (Math.random() - 0.5) * 0.12;
                positions.push(x, y, z);

                const c = new THREE.Color();
                c.copy(colRockDark).lerp(colRockBrown, Math.random());
                c.multiplyScalar(0.8 + Math.random() * 0.4);
                colors.push(c.r, c.g, c.b);
            }

            const geo = new THREE.BufferGeometry();
            geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
            geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));

            const mat = new THREE.PointsMaterial({
                size: 0.06,
                vertexColors: true,
                transparent: true,
                opacity: 0.6,
                sizeAttenuation: true,
                blending: THREE.NormalBlending,
                depthWrite: false
            });

            ringGroup.add(new THREE.Points(geo, mat));
        }

        createJupiter();
        createGreatRedSpot();
        createFaintRings();

        const moons = [];
        moons.push(SatelliteFactory.createMoon({ name: 'Metis', radius: 6.7, speed: 0.035, size: 0.04, color: 0xaa5555, type: 'Minor' }, moonGroup));
        moons.push(SatelliteFactory.createMoon({ name: 'Adrastea', radius: 6.8, speed: 0.034, size: 0.03, color: 0xaa5555, type: 'Minor' }, moonGroup));
        moons.push(SatelliteFactory.createMoon({ name: 'Amalthea', radius: 7.0, speed: 0.030, size: 0.06, color: 0xcc6666, type: 'Minor' }, moonGroup));
        moons.push(SatelliteFactory.createMoon({ name: 'Thebe', radius: 7.2, speed: 0.028, size: 0.05, color: 0xaa5555, type: 'Minor' }, moonGroup));
        moons.push(SatelliteFactory.createMoon({ name: 'Io', radius: 7.8, speed: 0.015, size: 0.25, color: 0xffd700, type: 'Major' }, moonGroup));
        moons.push(SatelliteFactory.createMoon({ name: 'Europa', radius: 10.5, speed: 0.010, size: 0.22, color: 0xd0f0ff, type: 'Major' }, moonGroup));
        moons.push(SatelliteFactory.createMoon({ name: 'Ganymede', radius: 13.5, speed: 0.007, size: 0.35, color: 0xa09080, type: 'Major' }, moonGroup));
        moons.push(SatelliteFactory.createMoon({ name: 'Callisto', radius: 18.0, speed: 0.004, size: 0.32, color: 0x555555, type: 'Major' }, moonGroup));
        moons.push(SatelliteFactory.createMoon({ name: 'Himalia', radius: 21.0, speed: 0.002, size: 0.05, color: 0x888888, type: 'Minor' }, moonGroup));
        moons.push(SatelliteFactory.createMoon({ name: 'Elara', radius: 23.0, speed: 0.0018, size: 0.04, color: 0x888888, type: 'Minor' }, moonGroup));
        let lastRedSpotUpdateMs = 0;
        const RED_SPOT_UPDATE_INTERVAL_MS = SceneFactory.resolveFrameInterval(33, {
            mediumMultiplier: 1.2,
            lowMultiplier: 1.45,
            maxMs: 48
        });

        return {
            spinGroup: jupiterSpinGroup,
            onFrame(now) {
                const nowMs = now || performance.now();
                const time = nowMs * 0.001;
                jupiterSpinGroup.rotation.y += 0.0025;

                if (redSpotGroup) {
                    redSpotGroup.rotation.y -= 0.0004;
                    redSpotGroup.rotation.x = Math.sin(time * 0.5) * 0.002;
                }

                SatelliteFactory.animateMoons(moons);

                if (redSpotMesh && nowMs - lastRedSpotUpdateMs >= RED_SPOT_UPDATE_INTERVAL_MS) {
                    const frameScale = lastRedSpotUpdateMs > 0
                        ? Math.min(4, (nowMs - lastRedSpotUpdateMs) / (1000 / 60))
                        : 1;
                    const positions = redSpotMesh.geometry.attributes.position.array;
                    const data = redSpotMesh.userData.particles;

                    for (let i = 0; i < data.length; i++) {
                        const p = data[i];
                        p.angle += p.speed * frameScale;

                        const dLat = Math.sin(p.angle) * p.dist * 0.22 * p.height;
                        const dLon = Math.cos(p.angle) * p.dist * 0.22 * p.width;
                        const finalLat = p.baseLat + dLat;
                        const finalLon = p.baseLon + dLon;
                        const heightOffset = Math.cos(p.dist * Math.PI / 2) * 0.06 + Math.sin(time * 2.0 + p.dist * 5.0) * 0.002;
                        const r = p.rBase + heightOffset;

                        positions[i * 3] = r * Math.cos(finalLat) * Math.sin(finalLon);
                        positions[i * 3 + 1] = r * Math.sin(finalLat);
                        positions[i * 3 + 2] = r * Math.cos(finalLat) * Math.cos(finalLon);
                    }
                    redSpotMesh.geometry.attributes.position.needsUpdate = true;
                    lastRedSpotUpdateMs = nowMs;
                }

                void jupiterSurface;
                void jupiterAtmos;
                void ringUniforms;
            }
        };
    },
};

export default JupiterSkin.jupiter;


