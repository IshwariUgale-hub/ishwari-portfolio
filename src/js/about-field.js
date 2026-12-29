/* about-field.js — the one graphic in the About section.

   A small network of points in three loose clusters. Read left to right it is
   Web → Data → ML: the same path the text describes, drawn as a graph.

   - Points drift very slowly; neighbours are joined by hairlines.
   - Near the cursor, points ease away a little and the cursor briefly links
     to its nearest points, like a new node being placed in the graph.
   - It draws in once, sweeping left to right, the first time it is visible.

   Plain Canvas 2D on purpose: the hero and the portrait already use WebGL, and
   a few dozen points do not need a third context. GSAP supplies the render
   loop (gsap.ticker), the pointer smoothing (quickTo) and the draw-in tween.

   Same lifecycle as the other modules: sleeps when off-screen or when the tab
   is hidden, draws one still frame for prefers-reduced-motion, follows the
   theme through the `themechange` event, and cleans up in destroy(). */

import gsap from 'gsap';

const root = document.documentElement;

/* Left to right: Web, Data, ML. `tone` is a colour token from variables.css,
   so the graphic follows the light and dark themes by itself. */
const CLUSTERS = [
    { x: 1 / 6, y: 0.6, tone: '--color-muted', size: 1.7 },
    { x: 1 / 2, y: 0.4, tone: '--color-ink', size: 2.1 },
    { x: 5 / 6, y: 0.56, tone: '--color-mark', size: 2.5 },
];

const PER_CLUSTER = { desktop: 15, mobile: 8 };
const ASPECT = 2; // stage is 2:1 (width : height), set in layout.css

let activeField = null;

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

