/**
 * NASA-Punk Satellite Factory
 * Shared moon/satellite creation and orbit utilities.
 */
import {
    BufferGeometry,
    EllipseCurve,
    Line,
    LineDashedMaterial,
    Group,
    Color,
    Float32BufferAttribute,
    Points,
    PointsMaterial,
    Mesh,
    IcosahedronGeometry,
    MeshBasicMaterial
} from 'three';
import SimplexNoise from '../lib/SimplexNoise.js';
import SceneFactory from './SceneFactory.js';

const SatelliteFactory = {

    createOrbitLine(radius, color, opacity, dashSize, gapSize, points = 128) {
        const geo = new BufferGeometry().setFromPoints(
            new EllipseCurve(0, 0, radius, radius, 0, 2 * Math.PI).getPoints(points)
        );
        const line = new Line(geo, new LineDashedMaterial({
            color, transparent: true, opacity, dashSize, gapSize
        }));
        line.computeLineDistances();
        line.rotation.x = Math.PI / 2;
        return line;
    },

    createMoon(config, parentGroup) {
        const {
            name,
            radius: orbitRadius,
            speed,
            size,
            color,
            type = 'Minor',
            detail = 5.0,
            inclination,
            isRetrograde = false,
            orbitOpacity,
            dashSize = 0.3,
            gapSize = 0.2,
            orbitPoints,
            particleCount = 200,
            particleSize = 0.05,
            wireOpacity = 0.4,
            colorFn
        } = config;

        // 1. Orbit container
        const satOrbit = new Group();
        if (inclination != null && inclination !== 0) {
            satOrbit.rotation.x = (Math.random() - 0.5) * inclination;
            satOrbit.rotation.z = (Math.random() - 0.5) * inclination;
        } else {
            satOrbit.rotation.x = (Math.random() - 0.5) * (type === 'Major' ? 0.02 : 0.2);
        }
        satOrbit.rotation.y = Math.random() * Math.PI * 2;
        parentGroup.add(satOrbit);

        // 2. Orbit line
        const pts = orbitPoints || (type === 'Major' ? 128 : 64);
        const line = this.createOrbitLine(
            orbitRadius, color,
            orbitOpacity ?? (type === 'Major' ? 0.25 : 0.08),
            dashSize, gapSize, pts
        );
        satOrbit.add(line);

        // 3. Moon body
        const moonMeshGroup = new Group();
        moonMeshGroup.position.set(orbitRadius, 0, 0);
        satOrbit.add(moonMeshGroup);

        if (type === 'Major') {
            // Wireframe shell
            moonMeshGroup.add(SceneFactory.createWireframe(size, 8, 8, color, wireOpacity));

            // Point cloud
            const pPos = [];
            const pCol = [];
            const mNoise = new SimplexNoise(name);
            const baseColor = new Color(color);
            const darkColor = baseColor.clone().multiplyScalar(0.5);

            for (let i = 0; i < particleCount; i++) {
                const theta = Math.random() * Math.PI * 2;
                const phi = Math.acos(2 * Math.random() - 1);
                const r = size * 0.95;
                const x = r * Math.sin(phi) * Math.cos(theta);
                const y = r * Math.sin(phi) * Math.sin(theta);
                const z = r * Math.cos(phi);
                pPos.push(x, y, z);

                const n = mNoise.noise3D(x * detail, y * detail, z * detail);
                let c;
                if (colorFn) {
                    c = colorFn(n, x, y, z, name, baseColor, darkColor);
                } else {
                    c = baseColor.clone();
                    if (n < 0) c.lerp(darkColor, -n);
                }
                pCol.push(c.r, c.g, c.b);
            }

            const mGeo = new BufferGeometry();
            mGeo.setAttribute('position', new Float32BufferAttribute(pPos, 3));
            mGeo.setAttribute('color', new Float32BufferAttribute(pCol, 3));
            moonMeshGroup.add(new Points(mGeo, new PointsMaterial({
                size: particleSize,
                vertexColors: true
            })));
        } else {
            // Minor: simple wireframe icosahedron
            moonMeshGroup.add(new Mesh(
                new IcosahedronGeometry(size, 0),
                new MeshBasicMaterial({ color, wireframe: true, transparent: true, opacity: 0.5 })
            ));
        }

        return {
            group: satOrbit,
            meshGroup: moonMeshGroup,
            speed: isRetrograde ? -speed : speed,
            radius: orbitRadius,
            angle: Math.random() * Math.PI * 2,
            type,
            name
        };
    },

    animateMoons(moonsData) {
        for (let i = 0; i < moonsData.length; i++) {
            const sat = moonsData[i];
            sat.angle += sat.speed;
            sat.meshGroup.position.x = sat.radius * Math.cos(sat.angle);
            sat.meshGroup.position.z = sat.radius * Math.sin(sat.angle);

            if (sat.type === 'Major') {
                sat.meshGroup.rotation.y += 0.01;
            } else {
                sat.meshGroup.rotation.x += 0.02;
                sat.meshGroup.rotation.y += 0.02;
            }
        }
    }
};

export default SatelliteFactory;
