/**
 * NASA-Punk Observatory: Shared Background & Utilities
 * - TopoBackground: Canvas grid, stars, and Marching Squares contour lines
 */
import SimplexNoise from '../lib/SimplexNoise.js';

// ==========================================
// 1. Topographic Background Module
// ==========================================
const TopoBackground = (function () {
    const canvas = document.getElementById('topo-canvas');
    if (!canvas) return { onResize: function () {}, configure: function () {}, destroy: function () {} };

    const ctx = canvas.getContext('2d');
    const simplex = new SimplexNoise();

    const BASE_BG_CONFIG = {
        gridSize: 5,
        noiseScale: 0.002,
        levels: 6,
        lineColor: '#3b4e6b',
        lineWidth: 1.8,
        starCount: 150,
        gridAlpha: 0.05
    };

    let tintColor = null;
    let noiseOffset = 100;
    let stars = [];
    const resizeCallbacks = [];
    let resizeTimer = null;
    let bgConfig = { ...BASE_BG_CONFIG };

    function resolveBackgroundComplexity() {
        const cores = navigator.hardwareConcurrency || 4;
        const memory = navigator.deviceMemory || 4;
        const devicePixelRatio = window.devicePixelRatio || 1;
        const isSmallScreen = window.matchMedia('(max-width: 980px)').matches;

        if (isSmallScreen || cores <= 4 || memory <= 4 || devicePixelRatio >= 3) {
            return {
                ...BASE_BG_CONFIG,
                gridSize: 8,
                levels: 4,
                lineWidth: 1.5,
                starCount: 90,
                gridAlpha: 0.04
            };
        }

        if (cores <= 8 || memory <= 8) {
            return {
                ...BASE_BG_CONFIG,
                gridSize: 6,
                levels: 5,
                lineWidth: 1.6,
                starCount: 120,
                gridAlpha: 0.045
            };
        }

        return { ...BASE_BG_CONFIG };
    }

    function initStars() {
        stars = [];
        for (let i = 0; i < bgConfig.starCount; i++) {
            stars.push({
                x: Math.random() * canvas.width,
                y: Math.random() * canvas.height,
                size: Math.random() * 1.5 + 0.3,
                opacity: Math.random() * 0.6 + 0.1
            });
        }
    }

    function getIsoT(val1, val2, isoValue) {
        if (Math.abs(val2 - val1) < 0.00001) return 0.5;
        return (isoValue - val1) / (val2 - val1);
    }

    function drawTopo() {
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        if (tintColor) {
            ctx.fillStyle = tintColor;
            ctx.fillRect(0, 0, canvas.width, canvas.height);
        }

        ctx.beginPath();
        ctx.strokeStyle = bgConfig.lineColor;
        ctx.lineWidth = 1;
        ctx.globalAlpha = bgConfig.gridAlpha;
        const gridStep = 120;
        for (let x = 0; x <= canvas.width; x += gridStep) {
            ctx.moveTo(x, 0); ctx.lineTo(x, canvas.height);
        }
        for (let y = 0; y <= canvas.height; y += gridStep) {
            ctx.moveTo(0, y); ctx.lineTo(canvas.width, y);
        }
        ctx.stroke();

        ctx.globalAlpha = bgConfig.gridAlpha * 2.5;
        const crossSize = 3;
        for (let x = 0; x <= canvas.width; x += gridStep) {
            for (let y = 0; y <= canvas.height; y += gridStep) {
                ctx.beginPath();
                ctx.moveTo(x - crossSize, y); ctx.lineTo(x + crossSize, y);
                ctx.moveTo(x, y - crossSize); ctx.lineTo(x, y + crossSize);
                ctx.stroke();
            }
        }

        ctx.fillStyle = '#ffffff';
        stars.forEach((s) => {
            ctx.globalAlpha = s.opacity;
            ctx.beginPath();
            ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
            ctx.fill();
        });

        ctx.globalAlpha = 0.5;
        ctx.strokeStyle = bgConfig.lineColor;
        ctx.lineWidth = bgConfig.lineWidth;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        const cols = Math.ceil(canvas.width / bgConfig.gridSize) + 1;
        const rows = Math.ceil(canvas.height / bgConfig.gridSize) + 1;
        const field = [];

        for (let i = 0; i <= cols; i++) {
            field[i] = [];
            for (let j = 0; j <= rows; j++) {
                field[i][j] = (simplex.noise2D(
                    i * bgConfig.gridSize * bgConfig.noiseScale + noiseOffset,
                    j * bgConfig.gridSize * bgConfig.noiseScale + noiseOffset
                ) + 1) / 2;
            }
        }

        const step = 1 / bgConfig.levels;
        for (let level = 0.2; level < 0.8; level += step) {
            ctx.beginPath();
            for (let i = 0; i < cols - 1; i++) {
                for (let j = 0; j < rows - 1; j++) {
                    const x = i * bgConfig.gridSize;
                    const y = j * bgConfig.gridSize;
                    const valTL = field[i][j];
                    const valTR = field[i + 1][j];
                    const valBR = field[i + 1][j + 1];
                    const valBL = field[i][j + 1];

                    let st = 0;
                    if (valTL >= level) st |= 8;
                    if (valTR >= level) st |= 4;
                    if (valBR >= level) st |= 2;
                    if (valBL >= level) st |= 1;

                    if (st === 0 || st === 15) continue;

                    const a = {x: x + bgConfig.gridSize * getIsoT(valTL, valTR, level), y: y};
                    const b = {x: x + bgConfig.gridSize, y: y + bgConfig.gridSize * getIsoT(valTR, valBR, level)};
                    const c = {x: x + bgConfig.gridSize * getIsoT(valBL, valBR, level), y: y + bgConfig.gridSize};
                    const d = {x: x, y: y + bgConfig.gridSize * getIsoT(valTL, valBL, level)};

                    switch (st) {
                        case 1: ctx.moveTo(c.x, c.y); ctx.lineTo(d.x, d.y); break;
                        case 2: ctx.moveTo(b.x, b.y); ctx.lineTo(c.x, c.y); break;
                        case 3: ctx.moveTo(b.x, b.y); ctx.lineTo(d.x, d.y); break;
                        case 4: ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); break;
                        case 5: ctx.moveTo(a.x, a.y); ctx.lineTo(d.x, d.y); ctx.moveTo(b.x, b.y); ctx.lineTo(c.x, c.y); break;
                        case 6: ctx.moveTo(a.x, a.y); ctx.lineTo(c.x, c.y); break;
                        case 7: ctx.moveTo(a.x, a.y); ctx.lineTo(d.x, d.y); break;
                        case 8: ctx.moveTo(a.x, a.y); ctx.lineTo(d.x, d.y); break;
                        case 9: ctx.moveTo(a.x, a.y); ctx.lineTo(c.x, c.y); break;
                        case 10: ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.moveTo(c.x, c.y); ctx.lineTo(d.x, d.y); break;
                        case 11: ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); break;
                        case 12: ctx.moveTo(b.x, b.y); ctx.lineTo(d.x, d.y); break;
                        case 13: ctx.moveTo(b.x, b.y); ctx.lineTo(c.x, c.y); break;
                        case 14: ctx.moveTo(c.x, c.y); ctx.lineTo(d.x, d.y); break;
                    }
                }
            }
            ctx.stroke();
        }

    }

    function resize() {
        bgConfig = resolveBackgroundComplexity();
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
        initStars();
        drawTopo();
        resizeCallbacks.forEach(cb => cb());
    }

    // Auto-initialize
    resize();

    // Debounced resize handler (P2: avoids ~500K cell recalculations per resize event)
    function handleResize() {
        if (resizeTimer) clearTimeout(resizeTimer);
        resizeTimer = setTimeout(resize, 80);
    }
    window.addEventListener('resize', handleResize);

    return {
        configure: function (opts) {
            if (opts.tintColor !== undefined) tintColor = opts.tintColor;
            if (opts.noiseOffset !== undefined) noiseOffset = opts.noiseOffset;
            resize();
        },
        onResize: function (cb) {
            resizeCallbacks.push(cb);
        },
        destroy: function () {
            window.removeEventListener('resize', handleResize);
            resizeCallbacks.length = 0;
            stars.length = 0;
        }
    };
})();


export default TopoBackground;
