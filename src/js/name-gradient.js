/* name-gradient.js — LIGHT THEME only: gives the large "ISHWARI." letters a
   graphite-to-ivory gradient that follows what is actually behind them.

   Where a letter sits on the pale paper it stays graphite. Where it crosses the
   dark hair of the portrait it eases to soft ivory, so the name is readable
   everywhere and the change is gradual, never a hard switch.

   How it works:
   1) Load the portrait and keep a small brightness map of it, adjusted the same
      way the light theme shows it (grayscale filter + the soft CSS edge mask).
   2) Measure where each letter really sits over the portrait (layout positions,
      so GSAP animations and parallax do not confuse it).
   3) Build a smooth "how dark is it behind me" curve along the name.
   4) Give each letter a left-to-right gradient taken from that curve. The right
      colour of one letter is the left colour of the next, so it flows as one.

   The CSS (layout.css) turns the colours into text gradients, and only in the
   light theme. Without JavaScript the letters simply stay graphite. */

const GRAPHITE = [17, 19, 23]; // #111317
const IVORY = [244, 241, 234]; // soft off-white
const PAPER_LUMA = 0.915; // brightness of the paper background (#ebe9e4)
const MAP_WIDTH = 160; // brightness map resolution (small is plenty)
const STEPS = 120; // samples along the name

const smoothstep = (a, b, v) => {
    const t = Math.max(0, Math.min(1, (v - a) / (b - a)));
    return t * t * (3 - 2 * t);
};

// Position of an element inside the stage from layout offsets (ignores transforms)
function offsetIn(el, ancestor) {
    let x = 0;
    let y = 0;
    let node = el;
    while (node && node !== ancestor) {
        x += node.offsetLeft;
        y += node.offsetTop;
        node = node.offsetParent;
    }
    return { x, y };
}

// The same soft edge mask the light-theme photo uses in layout.css
function edgeMask(u, v) {
    const t = Math.hypot((u - 0.5) / 0.68, (v - 0.44) / 0.72);
    if (t <= 0.48) return 1;
    if (t <= 0.72) return 1 - ((t - 0.48) / 0.24) * 0.4;
    if (t <= 0.98) return 0.6 * (1 - (t - 0.72) / 0.26);
    return 0;
}

