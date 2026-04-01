/**
 * NASA-Punk Planet Template
 * Shared bootstrapping flow for planet scene scripts.
 */
import { Group } from 'three';
import TopoBackground from './topo-background.js';
import SceneFactory from './SceneFactory.js';

const PlanetTemplate = {
    degToRad(degrees) {
        return degrees * (Math.PI / 180);
    },

    run(options = {}) {
        const {
            background = null,
            initialZoom = 30,
            targetRotX = 0,
            targetRotY = 0,
            setup = () => ({})
        } = options;

        if (background && TopoBackground && typeof TopoBackground.configure === 'function') {
            TopoBackground.configure(background);
        }

        const ctx = SceneFactory.create(initialZoom);
        const scope = {
            ctx,
            group: ctx.group,
            degToRad: this.degToRad,
            createGroup(parent = ctx.group) {
                const childGroup = new Group();
                parent.add(childGroup);
                return childGroup;
            }
        };

        const setupResult = setup(scope) || {};
        const loopController = SceneFactory.startLoop(ctx, {
            spinGroup: setupResult.spinGroup || scope.group,
            targetRotX,
            targetRotY,
            onFrame: setupResult.onFrame || (() => {}),
            onDispose: setupResult.onDispose || (() => {})
        });

        return {
            ctx,
            scope,
            loopController,
            ...setupResult
        };
    }
};

export default PlanetTemplate;
