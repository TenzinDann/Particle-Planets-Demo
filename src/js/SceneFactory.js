/**
 * NASA-Punk Scene Factory
 * Shared scene initialization and utilities for all planet views.
 */
import {
    Scene,
    PerspectiveCamera,
    WebGLRenderer,
    Group,
    SphereGeometry,
    WireframeGeometry,
    LineBasicMaterial,
    LineSegments
} from 'three';
import TopoBackground from './topo-background.js';
import {
    InteractionState,
    initInteraction,
    updateInteraction,
    destroyInteraction
} from './interaction-core.js';

const QUALITY_PRESETS = {
    low: {
        tier: 'low',
        particleScale: 0.55,
        segmentScale: 0.7,
        maxPixelRatio: 1.25
    },
    medium: {
        tier: 'medium',
        particleScale: 0.8,
        segmentScale: 0.85,
        maxPixelRatio: 1.6
    },
    high: {
        tier: 'high',
        particleScale: 1.0,
        segmentScale: 1.0,
        maxPixelRatio: 2.0
    }
};

let qualityCache = null;
let activeLoopController = null;
const WIREFRAME_OPACITY_OVERRIDE = resolveWireframeOpacityOverride();
const WIREFRAME_DYNAMIC_OPACITY_ENABLED = WIREFRAME_OPACITY_OVERRIDE > 0;

function resolveWireframeOpacityOverride() {
    const DEFAULT_OVERRIDE = 0;
    const raw = import.meta.env?.VITE_WIREFRAME_OPACITY_OVERRIDE;
    if (raw === undefined || raw === null || raw === '') {
        return DEFAULT_OVERRIDE;
    }

    const parsed = Number(raw);
    if (!Number.isFinite(parsed)) {
        console.warn('[SceneFactory] Invalid VITE_WIREFRAME_OPACITY_OVERRIDE, using default.');
        return DEFAULT_OVERRIDE;
    }

    return Math.max(0, Math.min(1, parsed));
}

function safelyRun(label, fn) {
    if (typeof fn !== 'function') {
        return;
    }
    try {
        fn();
    } catch (err) {
        console.warn(`[SceneFactory] ${label} failed:`, err);
    }
}

function disposeMaterial(material) {
    if (!material) {
        return;
    }

    for (const key in material) {
        const value = material[key];
        if (value && value.isTexture && typeof value.dispose === 'function') {
            value.dispose();
        }
    }

    if (typeof material.dispose === 'function') {
        material.dispose();
    }
}

function disposeSceneGraph(scene) {
    if (!scene || typeof scene.traverse !== 'function') {
        return;
    }

    scene.traverse((obj) => {
        if (obj.geometry && typeof obj.geometry.dispose === 'function') {
            obj.geometry.dispose();
        }

        if (obj.material) {
            if (Array.isArray(obj.material)) {
                obj.material.forEach(disposeMaterial);
            } else {
                disposeMaterial(obj.material);
            }
        }
    });
}

function clamp01(value) {
    return Math.max(0, Math.min(1, value));
}

function collectWireframeOpacityEntries(root) {
    if (!root || typeof root.traverse !== 'function') {
        return [];
    }

    const entries = [];
    const seen = new Set();

    root.traverse((obj) => {
        if (!obj.userData || obj.userData.isPlanetWireframe !== true) {
            return;
        }

        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const mat of mats) {
            if (!mat || seen.has(mat)) {
                continue;
            }
            seen.add(mat);

            const baseOpacity = typeof mat.userData?.wireframeBaseOpacity === 'number'
                ? mat.userData.wireframeBaseOpacity
                : (typeof mat.opacity === 'number' ? mat.opacity : 1);
            entries.push({ object: obj, material: mat, baseOpacity });
        }
    });

    return entries;
}

function tagWireframeMaterial(material, baseOpacity) {
    if (!material) {
        return;
    }
    material.userData = {
        ...(material.userData || {}),
        wireframeBaseOpacity: baseOpacity
    };
}

function tagPlanetWireframeObject(mesh) {
    if (!mesh) {
        return;
    }
    mesh.userData = {
        ...(mesh.userData || {}),
        isPlanetWireframe: true
    };
}

function resolveWireframeOpacityScale(cameraZ, initialZoom) {
    if (!Number.isFinite(cameraZ) || !Number.isFinite(initialZoom) || initialZoom <= 0) {
        return 1;
    }

    // Fade only when zooming out (planet appears smaller).
    const ratio = cameraZ / initialZoom;
    const fadeStart = 1.03;
    const fadeEnd = 1.32;
    if (ratio <= fadeStart) {
        return 1;
    }
    if (ratio >= fadeEnd) {
        return 0;
    }

    const t = clamp01((ratio - fadeStart) / (fadeEnd - fadeStart));
    return Math.pow(1 - t, 2);
}