export function initNameGradient() {
    const stage = document.querySelector('[data-about-stage]');
    const portrait = stage?.querySelector('[data-stage-portrait]');
    const nameEl = stage?.querySelector('[data-stage-name]');
    const chars = stage ? [...stage.querySelectorAll('.about-stage__char:not(.about-stage__dot)')] : [];
    if (!stage || !portrait || !nameEl || !chars.length) return null;

    let seen = null; // brightness the visitor sees at each portrait pixel (light theme)
    let mapW = 0;
    let mapH = 0;
    let destroyed = false;
    let frame = 0;

    const img = new Image();
    img.decoding = 'async';
    img.src = '/images/ishwari-portrait.png';
    img.addEventListener(
        'load',
        () => {
            if (destroyed) return;
            mapW = MAP_WIDTH;
            mapH = Math.round((img.naturalHeight / img.naturalWidth) * mapW);
            const canvas = document.createElement('canvas');
            canvas.width = mapW;
            canvas.height = mapH;
            const ctx = canvas.getContext('2d', { willReadFrequently: true });
            if (!ctx) return;
            ctx.drawImage(img, 0, 0, mapW, mapH);
            const data = ctx.getImageData(0, 0, mapW, mapH).data;

            seen = new Float32Array(mapW * mapH);
            for (let y = 0; y < mapH; y++) {
                for (let x = 0; x < mapW; x++) {
                    const i = y * mapW + x;
                    const alpha = data[i * 4 + 3] / 255;
                    // Same filter as the light-theme photo: contrast(1.08) brightness(0.98)
                    const luma = Math.max(0, Math.min(1, (data[i * 4] / 255 - 0.5) * 1.08 + 0.5)) * 0.98;
                    const cover = alpha * edgeMask((x + 0.5) / mapW, (y + 0.5) / mapH);
                    seen[i] = PAPER_LUMA * (1 - cover) + luma * cover;
                }
            }
            compute();
        },
        { once: true }
    );

    function seenAt(u, v) {
        if (u < 0 || u > 1 || v < 0 || v > 1) return PAPER_LUMA;
        const x = Math.min(mapW - 1, Math.floor(u * mapW));
        const y = Math.min(mapH - 1, Math.floor(v * mapH));
        return seen[y * mapW + x];
    }

    function mixColor(t) {
        return GRAPHITE.map((c, i) => Math.round(c + (IVORY[i] - c) * t));
    }

    function compute() {
        if (destroyed || !seen) return;

        const origin = offsetIn(portrait, stage);
        const pw = portrait.offsetWidth;
        const ph = portrait.offsetHeight;
        if (!pw || !ph) return;

        const boxes = chars.map((el) => {
            const o = offsetIn(el, stage);
            return { x0: o.x, x1: o.x + el.offsetWidth, y0: o.y, h: el.offsetHeight };
        });
        const left = boxes[0].x0;
        const right = boxes[boxes.length - 1].x1;
        const span = right - left;
        if (span <= 0) return;

        // Brightness behind the letters, averaged over the cap-height band
        const raw = new Float32Array(STEPS);
        for (let k = 0; k < STEPS; k++) {
            const x = left + (span * (k + 0.5)) / STEPS;
            let sum = 0;
            for (let r = 0; r < 6; r++) {
                const y = boxes[0].y0 + boxes[0].h * (0.16 + (0.72 * r) / 5);
                sum += seenAt((x - origin.x) / pw, (y - origin.y) / ph);
            }
            raw[k] = sum / 6;
        }

        // Smooth along the name (about half a letter wide) so it blends, never flickers
        const avgChar = span / chars.length;
        const radius = Math.max(1, Math.round(((avgChar * 0.5) / span) * STEPS));
        const t = new Float32Array(STEPS);
        for (let k = 0; k < STEPS; k++) {
            let sum = 0;
            let n = 0;
            for (let j = Math.max(0, k - radius); j <= Math.min(STEPS - 1, k + radius); j++) {
                sum += raw[j];
                n++;
            }
            // Dark behind -> 1 (ivory). Mid-tones sit near the point where both colours read equally well.
            t[k] = smoothstep(0.58, 0.36, sum / n);
        }

        const tAt = (x) => {
            const f = Math.max(0, Math.min(STEPS - 1, ((x - left) / span) * STEPS - 0.5));
            const i = Math.floor(f);
            const j = Math.min(STEPS - 1, i + 1);
            return t[i] + (t[j] - t[i]) * (f - i);
        };

        chars.forEach((el, i) => {
            const [r1, g1, b1] = mixColor(tAt(boxes[i].x0));
            const [r2, g2, b2] = mixColor(tAt(boxes[i].x1));
            el.style.setProperty('--name-from', `rgb(${r1} ${g1} ${b1})`);
            el.style.setProperty('--name-to', `rgb(${r2} ${g2} ${b2})`);
        });
    }

    // Re-measure when the layout changes (resize, web font arriving, etc.), at most once per frame
    const schedule = () => {
        cancelAnimationFrame(frame);
        frame = requestAnimationFrame(compute);
    };

    const resizeObserver = new ResizeObserver(schedule);
    resizeObserver.observe(stage);
    resizeObserver.observe(nameEl);
    document.fonts?.ready.then(schedule);

    function destroy() {
        destroyed = true;
        cancelAnimationFrame(frame);
        resizeObserver.disconnect();
        chars.forEach((el) => {
            el.style.removeProperty('--name-from');
            el.style.removeProperty('--name-to');
        });
    }

    return { destroy };
}