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

const SaturnSkin = {
    saturn({ group, tiltGroup }) {
        const planetSpinGroup = new THREE.Group();
        tiltGroup.add(planetSpinGroup);

        const planetAtmoGroup = new THREE.Group();
        tiltGroup.add(planetAtmoGroup);

        const ringUniforms = { uTime: { value: 0.0 } };

        function createGasGiant() {
            const particleCount = SceneFactory.scaleParticles(35000, 14000);
            const positions = [];
            const colors = [];
            const noiseGen = new SimplexNoise('saturn-seed-v2');

            const saturnCream = new THREE.Color('#f4f0d5');
            const saturnBeige = new THREE.Color('#d9c37c');
            const saturnTan = new THREE.Color('#a68f58');
            const saturnBlue = new THREE.Color('#6b7e8c');

            for (let i = 0; i < particleCount; i++) {
                const r = 5.4 + Math.random() * 0.1;
                const theta = Math.random() * Math.PI * 2;
                const phi = Math.acos(2 * Math.random() - 1);
                const x = r * Math.sin(phi) * Math.cos(theta);
                const y = r * Math.sin(phi) * Math.sin(theta);
                const z = r * Math.cos(phi);
                positions.push(x, y, z);

                const n = noiseGen.noise3D(x * 2.5, y * 0.8, z * 2.5);
                const band = Math.sin(y * 3.5 + n * 0.3);

                let c = new THREE.Color();
                if (band > 0.5) c.copy(saturnCream);
                else if (band < -0.3) c.copy(saturnTan).lerp(saturnBeige, 0.4);
                else c.copy(saturnBeige).lerp(saturnCream, 0.3);

                if (y > 3.0) {
                    const blueMix = Math.min(1, Math.max(0, (y - 3.0) / 2.5));
                    c.lerp(saturnBlue, blueMix * 0.7);
                }

                if (Math.random() > 0.99) c.addScalar(0.1);
                colors.push(c.r, c.g, c.b);
            }

            const geo = new THREE.BufferGeometry();
            geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
            geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));

            const mat = new THREE.PointsMaterial({
                size: 0.06,
                vertexColors: true,
                transparent: true,
                opacity: 0.95
            });
            planetSpinGroup.add(new THREE.Points(geo, mat));

            const hazeCount = SceneFactory.scaleParticles(15000, 6000);
            const hazePos = [];
            const hazeCols = [];
            const colHaze = new THREE.Color('#f4f0d5');

            for (let i = 0; i < hazeCount; i++) {
                const r = 5.6 + Math.random() * 0.1;
                const theta = Math.random() * Math.PI * 2;
                const phi = Math.acos(2 * Math.random() - 1);
                const x = r * Math.sin(phi) * Math.cos(theta);
                const y = r * Math.sin(phi) * Math.sin(theta);
                const z = r * Math.cos(phi);
                hazePos.push(x, y, z);

                const c = new THREE.Color().copy(colHaze);
                c.multiplyScalar(0.8 + Math.random() * 0.4);
                if (y > 3.5) c.lerp(saturnBlue, 0.3);
                hazeCols.push(c.r, c.g, c.b);
            }

            const hazeGeo = new THREE.BufferGeometry();
            hazeGeo.setAttribute('position', new THREE.Float32BufferAttribute(hazePos, 3));
            hazeGeo.setAttribute('color', new THREE.Float32BufferAttribute(hazeCols, 3));

            const hazeMat = new THREE.PointsMaterial({
                size: 0.05,
                vertexColors: true,
                transparent: true,
                opacity: 0.3
            });
            planetAtmoGroup.add(new THREE.Points(hazeGeo, hazeMat));
            planetSpinGroup.add(SceneFactory.createWireframe(5.6, 24, 16, '#c2b280', 0.1));
        }

        function createProceduralRings() {
            const ringParticles = SceneFactory.scaleParticles(30000, 12000);
            const positions = [];
            const colors = [];

            const innerRadius = 6.3;
            const outerRadius = 12.0;
            const ringInnerDark = new THREE.Color('#4a3b2a');
            const ringMainBright = new THREE.Color('#f0e4c0');
            const ringOuterIce = new THREE.Color('#a0b0c0');

            for (let i = 0; i < ringParticles; i++) {
                const t = Math.pow(Math.random(), 0.8);
                const r = innerRadius + t * (outerRadius - innerRadius);
                if (r > 9.9 && r < 10.4) continue;

                const angle = Math.random() * Math.PI * 2;
                const x = r * Math.cos(angle);
                const z = r * Math.sin(angle);
                const y = (Math.random() - 0.5) * 0.06;
                positions.push(x, y, z);

                const c = new THREE.Color();
                let opacityFactor = 1.0;
                if (r < 7.8) {
                    const mix = (r - innerRadius) / 1.5;
                    c.copy(ringInnerDark).lerp(ringMainBright, mix * 0.3);
                    opacityFactor = 0.2 + mix * 0.4;
                } else {
                    const mix = (r - 7.8) / (outerRadius - 7.8);
                    c.copy(ringMainBright).lerp(ringOuterIce, mix * 0.6);
                    opacityFactor = 0.8 + Math.random() * 0.4;
                }

                c.multiplyScalar(opacityFactor);
                colors.push(c.r, c.g, c.b);
            }

            const geo = new THREE.BufferGeometry();
            geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
            geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));

            const shaderMat = new THREE.ShaderMaterial({
                uniforms: ringUniforms,
                vertexShader: `
                    uniform float uTime;
                    attribute vec3 color;
                    varying vec3 vColor;

                    void main() {
                        vColor = color;
                        float r = length(position.xz);
                        float speed = 12.0 * pow(r, -1.4);
                        float angle = -uTime * speed;
                        float c = cos(angle);
                        float s = sin(angle);
                        vec3 newPos = vec3(
                            position.x * c - position.z * s,
                            position.y,
                            position.x * s + position.z * c
                        );
                        vec4 mvPosition = modelViewMatrix * vec4(newPos, 1.0);
                        gl_PointSize = 2.0 * (30.0 / -mvPosition.z);
                        gl_Position = projectionMatrix * mvPosition;
                    }
                `,
                fragmentShader: `
                    varying vec3 vColor;
                    void main() {
                        gl_FragColor = vec4(vColor, 0.7);
                    }
                `,
                transparent: true,
                depthWrite: false
            });

            tiltGroup.add(new THREE.Points(geo, shaderMat));
        }

        const titanOrbitGroup = new THREE.Group();
        tiltGroup.add(titanOrbitGroup);

        const titanBodyGroup = new THREE.Group();
        titanOrbitGroup.add(titanBodyGroup);

        const titanAtmoGroup = new THREE.Group();
        titanBodyGroup.add(titanAtmoGroup);

        let titanAngle = 0;
        const titanOrbitRadius = 16.2;

        function createTitan() {
            titanOrbitGroup.add(SatelliteFactory.createOrbitLine(titanOrbitRadius, 0xe06236, 0.4, 0.4, 0.3));

            const coreParticles = SceneFactory.scaleParticles(1200, 600);
            const corePos = [];
            const coreColors = [];
            const coreGen = new SimplexNoise('titan-core');
            const colCoreDark = new THREE.Color('#4a2e20');
            const colCoreLite = new THREE.Color('#8c4b28');

            for (let i = 0; i < coreParticles; i++) {
                const r = 0.75;
                const theta = Math.random() * Math.PI * 2;
                const phi = Math.acos(2 * Math.random() - 1);
                const x = r * Math.sin(phi) * Math.cos(theta);
                const y = r * Math.sin(phi) * Math.sin(theta);
                const z = r * Math.cos(phi);
                corePos.push(x, y, z);

                const n = coreGen.noise3D(x * 3, y * 3, z * 3);
                const c = new THREE.Color().copy(colCoreDark).lerp(colCoreLite, (n + 1) / 2);
                coreColors.push(c.r, c.g, c.b);
            }

            const coreGeo = new THREE.BufferGeometry();
            coreGeo.setAttribute('position', new THREE.Float32BufferAttribute(corePos, 3));
            coreGeo.setAttribute('color', new THREE.Float32BufferAttribute(coreColors, 3));
            titanBodyGroup.add(new THREE.Points(coreGeo, new THREE.PointsMaterial({
                size: 0.05,
                vertexColors: true,
                transparent: true,
                opacity: 0.95
            })));

            titanBodyGroup.add(SceneFactory.createWireframe(0.75, 16, 16, 0xff8c69, 0.2));

            const hazeParticles = SceneFactory.scaleParticles(2000, 900);
            const hazePos = [];
            const hazeColors = [];
            const hazeGen = new SimplexNoise('titan-haze');
            const colHazeBase = new THREE.Color('#d68528');
            const colHazeTop = new THREE.Color('#ffaa44');

            for (let i = 0; i < hazeParticles; i++) {
                const r = 0.82;
                const theta = Math.random() * Math.PI * 2;
                const phi = Math.acos(2 * Math.random() - 1);
                const x = r * Math.sin(phi) * Math.cos(theta);
                const y = r * Math.sin(phi) * Math.sin(theta);
                const z = r * Math.cos(phi);
                hazePos.push(x, y, z);

                const n = hazeGen.noise3D(x * 1.5, y * 1.5, z * 1.5);
                const c = new THREE.Color().copy(colHazeBase).lerp(colHazeTop, (n + 1) / 2);
                hazeColors.push(c.r, c.g, c.b);
            }

            const hazeGeo = new THREE.BufferGeometry();
            hazeGeo.setAttribute('position', new THREE.Float32BufferAttribute(hazePos, 3));
            hazeGeo.setAttribute('color', new THREE.Float32BufferAttribute(hazeColors, 3));
            titanAtmoGroup.add(new THREE.Points(hazeGeo, new THREE.PointsMaterial({
                size: 0.045,
                vertexColors: true,
                transparent: true,
                opacity: 0.5
            })));
        }

        const moons = [];
        function createSaturnMoon(name, parentGroup, orbitRadius, speed, inclinationDeg, colorHex, size, isRetrograde = false, isDualColor = false) {
            const satOrbit = new THREE.Group();
            satOrbit.rotation.x = inclinationDeg * (Math.PI / 180);
            satOrbit.rotation.y = Math.random() * Math.PI * 2;
            parentGroup.add(satOrbit);

            satOrbit.add(SatelliteFactory.createOrbitLine(orbitRadius, colorHex, 0.15, 0.2, 0.2, 64));

            if (isDualColor) {
                const iapParticles = 64;
                const iPos = [];
                const iCol = [];
                const cDark = new THREE.Color('#111111');
                const cLite = new THREE.Color('#eeeeee');

                for (let i = 0; i < iapParticles; i++) {
                    const theta = Math.random() * Math.PI * 2;
                    const phi = Math.acos(2 * Math.random() - 1);
                    const r = size * 0.9;
                    const x = r * Math.sin(phi) * Math.cos(theta);
                    const y = r * Math.sin(phi) * Math.sin(theta);
                    const z = r * Math.cos(phi);
                    iPos.push(x, y, z);

                    const c = x > 0 ? cLite : cDark;
                    iCol.push(c.r, c.g, c.b);
                }

                const iGeo = new THREE.BufferGeometry();
                iGeo.setAttribute('position', new THREE.Float32BufferAttribute(iPos, 3));
                iGeo.setAttribute('color', new THREE.Float32BufferAttribute(iCol, 3));

                const mesh = new THREE.Points(iGeo, new THREE.PointsMaterial({
                    size: size * 0.8,
                    vertexColors: true
                }));
                mesh.position.set(orbitRadius, 0, 0);
                satOrbit.add(mesh);

                moons.push({
                    orbitGroup: satOrbit,
                    mesh,
                    speed,
                    radius: orbitRadius,
                    angle: 0,
                    isRetrograde,
                    isChaotic: false,
                    isTidalLocked: true
                });
            } else {
                const satMat = new THREE.PointsMaterial({ color: colorHex, size: size * 0.8 });
                const mesh = new THREE.Points(new THREE.SphereGeometry(size, 4, 4), satMat);
                mesh.position.set(orbitRadius, 0, 0);
                satOrbit.add(mesh);

                moons.push({
                    orbitGroup: satOrbit,
                    mesh,
                    speed,
                    radius: orbitRadius,
                    angle: 0,
                    isRetrograde,
                    isChaotic: name === 'Hyperion',
                    isTidalLocked: !isRetrograde && name !== 'Hyperion'
                });
            }
        }

        createGasGiant();
        createProceduralRings();
        createTitan();

        createSaturnMoon('Mimas', tiltGroup, 12.4, 0.009, 0.0, 0x8090a0, 0.08);
        createSaturnMoon('Enceladus', tiltGroup, 13.0, 0.0075, 0.0, 0xaaffff, 0.09);
        createSaturnMoon('Tethys', tiltGroup, 13.6, 0.006, 0.0, 0xe6e0c0, 0.10);
        createSaturnMoon('Dione', tiltGroup, 14.2, 0.005, 0.0, 0xc0c0e0, 0.10);
        createSaturnMoon('Rhea', tiltGroup, 14.8, 0.004, 0.0, 0xb0a090, 0.12);
        createSaturnMoon('Hyperion', tiltGroup, 17.6, 0.0025, 0.0, 0xcd853f, 0.09);
        createSaturnMoon('Iapetus', tiltGroup, 19.0, 0.0015, 15.47, 0xffffff, 0.13, false, true);
        createSaturnMoon('Phoebe', group, 20.5, -0.001, 20.0, 0x2f4f4f, 0.07, true);

        let time = 0;
        let lastOrbitUpdateMs = 0;
        const ORBIT_UPDATE_INTERVAL_MS = SceneFactory.resolveFrameInterval(16, {
            mediumMultiplier: 1.5,
            lowMultiplier: 2.0,
            maxMs: 33
        });
        return {
            spinGroup: planetSpinGroup,
            onFrame(now) {
                const nowMs = now || performance.now();
                time += 0.002;
                planetSpinGroup.rotation.y += 0.002;
                planetAtmoGroup.rotation.y += 0.0015;
                ringUniforms.uTime.value = time;

                if (nowMs - lastOrbitUpdateMs >= ORBIT_UPDATE_INTERVAL_MS) {
                    const frameScale = lastOrbitUpdateMs > 0
                        ? Math.min(4, (nowMs - lastOrbitUpdateMs) / (1000 / 60))
                        : 1;

                    titanAngle += 0.0005 * frameScale;
                    titanBodyGroup.position.x = titanOrbitRadius * Math.cos(titanAngle);
                    titanBodyGroup.position.z = titanOrbitRadius * Math.sin(titanAngle);
                    titanBodyGroup.rotation.y = titanAngle - Math.PI / 2;
                    titanAtmoGroup.rotation.y += 0.001 * frameScale;

                    for (let i = 0; i < moons.length; i++) {
                        const sat = moons[i];
                        sat.angle += sat.speed * frameScale;
                        sat.mesh.position.x = sat.radius * Math.cos(sat.angle);
                        sat.mesh.position.z = sat.radius * Math.sin(sat.angle);

                        if (sat.isChaotic) {
                            sat.mesh.rotation.x += 0.03 * frameScale;
                            sat.mesh.rotation.y += 0.05 * frameScale;
                        } else if (sat.isTidalLocked) {
                            sat.mesh.rotation.y = -sat.angle;
                        } else {
                            sat.mesh.rotation.y += 0.02 * frameScale;
                        }
                    }

                    lastOrbitUpdateMs = nowMs;
                }
            }
        };
    }
};

export default SaturnSkin.saturn;