function applyWireframeOpacity(entries, scale) {
    if (!entries || entries.length === 0) {
        return;
    }

    const shouldHide = scale <= 0.01;

    for (const entry of entries) {
        if (entry.object && entry.object.visible === shouldHide) {
            entry.object.visible = !shouldHide;
        }
        if (shouldHide) {
            if (entry.material.opacity !== 0) {
                entry.material.opacity = 0;
            }
            continue;
        }

        const nextOpacity = entry.baseOpacity * scale;
        if (Math.abs(entry.material.opacity - nextOpacity) > 0.001) {
            entry.material.opacity = nextOpacity;
        }
    }
}

function detectQualityProfile() {
    const cores = navigator.hardwareConcurrency || 4;
    const memory = navigator.deviceMemory || 4;
    const isSmallScreen = window.matchMedia('(max-width: 980px)').matches;
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const devicePixelRatio = window.devicePixelRatio || 1;

    let profile;
    if (prefersReducedMotion || isSmallScreen || cores <= 4 || memory <= 4 || devicePixelRatio >= 3) {
        profile = QUALITY_PRESETS.low;
    } else if (cores <= 8 || memory <= 8) {
        profile = QUALITY_PRESETS.medium;
    } else {
        profile = QUALITY_PRESETS.high;
    }

    return profile;
}