/* Small seeded random: the layout is the same on every visit */
function createSeededRandom(seed) {
    let s = seed >>> 0;
    return () => {
        s = (s + 0x6d2b79f5) >>> 0;
        let t = Math.imul(s ^ (s >>> 15), 1 | s);
        t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

/* Points live in 0..1 space (x across the width, y down the height), so the
   graph never has to be rebuilt when the stage is resized. */
function buildGraph(perCluster) {
    const rand = createSeededRandom(20260);
    const gauss = () => {
        const u = Math.max(rand(), 1e-6);
        return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rand());
    };

    const nodes = [];
    CLUSTERS.forEach((cluster, g) => {
        for (let i = 0; i < perCluster; i += 1) {
            nodes.push({
                g,
                bx: clamp(cluster.x + gauss() * 0.075, 0.04, 0.96),
                by: clamp(cluster.y + gauss() * 0.15, 0.1, 0.9),
                phase: rand() * Math.PI * 2,
                speed: 0.22 + rand() * 0.28,
                drift: 0.005 + rand() * 0.009, // fraction of the stage width
                ox: 0, // eased push away from the cursor, in px
                oy: 0,
                x: 0,
                y: 0,
                a: 0,
            });
        }
    });

    const dist = (a, b) => Math.hypot((a.bx - b.bx) * ASPECT, a.by - b.by);
    const edges = [];
    const seen = new Set();
    const add = (a, b, bridge) => {
        const key = a < b ? `${a}-${b}` : `${b}-${a}`;
        if (seen.has(key)) return;
        seen.add(key);
        edges.push({ a, b, bridge, x: (nodes[a].bx + nodes[b].bx) / 2 });
    };

    // Inside a cluster: every point links to its two nearest neighbours
    nodes.forEach((node, i) => {
        nodes
            .map((other, j) => ({ j, d: other.g === node.g && j !== i ? dist(node, other) : Infinity }))
            .sort((p, q) => p.d - q.d)
            .slice(0, 2)
            .forEach((near) => {
                if (near.d !== Infinity) add(i, near.j, false);
            });
    });

    // Between neighbouring clusters: the three shortest, non-overlapping bridges
    for (let g = 0; g < CLUSTERS.length - 1; g += 1) {
        const pairs = [];
        nodes.forEach((a, i) => {
            if (a.g !== g) return;
            nodes.forEach((b, j) => {
                if (b.g === g + 1) pairs.push({ i, j, d: dist(a, b) });
            });
        });
        pairs.sort((p, q) => p.d - q.d);

        const usedA = new Set();
        const usedB = new Set();
        let count = 0;
        for (const pair of pairs) {
            if (usedA.has(pair.i) || usedB.has(pair.j)) continue;
            usedA.add(pair.i);
            usedB.add(pair.j);
            add(pair.i, pair.j, true);
            count += 1;
            if (count === 3) break;
        }
    }

    return { nodes, edges };
}

export function initAboutField() {
    if (activeField) activeField.destroy();

    const stage = document.querySelector('[data-about-field]');
    if (!stage) return null;

    const canvas = document.createElement('canvas');
    canvas.className = 'about-field__canvas';
    canvas.setAttribute('aria-hidden', 'true');
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    stage.append(canvas);

    const reducedQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const mobileQuery = window.matchMedia('(max-width: 767px), (pointer: coarse)');

    let graph = buildGraph(mobileQuery.matches ? PER_CLUSTER.mobile : PER_CLUSTER.desktop);
    let colors = [];
    let ink = '#fff';
    let mark = '#fff';

    let width = 0;
    let height = 0;
    let inView = false;
    let tabVisible = !document.hidden;
    let running = false;
    let revealStarted = false;
    let destroyed = false;
    let last = 0;

    const state = { reveal: 0 };
    const pointer = { x: 0, y: 0, live: 0 };
    const pointerXTo = gsap.quickTo(pointer, 'x', { duration: 0.5, ease: 'power3.out' });
    const pointerYTo = gsap.quickTo(pointer, 'y', { duration: 0.5, ease: 'power3.out' });

    function readColors() {
        // Read colors from the scrapbook paper card, not the global theme.
        const paper = stage.closest('.about-col') || root;
        const styles = getComputedStyle(paper);

        colors = CLUSTERS.map(
            (cluster) => styles.getPropertyValue(cluster.tone).trim() || '#48607d'
        );

        ink = styles.getPropertyValue('--color-ink').trim() || '#172b45';
        mark = styles.getPropertyValue('--color-mark').trim() || '#e4572e';
    }
    function resize() {
        if (destroyed) return;
        const rect = stage.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        width = rect.width;
        height = rect.height;
        const dpr = Math.min(window.devicePixelRatio || 1, mobileQuery.matches ? 1.5 : 2);
        canvas.width = Math.round(width * dpr);
        canvas.height = Math.round(height * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        if (!running) draw(0, 0, true);
    }

    /* One frame. `t` is seconds, `dt` is seconds since the last frame. */
    function draw(t, dt, still = false) {
        if (!width) return;
        ctx.clearRect(0, 0, width, height);

        const { nodes, edges } = graph;
        const reveal = reducedQuery.matches ? 1 : state.reveal;
        const live = still || reducedQuery.matches ? 0 : pointer.live;
        const radius = Math.max(80, width * 0.2);
        const push = 16;
        const ease = dt ? 1 - Math.exp(-8 * dt) : 1;
        const motion = reducedQuery.matches || still ? 0 : 1;

        // 1) Where every point is right now
        for (const n of nodes) {
            let px = n.bx * width + Math.sin(t * n.speed + n.phase) * n.drift * width * motion;
            let py = n.by * height + Math.cos(t * n.speed * 0.83 + n.phase * 1.3) * n.drift * width * motion;

            let tx = 0;
            let ty = 0;
            if (live > 0.001) {
                const dx = px - pointer.x;
                const dy = py - pointer.y;
                const d = Math.hypot(dx, dy);
                if (d < radius && d > 0.001) {
                    const f = (1 - d / radius) ** 2 * push * live;
                    tx = (dx / d) * f;
                    ty = (dy / d) * f;
                }
            }
            n.ox += (tx - n.ox) * ease;
            n.oy += (ty - n.oy) * ease;

            px += n.ox;
            py += n.oy;
            n.x = px;
            n.y = py;
            // Draw-in sweeps left to right
            n.a = clamp((reveal * 1.35 - n.bx) / 0.35, 0, 1);
        }

        // 2) Hairlines
        ctx.lineWidth = 1;
        for (const e of edges) {
            const a = nodes[e.a];
            const b = nodes[e.b];
            const visible = Math.min(a.a, b.a);
            if (visible <= 0.001) continue;

            const len = Math.hypot(a.x - b.x, a.y - b.y);
            let alpha = (e.bridge ? 0.2 : 0.3) * clamp(1.15 - len / (width * 0.4), 0.3, 1);

            if (live > 0.001) {
                const mx = (a.x + b.x) / 2 - pointer.x;
                const my = (a.y + b.y) / 2 - pointer.y;
                alpha += 0.3 * live * clamp(1 - Math.hypot(mx, my) / (radius * 1.2), 0, 1);
            }

            ctx.globalAlpha = clamp(alpha, 0, 0.7) * visible;
            ctx.strokeStyle = e.bridge ? ink : colors[a.g];
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
        }

        // 3) Points
        for (const n of nodes) {
            if (n.a <= 0.001) continue;
            const shimmer = 0.82 + 0.18 * Math.sin(t * 0.9 + n.phase) * motion;
            let near = 0;
            if (live > 0.001) {
                near = clamp(1 - Math.hypot(n.x - pointer.x, n.y - pointer.y) / radius, 0, 1) * live;
            }
            ctx.globalAlpha = clamp((0.78 + near * 0.2) * shimmer, 0, 1) * n.a;
            ctx.fillStyle = colors[n.g];
            ctx.beginPath();
            ctx.arc(n.x, n.y, CLUSTERS[n.g].size * (1 + near * 0.55), 0, Math.PI * 2);
            ctx.fill();
        }

        // 4) The cursor as a temporary node, linked to its three nearest points
        if (live > 0.01 && reveal > 0.6) {
            const reach = radius * 1.35;
            const closest = nodes
                .map((n) => ({ n, d: Math.hypot(n.x - pointer.x, n.y - pointer.y) }))
                .filter((o) => o.d < reach)
                .sort((p, q) => p.d - q.d)
                .slice(0, 3);

            ctx.strokeStyle = mark;
            closest.forEach(({ n, d }) => {
                ctx.globalAlpha = 0.55 * (1 - d / reach) * live;
                ctx.beginPath();
                ctx.moveTo(pointer.x, pointer.y);
                ctx.lineTo(n.x, n.y);
                ctx.stroke();
            });

            ctx.globalAlpha = 0.85 * live;
            ctx.fillStyle = mark;
            ctx.beginPath();
            ctx.arc(pointer.x, pointer.y, 2.2, 0, Math.PI * 2);
            ctx.fill();
            ctx.globalAlpha = 0.45 * live;
            ctx.strokeStyle = mark;
            ctx.beginPath();
            ctx.arc(pointer.x, pointer.y, 6, 0, Math.PI * 2);
            ctx.stroke();
        }

        ctx.globalAlpha = 1;
    }

    /* ---------- Loop (gsap.ticker) ---------- */

    function onTick(time) {
        if (destroyed) return;
        const dt = last ? Math.min(time - last, 0.05) : 0;
        last = time;
        draw(time, dt);
    }

    function start() {
        if (running || destroyed) return;
        running = true;
        last = 0;
        gsap.ticker.add(onTick);
    }

    function stop() {
        if (!running) return;
        running = false;
        gsap.ticker.remove(onTick);
    }

    function playReveal() {
        if (revealStarted) return;
        revealStarted = true;
        gsap.to(state, { reveal: 1, duration: 2.6, delay: 0.2, ease: 'power2.inOut' });
    }

    /* Decide what should be happening right now */
    function sync() {
        if (destroyed) return;

        if (reducedQuery.matches) {
            stop();
            gsap.killTweensOf(state);
            gsap.killTweensOf(pointer);
            pointer.live = 0;
            state.reveal = 1;
            revealStarted = true;
            draw(0, 0, true);
            return;
        }

        if (inView) playReveal();
        if (inView && tabVisible) start();
        else stop();
    }

    /* ---------- Events ---------- */

    const onPointerMove = (event) => {
        if (event.pointerType === 'touch' || reducedQuery.matches) return;
        const rect = stage.getBoundingClientRect();
        const x = event.clientX - rect.left;
        const y = event.clientY - rect.top;
        if (pointer.live < 0.05) {
            gsap.set(pointer, { x, y });
        }
        pointerXTo(x);
        pointerYTo(y);
        gsap.to(pointer, { live: 1, duration: 0.45, ease: 'power2.out', overwrite: 'auto' });
    };

    const onPointerLeave = () => {
        gsap.to(pointer, { live: 0, duration: 0.7, ease: 'power2.out', overwrite: 'auto' });
    };

    const onThemeChange = () => {
        readColors();
        if (!running) draw(0, 0, true);
    };

    const onVisibilityChange = () => {
        tabVisible = !document.hidden;
        sync();
    };

    const onMobileChange = () => {
        graph = buildGraph(mobileQuery.matches ? PER_CLUSTER.mobile : PER_CLUSTER.desktop);
        resize();
    };

    readColors();

    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(stage);

    let io = null;
    if ('IntersectionObserver' in window) {
        io = new IntersectionObserver(
            (entries) => {
                inView = entries[entries.length - 1].isIntersecting;
                sync();
            },
            { threshold: 0.2 }
        );
        io.observe(stage);
    } else {
        inView = true;
    }

    stage.addEventListener('pointermove', onPointerMove, { passive: true });
    stage.addEventListener('pointerleave', onPointerLeave);
    window.addEventListener('themechange', onThemeChange);
    document.addEventListener('visibilitychange', onVisibilityChange);
    reducedQuery.addEventListener('change', sync);
    mobileQuery.addEventListener('change', onMobileChange);

    resize();
    sync();

    function destroy() {
        if (destroyed) return;
        destroyed = true;
        stop();
        gsap.killTweensOf(state);
        gsap.killTweensOf(pointer);
        resizeObserver.disconnect();
        io?.disconnect();
        stage.removeEventListener('pointermove', onPointerMove);
        stage.removeEventListener('pointerleave', onPointerLeave);
        window.removeEventListener('themechange', onThemeChange);
        document.removeEventListener('visibilitychange', onVisibilityChange);
        reducedQuery.removeEventListener('change', sync);
        mobileQuery.removeEventListener('change', onMobileChange);
        canvas.remove();
        activeField = null;
    }

    activeField = { destroy };
    return activeField;
}