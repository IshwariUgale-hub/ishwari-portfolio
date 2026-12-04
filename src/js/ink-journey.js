/* ink-journey.js — the flowing blue ink that runs from the desk through Education
   and into Recognition.

   How it works
   1. Anchor points come from the page itself: the ink bottle on the desk, then each
      [data-ink-stop] marker. A smooth, slightly irregular curve is fitted through them.
   2. The curve is sampled into a variable-width ribbon (thicker blobs at each stop),
      so it looks like real ink rather than a constant-width SVG stroke.
   3. ScrollTrigger tells us where the viewer is; the ink tip eases toward the scroll
      position and the ribbon is redrawn up to that tip. The pen follows the tip.
   4. Each entry reveals when the tip reaches it, and un-reveals when scrolling back.
   Reduced motion: the ink is drawn in full and every entry is simply visible. */

import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

let active = null;

/* Small seeded random so the ink wiggles the same way on every rebuild. */
function seeded(seed) {
    let s = seed >>> 0;
    return () => {
        s = (s * 1664525 + 1013904223) >>> 0;
        return s / 4294967296;
    };
}

/* Centre of `el` inside `ancestor`, ignoring CSS transforms (so reveal animations don't skew it). */
function centerWithin(el, ancestor) {
    let x = 0;
    let y = 0;
    let n = el;
    while (n && n !== ancestor) {
        x += n.offsetLeft;
        y += n.offsetTop;
        n = n.offsetParent;
    }
    return { x: x + el.offsetWidth / 2, y: y + el.offsetHeight / 2 };
}

