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
const UranusSkin = {
        uranus({ tiltGroup, helpers }) {
            const uranusSpinGroup = new THREE.Group();
            const ringGroup = new THREE.Group();
            const moonGroup = new THREE.Group();
            tiltGroup.add(uranusSpinGroup);
            tiltGroup.add(ringGroup);
            tiltGroup.add(moonGroup);

            function createUranusBody() {
                const particleCount = SceneFactory.scaleParticles(35000, 15000);
                const positions = [];
                const colors = [];
                const noiseGen = new SimplexNoise('uranus-base');

                const colBase = new THREE.Color('#a4d8e6');
                const colDeep = new THREE.Color('#4a9cb8');
                const colHigh = new THREE.Color('#e0ffff');

                for (let i = 0; i < particleCount; i++) {
                    const r = 5.0;
                    const theta = Math.random() * Math.PI * 2;
                    const phi = Math.acos(2 * Math.random() - 1);

                    const x = r * Math.sin(phi) * Math.cos(theta);
                    const y = r * Math.sin(phi) * Math.sin(theta);
                    const z = r * Math.cos(phi);
                    positions.push(x, y, z);

                    const lat = Math.abs(y / r);
                    const c = new THREE.Color().copy(colDeep).lerp(colBase, lat * 0.8 + 0.2);
                    if (lat > 0.8) {
                        c.lerp(colHigh, (lat - 0.8) * 3.0);
                    }
                    const bandNoise = noiseGen.noise3D(x, y * 4.0, z);
                    if (Math.abs(bandNoise) > 0.6) {
                        c.multiplyScalar(1.05);
                    }
                    colors.push(c.r, c.g, c.b);
                }

                const geo = new THREE.BufferGeometry();
                geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
                geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
                uranusSpinGroup.add(new THREE.Points(geo, new THREE.PointsMaterial({
                    size: 0.06,
                    vertexColors: true,
                    transparent: true,
                    opacity: 0.9
                })));

                const atmosPos = [];
                const atmosCol = [];
                for (let i = 0; i < 8000; i++) {
                    const r = 5.2;
                    const theta = Math.random() * Math.PI * 2;
                    const phi = Math.acos(2 * Math.random() - 1);
                    atmosPos.push(
                        r * Math.sin(phi) * Math.cos(theta),
                        r * Math.sin(phi) * Math.sin(theta),
                        r * Math.cos(phi)
                    );
                    atmosCol.push(0.4, 0.9, 1.0);
                }
                const atmosGeo = new THREE.BufferGeometry();
                atmosGeo.setAttribute('position', new THREE.Float32BufferAttribute(atmosPos, 3));
                atmosGeo.setAttribute('color', new THREE.Float32BufferAttribute(atmosCol, 3));
                uranusSpinGroup.add(new THREE.Points(atmosGeo, new THREE.PointsMaterial({
                    size: 0.08,
                    vertexColors: true,
                    transparent: true,
                    opacity: 0.15,
                    blending: THREE.AdditiveBlending
                })));

                helpers.createWireframe(uranusSpinGroup, {
                    radius: 5.1,
                    wSeg: 24,
                    hSeg: 24,
                    color: '#64dceb',
                    opacity: 0.05
                });
            }

            function createRings() {
                const ringDefs = [
                    { r: 6.9, width: 0.8, color: '#1a1a1a', density: 10000, spread: 0.08 },
                    { r: 9.0, width: 0.2, color: '#2a4f50', density: 5000, spread: 0.04 },
                    { r: 9.7, width: 0.3, color: '#40e0d0', density: 12000, spread: 0.02 },
                    { r: 10.3, width: 0.1, color: '#3a5f60', density: 4000, spread: 0.03 },
                    { r: 11.4, width: 0.8, color: '#2f4f4f', density: 8000, spread: 0.06 }
                ];

                const positions = [];
                const colors = [];
                for (const def of ringDefs) {
                    const base = new THREE.Color(def.color);
                    for (let i = 0; i < def.density; i++) {
                        const r = def.r + (Math.random() - 0.5) * def.width;
                        const angle = Math.random() * Math.PI * 2;
                        const y = (Math.random() - 0.5) * def.spread;
                        positions.push(r * Math.cos(angle), y, r * Math.sin(angle));
                        const c = base.clone().multiplyScalar((0.7 + Math.random() * 0.6) * 0.8);
                        colors.push(c.r, c.g, c.b);
                    }
                }

                const geo = new THREE.BufferGeometry();
                geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
                geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
                ringGroup.add(new THREE.Points(geo, new THREE.PointsMaterial({
                    size: 0.05,
                    vertexColors: true,
                    transparent: true,
                    opacity: 0.5,
                    sizeAttenuation: true,
                    blending: THREE.AdditiveBlending,
                    depthWrite: false
                })));
            }

            const moons = [];
            function createMoon(config) {
                const {
                    name,
                    radius,
                    speed,
                    size,
                    color,
                    type,
                    detail = 5.0,
                    inclination = 0,
                    isRetrograde = false
                } = config;

                const orbitGroup = new THREE.Group();
                if (inclination !== 0) {
                    orbitGroup.rotation.x = (Math.random() - 0.5) * inclination;
                    orbitGroup.rotation.z = (Math.random() - 0.5) * inclination;
                } else {
                    orbitGroup.rotation.x = (Math.random() - 0.5) * 0.04;
                }
                orbitGroup.rotation.y = Math.random() * Math.PI * 2;
                moonGroup.add(orbitGroup);

                orbitGroup.add(helpers.createOrbitLine({
                    radius,
                    color,
                    opacity: type === 'Major' ? 0.35 : 0.08,
                    dashSize: type === 'Major' ? 0.3 : 0.5,
                    gapSize: type === 'Major' ? 0.2 : 0.8,
                    points: type === 'Major' ? 128 : 64
                }));

                const moonMeshGroup = new THREE.Group();
                moonMeshGroup.position.set(radius, 0, 0);
                orbitGroup.add(moonMeshGroup);

                const baseColor = new THREE.Color(color);
                if (type === 'Major') {
                    helpers.createWireframe(moonMeshGroup, {
                        radius: size,
                        wSeg: 8,
                        hSeg: 8,
                        color,
                        opacity: 0.6
                    });

                    const pPos = [];
                    const pCol = [];
                    const noise = new SimplexNoise(name);
                    const darkColor = baseColor.clone().multiplyScalar(0.3);

                    for (let i = 0; i < 300; i++) {
                        const theta = Math.random() * Math.PI * 2;
                        const phi = Math.acos(2 * Math.random() - 1);
                        const r = size * 0.92;
                        const x = r * Math.sin(phi) * Math.cos(theta);
                        const y = r * Math.sin(phi) * Math.sin(theta);
                        const z = r * Math.cos(phi);
                        pPos.push(x, y, z);

                        const n = noise.noise3D(x * detail, y * detail, z * detail);
                        const c = new THREE.Color().copy(baseColor);
                        if (name === 'Miranda' && Math.abs(n) > 0.3) c.multiplyScalar(0.4);
                        else if (name === 'Ariel' && n > 0.2) c.addScalar(0.3);
                        else if (name === 'Umbriel') c.multiplyScalar(0.6);
                        if (n < -0.2) c.lerp(darkColor, 0.5);
                        pCol.push(c.r, c.g, c.b);
                    }

                    const cloudGeo = new THREE.BufferGeometry();
                    cloudGeo.setAttribute('position', new THREE.Float32BufferAttribute(pPos, 3));
                    cloudGeo.setAttribute('color', new THREE.Float32BufferAttribute(pCol, 3));
                    moonMeshGroup.add(new THREE.Points(cloudGeo, new THREE.PointsMaterial({
                        size: size * 0.45,
                        vertexColors: true
                    })));
                } else {
                    moonMeshGroup.add(new THREE.Mesh(
                        new THREE.IcosahedronGeometry(size, 0),
                        new THREE.MeshBasicMaterial({ color, wireframe: true, transparent: true, opacity: 0.5 })
                    ));
                }

                moons.push({
                    meshGroup: moonMeshGroup,
                    speed: isRetrograde ? -speed : speed,
                    radius,
                    angle: Math.random() * Math.PI * 2,
                    type
                });
            }

            createUranusBody();
            createRings();

            createMoon({ name: 'Bianca', radius: 7.5, speed: 0.018, size: 0.05, color: 0x447777, type: 'Minor' });
            createMoon({ name: 'Cressida', radius: 7.8, speed: 0.017, size: 0.06, color: 0x447777, type: 'Minor' });
            createMoon({ name: 'Puck', radius: 8.0, speed: 0.015, size: 0.08, color: 0x55aaaa, type: 'Minor' });
            createMoon({ name: 'Desdemona', radius: 8.1, speed: 0.016, size: 0.05, color: 0x447777, type: 'Minor' });
            createMoon({ name: 'Juliet', radius: 8.4, speed: 0.015, size: 0.06, color: 0x447777, type: 'Minor' });
            createMoon({ name: 'Portia', radius: 8.7, speed: 0.014, size: 0.08, color: 0x559999, type: 'Minor' });
            createMoon({ name: 'Cordelia', radius: 9.35, speed: 0.013, size: 0.04, color: 0x558888, type: 'Minor' });
            createMoon({ name: 'Ophelia', radius: 10.05, speed: 0.012, size: 0.04, color: 0x558888, type: 'Minor' });
            createMoon({ name: 'Miranda', radius: 10.6, speed: 0.008, size: 0.22, color: 0xcccccc, type: 'Major', detail: 10.0 });
            createMoon({ name: 'Ariel', radius: 12.2, speed: 0.006, size: 0.28, color: 0xe0ffff, type: 'Major', detail: 5.0 });
            createMoon({ name: 'Umbriel', radius: 14.0, speed: 0.005, size: 0.28, color: 0x666666, type: 'Major', detail: 3.0 });
            createMoon({ name: 'Titania', radius: 16.2, speed: 0.004, size: 0.38, color: 0xe0d0b0, type: 'Major', detail: 6.0 });
            createMoon({ name: 'Oberon', radius: 19.0, speed: 0.003, size: 0.35, color: 0xa08080, type: 'Major', detail: 8.0 });
            createMoon({ name: 'Caliban', radius: 23.0, speed: 0.0008, size: 0.06, color: 0xaa5555, type: 'Minor', inclination: 0.8, isRetrograde: true });
            createMoon({ name: 'Sycorax', radius: 27.0, speed: 0.0005, size: 0.08, color: 0xcc6666, type: 'Minor', inclination: 0.9, isRetrograde: true });
            createMoon({ name: 'Setebos', radius: 31.0, speed: 0.0003, size: 0.05, color: 0x888888, type: 'Minor', inclination: 0.6, isRetrograde: true });

            return {
                spinGroup: uranusSpinGroup,
                onFrame() {
                    uranusSpinGroup.rotation.y -= 0.004;
                    ringGroup.rotation.y += 0.0005;
                    for (const moon of moons) {
                        moon.angle += moon.speed;
                        moon.meshGroup.position.x = moon.radius * Math.cos(moon.angle);
                        moon.meshGroup.position.z = moon.radius * Math.sin(moon.angle);
                        if (moon.type === 'Major') {
                            moon.meshGroup.rotation.y += 0.01;
                        } else {
                            moon.meshGroup.rotation.x += 0.02;
                            moon.meshGroup.rotation.y += 0.02;
                        }
                    }
                }
            };
        },
};

export default UranusSkin.uranus;