const SceneFactory = {
    getQualityProfile() {
        if (!qualityCache) {
            qualityCache = detectQualityProfile();
        }
        return qualityCache;
    },

    scaleParticles(baseCount, minCount = 1000) {
        const profile = this.getQualityProfile();
        return Math.max(minCount, Math.round(baseCount * profile.particleScale));
    },

    scaleSegments(baseSegments, minSegments = 8) {
        const profile = this.getQualityProfile();
        return Math.max(minSegments, Math.round(baseSegments * profile.segmentScale));
    },

    resolveFrameInterval(baseMs, options = {}) {
        const safeBaseMs = Number.isFinite(baseMs) && baseMs > 0 ? baseMs : 16;
        const profile = this.getQualityProfile();
        const mediumMultiplier = Number.isFinite(options.mediumMultiplier) && options.mediumMultiplier > 1
            ? options.mediumMultiplier
            : 1.25;
        const lowMultiplier = Number.isFinite(options.lowMultiplier) && options.lowMultiplier > 1
            ? options.lowMultiplier
            : 1.5;
        const maxMs = Number.isFinite(options.maxMs) && options.maxMs > 0
            ? options.maxMs
            : Number.POSITIVE_INFINITY;

        let interval = safeBaseMs;
        if (profile.tier === 'medium') {
            interval = safeBaseMs * mediumMultiplier;
        } else if (profile.tier === 'low') {
            interval = safeBaseMs * lowMultiplier;
        }

        interval = Math.min(interval, maxMs);
        return Math.max(safeBaseMs, Math.round(interval));
    },

    create(initialZoom) {
        const quality = this.getQualityProfile();
        const scene = new Scene();
        const camera = new PerspectiveCamera(
            35, window.innerWidth / window.innerHeight, 0.1, 1000
        );
        camera.position.z = initialZoom;

        const renderer = new WebGLRenderer({ antialias: true, alpha: true });
        renderer.setSize(window.innerWidth, window.innerHeight);
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, quality.maxPixelRatio));
        const canvasContainer = document.getElementById('canvas-container');
        if (canvasContainer) {
            canvasContainer.appendChild(renderer.domElement);
        } else {
            console.warn('[SceneFactory] #canvas-container not found, renderer was not mounted');
        }

        const group = new Group();
        scene.add(group);

        return { scene, camera, renderer, group, INITIAL_ZOOM: initialZoom, quality };
    },

    createTiltGroup(parent, rotZ_deg, rotX_deg = 0) {
        const g = new Group();
        g.rotation.z = rotZ_deg * (Math.PI / 180);
        if (rotX_deg !== 0) {
            g.rotation.x = rotX_deg * (Math.PI / 180);
        }
        parent.add(g);
        return g;
    },

    createWireframe(radius, wSeg, hSeg, color, opacity) {
        const sphereGeo = new SphereGeometry(radius, wSeg, hSeg);
        const geo = new WireframeGeometry(sphereGeo);
        sphereGeo.dispose();
        return this.createWireframeFromGeometry(geo, color, opacity);
    },

    createWireframeFromGeometry(geometry, color, opacity) {
        const geo = geometry;
        const resolvedOpacity = WIREFRAME_OPACITY_OVERRIDE;
        const mat = new LineBasicMaterial({ color, transparent: true, opacity: resolvedOpacity });
        tagWireframeMaterial(mat, resolvedOpacity);
        const mesh = new LineSegments(geo, mat);
        tagPlanetWireframeObject(mesh);
        if (resolvedOpacity <= 0) {
            mesh.visible = false;
        }
        return mesh;
    },

    startLoop(ctx, opts) {
        const { group, camera, renderer, scene, INITIAL_ZOOM, quality } = ctx;
        const {
            spinGroup,
            targetRotX = 0,
            targetRotY = 0,
            onFrame = () => {},
            onDispose = () => {}
        } = opts;

        if (activeLoopController && typeof activeLoopController.destroy === 'function') {
            activeLoopController.destroy();
        }

        initInteraction(group, INITIAL_ZOOM);

        InteractionState.targetRotationX = targetRotX;
        InteractionState.targetRotationY = targetRotY;

        group.rotation.x = targetRotX;
        group.rotation.y = targetRotY;
        const wireframeOpacityEntries = WIREFRAME_DYNAMIC_OPACITY_ENABLED
            ? collectWireframeOpacityEntries(group)
            : [];

        const maxPixelRatio = Math.min(window.devicePixelRatio || 1, quality.maxPixelRatio);
        const minPixelRatio = quality.tier === 'high' ? 1.0 : 0.75;
        let currentPixelRatio = maxPixelRatio;

        function applyPixelRatio(nextRatio) {
            const clamped = Math.max(minPixelRatio, Math.min(maxPixelRatio, nextRatio));
            if (Math.abs(clamped - currentPixelRatio) < 0.01) {
                return;
            }
            currentPixelRatio = clamped;
            renderer.setPixelRatio(currentPixelRatio);
            renderer.setSize(window.innerWidth, window.innerHeight, false);
        }

        function handleResize() {
            camera.aspect = window.innerWidth / window.innerHeight;
            camera.updateProjectionMatrix();
            renderer.setSize(window.innerWidth, window.innerHeight);
            renderer.setPixelRatio(currentPixelRatio);
        }

        let isPaused = document.hidden;
        let destroyed = false;
        let frameId = null;
        let fpsSampleStart = performance.now();
        let fpsFrameCount = 0;
        const canAdaptPixelRatio = maxPixelRatio > minPixelRatio;

        function updateAdaptivePixelRatio(now) {
            fpsFrameCount += 1;
            const elapsed = now - fpsSampleStart;
            if (elapsed < 1200) {
                return;
            }

            const fps = (fpsFrameCount * 1000) / elapsed;
            if (fps < 42) {
                applyPixelRatio(currentPixelRatio - 0.10);
            } else if (fps > 57) {
                applyPixelRatio(currentPixelRatio + 0.05);
            }

            fpsFrameCount = 0;
            fpsSampleStart = now;
        }

        function handleVisibilityChange() {
            isPaused = document.hidden;
            if (!isPaused) {
                fpsSampleStart = performance.now();
                fpsFrameCount = 0;
            }
        }

        function animate(now) {
            if (destroyed) {
                return;
            }

            frameId = requestAnimationFrame(animate);
            if (isPaused) {
                return;
            }

            onFrame(now);
            const cameraZ = updateInteraction(group, camera);
            if (wireframeOpacityEntries.length > 0) {
                const wireframeOpacityScale = resolveWireframeOpacityScale(cameraZ, INITIAL_ZOOM);
                applyWireframeOpacity(wireframeOpacityEntries, wireframeOpacityScale);
            }

            renderer.render(scene, camera);
            if (canAdaptPixelRatio) {
                updateAdaptivePixelRatio(now);
            }
        }

        function destroy() {
            if (destroyed) {
                return;
            }
            destroyed = true;

            if (frameId !== null) {
                cancelAnimationFrame(frameId);
            }

            window.removeEventListener('resize', handleResize);
            document.removeEventListener('visibilitychange', handleVisibilityChange);
            window.removeEventListener('pagehide', destroy);
            window.removeEventListener('beforeunload', destroy);

            safelyRun('onDispose', onDispose);
            safelyRun('destroyInteraction', destroyInteraction);
            safelyRun('TopoBackground.destroy', TopoBackground.destroy);

            disposeSceneGraph(scene);
            if (renderer.renderLists && typeof renderer.renderLists.dispose === 'function') {
                renderer.renderLists.dispose();
            }
            renderer.dispose();

            if (typeof renderer.forceContextLoss === 'function') {
                renderer.forceContextLoss();
            }

            if (renderer.domElement && renderer.domElement.parentNode) {
                renderer.domElement.parentNode.removeChild(renderer.domElement);
            }

            if (activeLoopController === controller) {
                activeLoopController = null;
            }
        }

        const controller = {
            destroy,
            pause() {
                isPaused = true;
            },
            resume() {
                if (!destroyed) {
                    isPaused = false;
                    fpsSampleStart = performance.now();
                    fpsFrameCount = 0;
                }
            }
        };

        activeLoopController = controller;

        window.addEventListener('resize', handleResize);
        document.addEventListener('visibilitychange', handleVisibilityChange);
        window.addEventListener('pagehide', destroy);
        window.addEventListener('beforeunload', destroy);

        handleResize();
        frameId = requestAnimationFrame(animate);

        return controller;
    }
};

export default SceneFactory;