export function initInkJourney() {
    if (active) active.destroy();

    const wrapper = document.querySelector('[data-journey]');
    const svg = wrapper?.querySelector('[data-ink-svg]');
    if (!wrapper || !svg) return null;

    const guide = svg.querySelector('[data-ink-guide]');
    const fillPath = svg.querySelector('[data-ink-fill]');
    const sheenPath = svg.querySelector('[data-ink-sheen]');
    const tipDot = svg.querySelector('[data-ink-tip]');
    const grad = svg.querySelector('[data-ink-grad]');
    const pen = wrapper.querySelector('[data-ink-pen]');
    const origin = document.querySelector('[data-ink-origin]');
    const boundaryEl = wrapper.querySelector('[data-ink-boundary]');
    const stopEls = [...wrapper.querySelectorAll('[data-ink-stop]')];

    const reducedQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const mobileQuery = window.matchMedia('(max-width: 47.99em)');
    const reduced = reducedQuery.matches;

    /* ----- geometry (rebuilt on every ScrollTrigger refresh) ----- */
    let N = 0;
    let L = []; // left edge strings "x y"
    let R = [];
    let SL = []; // sheen edges
    let SR = [];
    let PX = [];
    let PY = [];
    let TX = [];
    let WD = [];
    let YS = []; // running-max y, for searching by scroll position
    let boundaryY = Infinity;
    let stopY = [];

    function build() {
        const W = wrapper.offsetWidth;
        const H = wrapper.offsetHeight;
        const wr = wrapper.getBoundingClientRect();
        const mobile = mobileQuery.matches;

        /* anchor points: ink bottle on the desk, then every stop marker */
        const pts = [];
        if (origin) {
            const o = origin.getBoundingClientRect();
            pts.push({ x: o.left + o.width / 2 - wr.left, y: o.top + o.height / 2 - wr.top, stop: false });
        } else {
            pts.push({ x: W * 0.5, y: -60, stop: false });
        }
        stopEls.forEach((el) => pts.push({ ...centerWithin(el, wrapper), stop: true }));
        stopY = pts.slice(1).map((p) => p.y);

        /* waypoints that make the line meander between stops */
        const rand = seeded(20260);
        const amp = mobile ? Math.min(W * 0.07, 26) : Math.min(W * 0.1, 150);
        const full = [pts[0]];
        let dir = 1;
        for (let i = 0; i < pts.length - 1; i++) {
            const a = pts[i];
            const b = pts[i + 1];
            const dy = b.y - a.y;
            const count = dy > 220 ? Math.min(4, Math.max(1, Math.round(dy / 340))) : 0;
            for (let j = 1; j <= count; j++) {
                const t = j / (count + 1);
                const ease = t * t * (3 - 2 * t);
                const x = a.x + (b.x - a.x) * ease + dir * amp * (0.45 + rand() * 0.6) * Math.sin(Math.PI * t);
                full.push({ x: Math.min(W - 12, Math.max(12, x)), y: a.y + dy * t + (rand() - 0.5) * 30, stop: false });
                dir *= -1;
            }
            full.push(b);
        }

        /* Hermite tangents → cubic béziers; stops get near-vertical tangents */
        const tang = full.map((p, i) => {
            const prev = full[Math.max(0, i - 1)];
            const next = full[Math.min(full.length - 1, i + 1)];
            const t = { x: (next.x - prev.x) * 0.5, y: (next.y - prev.y) * 0.5 };
            if (p.stop) t.x *= 0.2;
            return t;
        });
        let d = `M${full[0].x.toFixed(1)} ${full[0].y.toFixed(1)}`;
        for (let i = 0; i < full.length - 1; i++) {
            const a = full[i];
            const b = full[i + 1];
            d += `C${(a.x + tang[i].x / 3).toFixed(1)} ${(a.y + tang[i].y / 3).toFixed(1)} ${(b.x - tang[i + 1].x / 3).toFixed(1)} ${(b.y - tang[i + 1].y / 3).toFixed(1)} ${b.x.toFixed(1)} ${b.y.toFixed(1)}`;
        }
        guide.setAttribute('d', d);

        /* sample the curve into a ribbon */
        const total = guide.getTotalLength();
        const step = 7;
        N = Math.max(8, Math.ceil(total / step) + 1);
        PX = new Array(N);
        PY = new Array(N);
        for (let i = 0; i < N; i++) {
            const pt = guide.getPointAtLength((total * i) / (N - 1));
            PX[i] = pt.x;
            PY[i] = pt.y;
        }

        /* nearest sample to each stop → place an ink blob there */
        const blobAt = stopY.length
            ? pts.slice(1).map((p) => {
                let best = 0;
                let bd = Infinity;
                for (let i = 0; i < N; i++) {
                    const dd = (PX[i] - p.x) ** 2 + (PY[i] - p.y) ** 2;
                    if (dd < bd) {
                        bd = dd;
                        best = i;
                    }
                }
                return best;
            })
            : [];

        const base = mobile ? 8 : 12.5;
        L = new Array(N);
        R = new Array(N);
        SL = new Array(N);
        SR = new Array(N);
        TX = new Array(N);
        WD = new Array(N);
        YS = new Array(N);
        let run = -Infinity;
        for (let i = 0; i < N; i++) {
            const p0 = Math.max(0, i - 1);
            const p1 = Math.min(N - 1, i + 1);
            let tx = PX[p1] - PX[p0];
            let ty = PY[p1] - PY[p0];
            const len = Math.hypot(tx, ty) || 1;
            tx /= len;
            ty /= len;
            const nx = -ty;
            const ny = tx;
            let w = base * (0.84 + 0.17 * Math.sin(i * 0.045 + 1.3) + 0.11 * Math.sin(i * 0.131 + 0.4));
            if (i < 12) w *= 0.45 + 0.0458 * i; // soft start at the bottle
            for (const bi of blobAt) {
                const dd = (i - bi) / 5.5;
                w *= 1 + 0.55 * Math.exp(-dd * dd);
            }
            WD[i] = w;
            TX[i] = tx;
            L[i] = `${(PX[i] + (nx * w) / 2).toFixed(1)} ${(PY[i] + (ny * w) / 2).toFixed(1)}`;
            R[i] = `${(PX[i] - (nx * w) / 2).toFixed(1)} ${(PY[i] - (ny * w) / 2).toFixed(1)}`;
            SL[i] = `${(PX[i] + nx * w * 0.14).toFixed(1)} ${(PY[i] + ny * w * 0.14).toFixed(1)}`;
            SR[i] = `${(PX[i] + nx * w * 0.3).toFixed(1)} ${(PY[i] + ny * w * 0.3).toFixed(1)}`;
            run = Math.max(run, PY[i]);
            YS[i] = run;
        }

        /* ink turns cream where the blue Recognition section begins */
        boundaryY = boundaryEl ? boundaryEl.offsetTop + 28 : Infinity;
        const minY = Math.min(0, pts[0].y - 60);
        svg.setAttribute('viewBox', `0 ${minY} ${W} ${H - minY}`);
        svg.style.top = `${minY}px`;
        svg.style.width = `${W}px`;
        svg.style.height = `${H - minY}px`;
        grad.setAttribute('y1', String(boundaryY - 90));
        grad.setAttribute('y2', String(boundaryY + 10));

        entries.forEach((e, i) => {
            e.y = stopY[i] ?? Infinity;
        });
    }

    /* ----- drawing ----- */
    let cur = 0;
    let target = 0;
    let running = false;

    function render(pos) {
        if (!N) return;
        const p = Math.max(0, Math.min(N - 1, pos));
        const k = Math.min(N - 2, Math.floor(p));
        const f = p - k;
        if (p <= 0.05) {
            fillPath.setAttribute('d', '');
            sheenPath.setAttribute('d', '');
            tipDot.setAttribute('r', '0');
            wrapper.classList.remove('is-writing');
            syncReveals(-Infinity);
            return;
        }
        const left = [`M${L[0]}`];
        const right = [];
        const sl = [`M${SL[0]}`];
        const sr = [];
        for (let i = 1; i <= k; i++) {
            left.push(`L${L[i]}`);
            right.push(`L${R[i]}`);
            sl.push(`L${SL[i]}`);
            sr.push(`L${SR[i]}`);
        }
        const lerp = (a, b) => a + (b - a) * f;
        const tipX = lerp(PX[k], PX[k + 1]);
        const tipY = lerp(PY[k], PY[k + 1]);
        const tipW = lerp(WD[k], WD[k + 1]);
        /* close the ribbon: down the left edge, back up the right edge */
        const d = `${left.join('')}L${R[k]}${right.reverse().join('')}L${R[0]}Z`;
        fillPath.setAttribute('d', d);
        sheenPath.setAttribute('d', `${sl.join('')}${sr.reverse().join('')}Z`);
        tipDot.setAttribute('cx', tipX.toFixed(1));
        tipDot.setAttribute('cy', tipY.toFixed(1));
        tipDot.setAttribute('r', (tipW / 2).toFixed(1));

        if (pen && !reduced) {
            const lean = 24 + lerp(TX[k], TX[k + 1]) * 12;
            pen.style.transform = `translate3d(${tipX.toFixed(1)}px, ${tipY.toFixed(1)}px, 0) rotate(${lean.toFixed(1)}deg)`;
            pen.classList.toggle('on-blue', tipY > boundaryY);
        }
        wrapper.classList.toggle('is-writing', !reduced);
        syncReveals(tipY);
    }

    function targetFromScroll() {
        if (!N) return 0;
        const wr = wrapper.getBoundingClientRect();
        const y = window.innerHeight * 0.62 - wr.top; // where the pen should be, in wrapper space
        if (y <= YS[0]) return 0;
        if (y >= YS[N - 1]) return N - 1;
        let lo = 0;
        let hi = N - 1;
        while (hi - lo > 1) {
            const mid = (lo + hi) >> 1;
            if (YS[mid] <= y) lo = mid;
            else hi = mid;
        }
        return lo + (y - YS[lo]) / (YS[hi] - YS[lo] || 1);
    }

    function tick() {
        const dt = gsap.ticker.deltaRatio(60);
        const diff = target - cur;
        if (Math.abs(diff) < 0.02) {
            cur = target;
            render(cur);
            stopTicker();
            return;
        }
        cur += diff * Math.min(1, 0.16 * dt);
        render(cur);
    }
    function kick() {
        if (running) return;
        running = true;
        gsap.ticker.add(tick);
    }
    function stopTicker() {
        if (!running) return;
        running = false;
        gsap.ticker.remove(tick);
    }

    /* ----- entry reveals ----- */
    const entries = [];
    function syncReveals(tipY, instant = false) {
        entries.forEach((e) => {
            const shouldShow = tipY >= e.y - 36;
            if (shouldShow === e.on) return;
            e.on = shouldShow;
            if (instant) e.tl.progress(shouldShow ? 1 : 0);
            else if (shouldShow) e.tl.play();
            else e.tl.reverse();
        });
    }

    let ctx;
    const mqHandler = () => initInkJourney();

    ctx = gsap.context(() => {
        if (!reduced) {
            /* entries: marker pops in, then text rises with a light stagger */
            wrapper.querySelectorAll('[data-ink-entry]').forEach((el) => {
                const stop = el.querySelector('[data-ink-stop]');
                const items = el.querySelectorAll('[data-reveal]');
                const tl = gsap.timeline({ paused: true });
                if (stop) tl.from(stop, { scale: 0.55, opacity: 0, duration: 0.55, ease: 'power3.out' }, 0);
                if (items.length) tl.from(items, { y: 28, opacity: 0, duration: 0.85, stagger: 0.1, ease: 'power3.out' }, 0.08);
                entries.push({ el, tl, on: false, y: Infinity });
            });

            /* big headings: letters rise out of a mask, decorations pop in */
            wrapper.querySelectorAll('[data-split]').forEach((h) => {
                const text = h.textContent.trim();
                h.setAttribute('aria-label', text);
                h.textContent = '';
                const chars = [...text].map((c) => {
                    const o = document.createElement('span');
                    o.className = 'split-mask';
                    o.setAttribute('aria-hidden', 'true');
                    const i = document.createElement('span');
                    i.className = 'split-char';
                    i.textContent = c;
                    o.append(i);
                    h.append(o);
                    return i;
                });
                const head = h.closest('header');
                const tl = gsap.timeline({ paused: true });
                tl.from(chars, { yPercent: 115, rotate: 6, duration: 0.9, stagger: 0.045, ease: 'power3.out' });
                tl.from(head.querySelectorAll('.edu-head__index, .recog-head__index'), { opacity: 0, x: -16, duration: 0.6, ease: 'power2.out' }, 0);
                const extras = head.querySelectorAll('.doodle, .cv-icon');
                if (extras.length) tl.from(extras, { scale: 0.4, opacity: 0, rotate: -14, duration: 0.7, stagger: 0.1, ease: 'back.out(1.5)' }, 0.45);
                ScrollTrigger.create({
                    trigger: head,
                    start: 'top 82%',
                    onEnter: () => tl.play(),
                    onLeaveBack: () => tl.reverse(),
                });
            });
        }

        ScrollTrigger.create({
            trigger: wrapper,
            start: 'top bottom',
            end: 'bottom top',
            onUpdate: () => {
                if (reduced) return;
                target = targetFromScroll();
                kick();
            },
            onRefresh: () => {
                build();
                if (reduced) {
                    cur = target = N - 1;
                    render(cur);
                    wrapper.classList.add('is-ink-static');
                    return;
                }
                target = targetFromScroll();
                cur = target; // jump (don't replay) after resize / reload mid-page
                render(cur);
                /* entries already passed appear instantly instead of animating */
                const tip = cur > 0.05 ? PY[Math.min(N - 1, Math.floor(cur))] : -Infinity;
                entries.forEach((e) => (e.on = false));
                syncReveals(tip, true);
            },
        });
    }, wrapper);

    reducedQuery.addEventListener('change', mqHandler);

    active = {
        destroy() {
            stopTicker();
            reducedQuery.removeEventListener('change', mqHandler);
            ctx.revert();
            fillPath.removeAttribute('d');
            sheenPath.removeAttribute('d');
            wrapper.classList.remove('is-writing', 'is-ink-static');
            wrapper.querySelectorAll('[data-split]').forEach((h) => {
                if (h.getAttribute('aria-label')) {
                    h.textContent = h.getAttribute('aria-label');
                    h.removeAttribute('aria-label');
                }
            });
            active = null;
        },
    };
    return active;
}
