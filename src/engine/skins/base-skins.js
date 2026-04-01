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

const PlanetSkins = {
    mercury({ manifest, tiltGroup, helpers }) {
        const surfaceGroup = new THREE.Group();
        const tailGroup = new THREE.Group();
        tiltGroup.add(surfaceGroup);
        tiltGroup.add(tailGroup);

        const colBase = new THREE.Color('#999999');
        const colDark = new THREE.Color('#555555');
        const colLight = new THREE.Color('#cccccc');
        const tmpColor = new THREE.Color();

        helpers.createPointSphereLayer(surfaceGroup, {
            radius: manifest.surface.radius,
            particleCount: manifest.surface.particleCount,
            minCount: manifest.surface.minCount,
            size: manifest.surface.pointSize,
            opacity: manifest.surface.opacity,
            seed: manifest.surface.seed,
            pointTransform({ x, y, z, noise, radius }) {
                const nBase = noise.noise3D(x * 0.4, y * 0.4, z * 0.4);
                let nCrater = Math.abs(noise.noise3D(x * 2.0, y * 2.0, z * 2.0));
                nCrater = 1.0 - Math.pow(nCrater, 1.2);
                const offset = nBase * 0.06 - nCrater * 0.08;
                const scale = (radius + offset) / radius;
                return {
                    x: x * scale,
                    y: y * scale,
                    z: z * scale,
                    meta: { nBase, nCrater }
                };
            },
            colorTransform({ meta }) {
                if (meta.nCrater > 0.6) {
                    tmpColor.copy(colDark).multiplyScalar(0.8);
                } else if (meta.nBase > 0.2) {
                    tmpColor.copy(colLight).lerp(colBase, 0.3);
                } else {
                    tmpColor.copy(colBase);
                }
                return tmpColor.clone().multiplyScalar(0.9 + Math.random() * 0.2);
            }
        });

        helpers.createWireframe(surfaceGroup, manifest.wireframe);
        const tail = helpers.createSodiumTail(tailGroup, manifest.tail);

        return {
            spinGroup: surfaceGroup,
            onFrame() {
                surfaceGroup.rotation.y += manifest.rotation.surfaceY;
                tail.update();
            }
        };
    },

    venus({ manifest, tiltGroup, helpers }) {
        const surfaceGroup = new THREE.Group();
        const cloudGroup = new THREE.Group();
        tiltGroup.add(surfaceGroup);
        tiltGroup.add(cloudGroup);

        const colBase = new THREE.Color('#8b1a1a');
        const colHigh = new THREE.Color('#d9531e');
        const colPeak = new THREE.Color('#ffe0a0');
        const tmpColor = new THREE.Color();

        helpers.createPointSphereLayer(surfaceGroup, {
            radius: manifest.surface.radius,
            particleCount: manifest.surface.particleCount,
            minCount: manifest.surface.minCount,
            size: manifest.surface.pointSize,
            opacity: manifest.surface.opacity,
            seed: manifest.surface.seed,
            pointTransform({ x, y, z, noise, radius }) {
                let nChaos = 0;
                nChaos += noise.noise3D(x * 1.5, y * 1.5, z * 1.5) * 0.8;
                nChaos += noise.noise3D(x * 4.0, y * 4.0, z * 4.0) * 0.2;
                const heightMod = noise.noise3D(x * 0.2, y * 0.2, z * 0.2) * 0.005;
                const scale = (radius + heightMod) / radius;
                return {
                    x: x * scale,
                    y: y * scale,
                    z: z * scale,
                    meta: { nChaos }
                };
            },
            colorTransform({ meta }) {
                const val = (meta.nChaos + 1) / 2;
                if (val < 0.5) {
                    tmpColor.copy(colBase).lerp(colHigh, val * 2.0);
                } else {
                    tmpColor.copy(colHigh).lerp(colPeak, (val - 0.5) * 2.0);
                }
                return tmpColor.clone().multiplyScalar(0.9 + Math.random() * 0.2);
            }
        });

        const baseCloudColor = new THREE.Color(manifest.clouds.baseColor);
        const cloudFlowNoise = new SimplexNoise(manifest.clouds.flowSeed);

        const cloudLayer = helpers.createPointSphereLayer(cloudGroup, {
            radius: manifest.clouds.radius,
            spread: manifest.clouds.spread,
            particleCount: manifest.clouds.particleCount,
            minCount: manifest.clouds.minCount,
            size: manifest.clouds.pointSize,
            opacity: manifest.clouds.opacity,
            seed: manifest.clouds.seed,
            colorTransform() {
                return baseCloudColor.clone().multiplyScalar(0.9 + Math.random() * 0.2);
            }
        });
        const cloudColorAttr = cloudLayer.geometry.getAttribute('color');
        if (cloudColorAttr) {
            cloudColorAttr.setUsage(THREE.DynamicDrawUsage);
        }

        helpers.createWireframe(tiltGroup, manifest.wireframe);
        let lastCloudColorUpdateMs = 0;
        const CLOUD_COLOR_UPDATE_INTERVAL_MS = 33;

        return {
            spinGroup: cloudGroup,
            onFrame(now) {
                const nowMs = now || performance.now();
                surfaceGroup.rotation.y += manifest.rotation.surfaceY;
                cloudGroup.rotation.y += manifest.rotation.cloudsY;

                if (nowMs - lastCloudColorUpdateMs < CLOUD_COLOR_UPDATE_INTERVAL_MS) {
                    return;
                }

                const time = nowMs * 0.00005;
                const positions = cloudLayer.geometry.attributes.position.array;
                const colors = cloudLayer.geometry.attributes.color.array;

                for (let i = 0; i < positions.length; i += 3) {
                    const x = positions[i];
                    const y = positions[i + 1];
                    const z = positions[i + 2];
                    const flowNoise = cloudFlowNoise.noise3D(
                        x * 0.2 + time,
                        y * 0.2 + time,
                        z * 0.2 + time
                    );
                    const brightness = 1.0 + flowNoise * 0.25;
                    colors[i] = baseCloudColor.r * brightness;
                    colors[i + 1] = baseCloudColor.g * brightness;
                    colors[i + 2] = baseCloudColor.b * brightness;
                }

                cloudLayer.geometry.attributes.color.needsUpdate = true;
                lastCloudColorUpdateMs = nowMs;
            }
        };
    },

    earth({ manifest, group, tiltGroup, degToRad, helpers }) {
        const surfaceGroup = new THREE.Group();
        const cloudGroup = new THREE.Group();
        const leoGroup = new THREE.Group();
        tiltGroup.add(surfaceGroup);
        tiltGroup.add(cloudGroup);
        tiltGroup.add(leoGroup);

        const colLandBase = new THREE.Color('#3e6b48');
        const colLandHigh = new THREE.Color('#9abf8a');
        const colPeak = new THREE.Color('#ffffff');
        const tmpColor = new THREE.Color();

        helpers.createPointSphereLayer(surfaceGroup, {
            radius: manifest.surface.radius,
            particleCount: manifest.surface.particleCount,
            minCount: manifest.surface.minCount,
            size: manifest.surface.pointSize,
            opacity: manifest.surface.opacity,
            seed: manifest.surface.seed,
            pointTransform({ x, y, z, noise, radius }) {
                let n = 0;
                n += noise.noise3D(x * 0.15, y * 0.15, z * 0.15) * 1.2;
                n += noise.noise3D(x * 0.6, y * 0.6, z * 0.6) * 0.25;
                if (n <= 0.1) {
                    return { x, y, z, meta: { keep: false, n: 0 } };
                }
                const h = (n - 0.1) * 1.2;
                const rMod = radius + Math.max(0, h) * 0.06;
                const scale = rMod / radius;
                return { x: x * scale, y: y * scale, z: z * scale, meta: { keep: true, h } };
            },
            filter({ meta }) {
                return Boolean(meta && meta.keep);
            },
            colorTransform({ meta }) {
                if (meta.h < 0.5) {
                    tmpColor.copy(colLandBase).lerp(colLandHigh, meta.h / 0.5);
                } else {
                    tmpColor.copy(colLandHigh).lerp(colPeak, Math.min(1, (meta.h - 0.5) * 2.0));
                }
                return tmpColor.clone();
            }
        });

        helpers.createWireframe(surfaceGroup, manifest.wireframe);

        helpers.createPointSphereLayer(cloudGroup, {
            radius: manifest.clouds.radius,
            spread: manifest.clouds.spread,
            particleCount: manifest.clouds.particleCount,
            minCount: manifest.clouds.minCount,
            size: manifest.clouds.pointSize,
            opacity: manifest.clouds.opacity,
            seed: manifest.clouds.seed,
            filter({ x, y, z, noise }) {
                let n = noise.noise3D(x * 0.15, y * 0.1, z * 0.15);
                n += 0.4 * noise.noise3D(x * 0.8, y * 0.8, z * 0.8);
                return n > 0.3;
            },
            colorTransform() {
                return new THREE.Color(manifest.clouds.color);
            }
        });

        const leoSats = [];
        for (const cfg of manifest.leoSatellites) {
            const orbitContainer = new THREE.Group();
            orbitContainer.rotation.z = cfg.inclination;
            leoGroup.add(orbitContainer);
            orbitContainer.add(helpers.createOrbitLine({
                radius: cfg.radius,
                color: cfg.color,
                opacity: 0.15,
                dashSize: 0.3,
                gapSize: 0.3,
                points: 64
            }));
            const mesh = new THREE.Mesh(
                new THREE.BoxGeometry(0.1, 0.05, 0.05),
                new THREE.MeshBasicMaterial({ color: cfg.color })
            );
            orbitContainer.add(mesh);
            leoSats.push({
                mesh,
                radius: cfg.radius,
                speed: cfg.speed,
                angle: Math.random() * Math.PI * 2
            });
        }

        const moonSystemGroup = new THREE.Group();
        moonSystemGroup.rotation.z = degToRad(manifest.moon.orbitTiltZ);
        group.add(moonSystemGroup);

        moonSystemGroup.add(helpers.createOrbitLine({
            radius: manifest.moon.orbitRadius,
            color: 0xaaaaaa,
            opacity: 0.08,
            dashSize: 0.5,
            gapSize: 0.5
        }));

        const moonBodyGroup = new THREE.Group();
        moonSystemGroup.add(moonBodyGroup);

        const colMaria = new THREE.Color('#1f242b');
        const colHigh = new THREE.Color('#e6e8eb');
        const colRegolith = new THREE.Color('#7a7e85');

        helpers.createPointSphereLayer(moonBodyGroup, {
            radius: manifest.moon.radius,
            particleCount: manifest.moon.particleCount,
            minCount: manifest.moon.minCount,
            size: manifest.moon.pointSize,
            opacity: 1.0,
            seed: manifest.moon.seed,
            colorTransform({ x, y, z, noise }) {
                const n = noise.noise3D(x * 2.5, y * 2.5, z * 2.5);
                const nDetail = noise.noise3D(x * 6.0, y * 6.0, z * 6.0) * 0.3;
                const val = (n + nDetail + 1) / 2;
                if (val < 0.45) {
                    return colMaria.clone().lerp(colRegolith, val / 0.45);
                }
                return colRegolith.clone().lerp(colHigh, (val - 0.45) / 0.55);
            }
        });
        helpers.createWireframe(moonBodyGroup, manifest.moon.wireframe);

        let moonAngle = 0;
        return {
            spinGroup: surfaceGroup,
            onFrame() {
                surfaceGroup.rotation.y += manifest.rotation.surfaceY;
                cloudGroup.rotation.y += manifest.rotation.cloudsY;

                for (const sat of leoSats) {
                    sat.angle += sat.speed;
                    sat.mesh.position.x = sat.radius * Math.cos(sat.angle);
                    sat.mesh.position.z = sat.radius * Math.sin(sat.angle);
                    sat.mesh.rotation.y += 0.02;
                    sat.mesh.rotation.z = -sat.angle;
                }

                moonAngle += manifest.rotation.moonOrbit;
                moonBodyGroup.position.x = manifest.moon.orbitRadius * Math.cos(moonAngle);
                moonBodyGroup.position.z = manifest.moon.orbitRadius * Math.sin(moonAngle);
                moonBodyGroup.rotation.y = moonAngle;
            }
        };
    },

    mars({ manifest, tiltGroup, helpers }) {
        const surfaceGroup = new THREE.Group();
        const atmosphereGroup = new THREE.Group();
        const moonGroup = new THREE.Group();
        tiltGroup.add(surfaceGroup);
        tiltGroup.add(atmosphereGroup);
        tiltGroup.add(moonGroup);

        const colBase = new THREE.Color('#94544d');
        const colDark = new THREE.Color('#6b433c');
        const colLight = new THREE.Color('#d98c6b');
        const tmpColor = new THREE.Color();

        helpers.createPointSphereLayer(surfaceGroup, {
            radius: manifest.surface.radius,
            particleCount: manifest.surface.particleCount,
            minCount: manifest.surface.minCount,
            size: manifest.surface.pointSize,
            opacity: manifest.surface.opacity,
            seed: manifest.surface.seed,
            pointTransform({ x, y, z, noise, radius }) {
                const nBase = noise.noise3D(x * 0.3, y * 0.3, z * 0.3);
                const nDetail = noise.noise3D(x * 1.5, y * 1.5, z * 1.5);
                const nCrater = Math.abs(noise.noise3D(x * 2.5, y * 2.5, z * 2.5));
                const canyonFactor = (x > 0 && y < 0.5 && y > -0.5) ? Math.abs(z / radius) : 0;
                const heightMod = nBase * 0.04 + nDetail * 0.02 - nCrater * 0.05 - canyonFactor * 0.03;
                const scale = (radius + heightMod) / radius;
                return {
                    x: x * scale,
                    y: y * scale,
                    z: z * scale,
                    meta: { nBase, nCrater, canyonFactor }
                };
            },
            colorTransform({ meta }) {
                const val = (meta.nBase + 1) / 2;
                if (meta.nCrater > 0.7) {
                    tmpColor.copy(colDark);
                } else if (val > 0.6 || meta.canyonFactor > 0.1) {
                    tmpColor.copy(colLight).lerp(colBase, 0.3);
                } else {
                    tmpColor.copy(colBase);
                }
                return tmpColor.clone().multiplyScalar(0.9 + Math.random() * 0.2);
            }
        });

        helpers.createWireframe(surfaceGroup, manifest.wireframe);

        const atmosphereColor = new THREE.Color(manifest.atmosphere.color);
        helpers.createPointSphereLayer(atmosphereGroup, {
            radius: manifest.atmosphere.radius,
            spread: manifest.atmosphere.spread,
            particleCount: manifest.atmosphere.particleCount,
            minCount: manifest.atmosphere.minCount,
            size: manifest.atmosphere.pointSize,
            opacity: manifest.atmosphere.opacity,
            seed: 'mars-atmosphere',
            colorTransform() {
                return atmosphereColor.clone().multiplyScalar(0.5 + Math.random() * 0.5);
            }
        });

        const moonsData = [];
        for (const cfg of manifest.moons) {
            const orbitContainer = new THREE.Group();
            orbitContainer.rotation.x = Math.random() * 0.05;
            orbitContainer.rotation.y = Math.random() * Math.PI * 2;
            moonGroup.add(orbitContainer);

            orbitContainer.add(helpers.createOrbitLine({
                radius: cfg.radius,
                color: cfg.color,
                opacity: 0.15,
                dashSize: cfg.name === 'Phobos' ? 0.5 : 1.0,
                gapSize: cfg.name === 'Phobos' ? 0.3 : 0.5
            }));

            const moonBody = new THREE.Group();
            moonBody.position.set(cfg.radius, 0, 0);
            orbitContainer.add(moonBody);

            const moonBase = new THREE.Color(cfg.color);
            const moonDark = moonBase.clone().multiplyScalar(0.4);
            const moonNoise = new SimplexNoise(`mars-moon-${cfg.name}`);
            const mPos = [];
            const mCol = [];

            for (let i = 0; i < cfg.particleCount; i++) {
                const theta = Math.random() * Math.PI * 2;
                const phi = Math.acos(2 * Math.random() - 1);
                let x = Math.sin(phi) * Math.cos(theta);
                let y = Math.sin(phi) * Math.sin(theta);
                let z = Math.cos(phi);
                const n = moonNoise.noise3D(x * 2.0, y * 2.0, z * 2.0);
                const rMod = 1.0 + n * 0.15;
                x *= rMod * cfg.scale.x * cfg.baseSize;
                y *= rMod * cfg.scale.y * cfg.baseSize;
                z *= rMod * cfg.scale.z * cfg.baseSize;
                mPos.push(x, y, z);

                const c = n < -0.2 ? moonDark.clone() : moonBase.clone();
                c.multiplyScalar(0.9 + Math.random() * 0.2);
                mCol.push(c.r, c.g, c.b);
            }

            const moonGeo = new THREE.BufferGeometry();
            moonGeo.setAttribute('position', new THREE.Float32BufferAttribute(mPos, 3));
            moonGeo.setAttribute('color', new THREE.Float32BufferAttribute(mCol, 3));
            moonBody.add(new THREE.Points(moonGeo, new THREE.PointsMaterial({
                size: 0.035,
                vertexColors: true,
                transparent: true,
                opacity: 1.0
            })));

            const wireGeoRaw = new THREE.IcosahedronGeometry(1.0, 1);
            wireGeoRaw.scale(
                cfg.scale.x * cfg.baseSize * 1.05,
                cfg.scale.y * cfg.baseSize * 1.05,
                cfg.scale.z * cfg.baseSize * 1.05
            );
            const moonWireframeGeo = new THREE.WireframeGeometry(wireGeoRaw);
            wireGeoRaw.dispose();
            moonBody.add(SceneFactory.createWireframeFromGeometry(moonWireframeGeo, cfg.color, 0.08));

            moonsData.push({
                mesh: moonBody,
                speed: cfg.speed,
                radius: cfg.radius,
                angle: Math.random() * Math.PI * 2,
                isPhobos: cfg.name === 'Phobos'
            });
        }

        return {
            spinGroup: surfaceGroup,
            onFrame() {
                surfaceGroup.rotation.y += manifest.rotation.surfaceY;
                atmosphereGroup.rotation.y += manifest.rotation.atmosphereY;

                for (const moon of moonsData) {
                    moon.angle += moon.speed;
                    moon.mesh.position.x = moon.radius * Math.cos(moon.angle);
                    moon.mesh.position.z = moon.radius * Math.sin(moon.angle);
                    if (moon.isPhobos) {
                        moon.mesh.rotation.z -= 0.01;
                        moon.mesh.rotation.y += 0.005;
                    } else {
                        moon.mesh.rotation.y += 0.002;
                        moon.mesh.rotation.x += 0.003;
                    }
                }
            }
        };
    },

};

export default PlanetSkins;


