/* work-scene.js — the motion of the Work section. projects.js draws the panels; this file moves them.

   TWO MODES (chosen by a media query, and rebuilt if the window crosses it):

   HORIZONTAL   wide screens (64em+, 34em+ tall) with normal motion, and more than one project.
                The stage is pinned and vertical scrolling drives a sideways track: the current project
                slides left, the next one slides in from the right. The distance is measured from the real
                track (number of projects × viewport width), so adding a project needs no change here.
                The project bar lives OUTSIDE the track and is never transformed, so it cannot drift or
                overlap. When the last project has been reached the pin releases and the page scrolls on.
                Nothing is added after the last project: no blank slide, no placeholder, no extra scroll.

   STACKED      phones, tablets, short windows and "reduce motion": ordinary vertical scrolling, one project
                after another. The bar becomes a row of buttons that scroll to a project; the highlighted
                one follows what is in view.

   Lifecycle: every ScrollTrigger and tween of a mode is created inside one gsap.context(), which is
   reverted when the mode ends or when initWorkScene() runs again, so nothing is duplicated or leaked.

   The rest of the app talks to this file through getWorkScene():
     getIndex()  scrollYFor(i)  jumpTo(i)  goTo(i)  getStageRect(i) */

import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

const HORIZONTAL_QUERY = '(min-width: 64em) and (min-height: 34em) and (prefers-reduced-motion: no-preference)';
const MOTION_QUERY = '(prefers-reduced-motion: no-preference)';
const HEADER_OFFSET = 88; // px of fixed site header to keep clear when a project is scrolled into view

const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value));
const pad = (n) => String(n).padStart(2, '0');

let active = null;

export function getWorkScene() {
    return active;
}

export function initWorkScene() {
    if (active) active.destroy();

    const root = document.querySelector('[data-work]');
    const track = document.getElementById('work-list');
    const stage = root?.querySelector('[data-work-stage]');
    const viewport = root?.querySelector('[data-work-viewport]');
    const nav = root?.querySelector('[data-work-nav]');
    if (!root || root.hidden || !track || !stage || !viewport) return null;

    const panels = [...track.querySelectorAll('.panel')];
    const count = panels.length;
    if (!count) return null;

    const navList = nav?.querySelector('.work-nav__list');
    const buttons = [...(nav?.querySelectorAll('.work-nav__item') || [])];
    const status = root.querySelector('[data-work-status]');
    const nums = root.querySelectorAll('[data-work-now-num]');
    const titles = root.querySelectorAll('[data-work-now-title]');
    const ease3 = gsap.parseEase('power3.out');

    const titleOf = (i) => panels[i].querySelector('.project__title-inner')?.textContent || '';

    let current = -1;
    let mode = null; // { kind, destroy, scrollYFor, jumpTo, paint }
    let headContext = null;
    let announceTimer = 0;

    /* ----- the project bar: names, counter and the sliding line ----- */

    function moveInk() {
        const button = buttons[current];
        if (!button || !navList) return;
        const cell = button.parentElement;
        navList.style.setProperty('--ink-x', `${cell.offsetLeft}px`);
        navList.style.setProperty('--ink-w', `${cell.offsetWidth}px`);
    }

    function setActive(index) {
        if (index === current || index < 0 || index >= count) return;
        current = index;

        buttons.forEach((button, i) => {
            if (i === index) button.setAttribute('aria-current', 'true');
            else button.removeAttribute('aria-current');
        });
        nums.forEach((node) => (node.textContent = pad(index + 1)));
        titles.forEach((node) => (node.textContent = titleOf(index)));
        moveInk();

        // keep the active name visible when the bar scrolls sideways (many projects, small screens)
        if (nav && nav.scrollWidth > nav.clientWidth + 1) {
            const cell = buttons[index].parentElement;
            nav.scrollTo({ left: cell.offsetLeft - (nav.clientWidth - cell.offsetWidth) / 2, behavior: 'smooth' });
        }

        window.clearTimeout(announceTimer);
        announceTimer = window.setTimeout(() => {
            if (status) status.textContent = `Project ${index + 1} of ${count}: ${titleOf(index)}.`;
        }, 500);
    }

    function goTo(index) {
        const i = clamp(index, 0, count - 1);
        const y = mode ? mode.scrollYFor(i) : null;
        if (y !== null) window.scrollTo({ top: y, behavior: 'smooth' });
    }

    buttons.forEach((button) => button.addEventListener('click', () => goTo(Number(button.dataset.index))));

    const inkObserver = typeof ResizeObserver === 'function' && navList ? new ResizeObserver(moveInk) : null;
    inkObserver?.observe(navList);

    /* ----- heading and intro come in once ----- */

    function buildHead() {
        headContext?.revert();
        headContext = null;
        if (!window.matchMedia(MOTION_QUERY).matches) return;

        headContext = gsap.context(() => {
            const titleInner = root.querySelector('.work__title-inner');
            const intro = root.querySelectorAll('.work__eyebrow, .work__intro');
            const tl = gsap.timeline({
                defaults: { ease: 'power3.out' },
                scrollTrigger: { trigger: root.querySelector('.work__head'), start: 'top 85%', toggleActions: 'play none none reverse' },
            });
            if (titleInner) tl.fromTo(titleInner, { yPercent: 108 }, { yPercent: 0, duration: 1 }, 0);
            intro.forEach((node, i) => tl.fromTo(node, { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.7 }, 0.2 + i * 0.12));
        }, root);
    }

    /* ======================================================================
       HORIZONTAL MODE
       ====================================================================== */

    function enterHorizontal() {
        root.classList.add('work--horizontal');

        const parts = panels.map((panel) => ({
            text: panel.querySelector('[data-part="text"]'),
            title: panel.querySelector('[data-part="title"]'),
            rv: [...panel.querySelectorAll('[data-rv]')],
            media: panel.querySelector('[data-part="media"]'),
            stage: panel.querySelector('[data-part="stage"]'),
            art: panel.querySelector('.stage__art'),
            glow: panel.querySelector('.stage__glow'),
        }));

        let holdSnap = false; // true for a moment after jumpTo(), so the snap cannot pull the restored page elsewhere
        const intro = { v: 0 }; // the first project introduces itself when the stage arrives
        let trigger = null;
        let tween = null;
        let io = null;
        const cleanups = [];

        const distance = () => Math.max(0, track.scrollWidth - viewport.clientWidth);

        /* The whole sequence is driven by one number: pos = how many panels the track has travelled.
           Everything else (fade, stagger, parallax, clip reveal) is a pure function of pos, so it plays
           forwards and backwards and can never get out of step. */
        function paint() {
            const w = viewport.clientWidth || 1;
            const pos = -Number(gsap.getProperty(track, 'x')) / w;

            parts.forEach((part, i) => {
                const o = i - pos; // > 0: still to come from the right.  < 0: already leaving to the left
                if (Math.abs(o) > 1.6) return;

                let arrive = o > 0 ? clamp(1 - o * 1.15) : 1;
                if (i === 0) arrive = Math.min(arrive, intro.v);
                const leave = o < 0 ? clamp(1 + o * 1.25) : 1;

                part.rv.forEach((node, k) => {
                    const a = clamp(arrive * 1.6 - k * 0.08);
                    gsap.set(node, { opacity: a * leave, y: (1 - a) * 28 });
                });
                if (part.title) gsap.set(part.title, { yPercent: (1 - ease3(clamp(arrive * 1.5))) * 108 });
                if (part.text) gsap.set(part.text, { x: -o * 60, opacity: leave });

                const m = ease3(clamp(arrive * 1.25));
                if (part.media) gsap.set(part.media, { x: o * 90, opacity: leave });
                if (part.stage) gsap.set(part.stage, { clipPath: `inset(0% 0% 0% ${((1 - m) * 60).toFixed(2)}%)` });
                if (part.art) gsap.set(part.art, { scale: 1 + (1 - m) * 0.12 });
            });

            setActive(clamp(Math.round(pos), 0, count - 1));
        }

        const ctx = gsap.context(() => {
            tween = gsap.to(track, { x: () => -distance(), ease: 'none', onUpdate: paint });

            trigger = ScrollTrigger.create({
                trigger: stage,
                start: 'top top',
                end: () => `+=${distance()}`,
                pin: true,
                pinSpacing: true,
                anticipatePin: 1,
                scrub: 0.6,
                animation: tween,
                invalidateOnRefresh: true,
                snap: { snapTo: (value) => (holdSnap ? value : Math.round(value * (count - 1)) / (count - 1)), duration: { min: 0.2, max: 0.6 }, delay: 0.12, ease: 'power2.inOut' },
                onRefresh: paint,
            });

            // first project: reveal once, when the stage first comes into view (also right after a refresh mid-page)
            io = new IntersectionObserver(
                (entries) => {
                    if (!entries.some((entry) => entry.isIntersecting)) return;
                    io.disconnect();
                    gsap.to(intro, { v: 1, duration: 1.3, ease: 'none', onUpdate: paint });
                },
                { rootMargin: '0px 0px -15% 0px' }
            );
            io.observe(stage);
        }, root);

        /* the picture answers the cursor a little (mouse only) */
        if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
            parts.forEach((part) => {
                if (!part.stage || !part.art) return;
                const link = part.stage.parentElement;
                const artX = gsap.quickTo(part.art, 'x', { duration: 0.7, ease: 'power3.out' });
                const artY = gsap.quickTo(part.art, 'y', { duration: 0.7, ease: 'power3.out' });
                const glowX = part.glow ? gsap.quickTo(part.glow, 'x', { duration: 1.1, ease: 'power3.out' }) : null;
                const glowY = part.glow ? gsap.quickTo(part.glow, 'y', { duration: 1.1, ease: 'power3.out' }) : null;
                const move = (event) => {
                    const r = link.getBoundingClientRect();
                    const dx = (event.clientX - r.left) / r.width - 0.5;
                    const dy = (event.clientY - r.top) / r.height - 0.5;
                    artX(dx * -16);
                    artY(dy * -12);
                    glowX?.(dx * 40);
                    glowY?.(dy * 30);
                };
                const rest = () => {
                    artX(0);
                    artY(0);
                    glowX?.(0);
                    glowY?.(0);
                };
                link.addEventListener('pointermove', move);
                link.addEventListener('pointerleave', rest);
                cleanups.push(() => {
                    link.removeEventListener('pointermove', move);
                    link.removeEventListener('pointerleave', rest);
                });
            });
        }

        paint();
        current = -1;
        setActive(0);

        const scrollYFor = (i) => trigger.start + (i / (count - 1)) * (trigger.end - trigger.start);

        return {
            kind: 'horizontal',
            scrollYFor,
            jumpTo(i) {
                holdSnap = true;
                window.setTimeout(() => (holdSnap = false), 900);
                window.scrollTo({ top: scrollYFor(i), behavior: 'instant' });
                intro.v = 1;
                tween.progress(i / (count - 1));
                trigger.update();
                paint();
                setActive(i);
            },
            destroy() {
                io?.disconnect();
                cleanups.forEach((fn) => fn());
                ctx.revert();
                const all = [track, ...parts.flatMap((p) => [p.text, p.title, p.media, p.stage, p.art, p.glow, ...p.rv])].filter(Boolean);
                gsap.set(all, { clearProps: 'all' });
                root.classList.remove('work--horizontal');
            },
        };
    }

    /* ======================================================================
       STACKED MODE
       ====================================================================== */

    function enterStacked() {
        root.classList.remove('work--horizontal');
        let io = null;

        if (typeof IntersectionObserver === 'function') {
            io = new IntersectionObserver(
                (entries) => {
                    entries.forEach((entry) => {
                        if (entry.isIntersecting) setActive(panels.indexOf(entry.target));
                    });
                },
                { rootMargin: '-40% 0px -50% 0px' }
            );
            panels.forEach((panel) => io.observe(panel));
        }

        current = -1;
        setActive(0);

        const scrollYFor = (i) => panels[i].getBoundingClientRect().top + window.scrollY - HEADER_OFFSET;

        return {
            kind: 'stacked',
            scrollYFor,
            jumpTo(i) {
                window.scrollTo({ top: scrollYFor(i), behavior: 'instant' });
                setActive(i);
            },
            destroy() {
                io?.disconnect();
            },
        };
    }

    /* ----- choose the mode, and choose again when the window changes ----- */

    const query = window.matchMedia(HORIZONTAL_QUERY);

    function build() {
        mode?.destroy();
        mode = count > 1 && query.matches ? enterHorizontal() : enterStacked();
        ScrollTrigger.refresh();
    }

    const onQueryChange = () => build();
    query.addEventListener('change', onQueryChange);

    const motion = window.matchMedia(MOTION_QUERY);
    const onMotionChange = () => buildHead();
    motion.addEventListener('change', onMotionChange);

    // Web fonts change text sizes when they arrive, so every position is measured again
    document.fonts?.ready.then(() => {
        if (active === handle) ScrollTrigger.refresh();
    });

    buildHead();
    build();

    const handle = {
        isHorizontal: () => mode?.kind === 'horizontal',
        getIndex: () => Math.max(0, current),
        scrollYFor: (i) => mode.scrollYFor(clamp(i, 0, count - 1)),
        jumpTo: (i) => mode.jumpTo(clamp(i, 0, count - 1)),
        goTo,
        /* where the project's picture is on screen right now (for the page transition), or null */
        getStageRect(i) {
            const node = panels[i]?.querySelector('[data-part="stage"]');
            if (!node) return null;
            const r = node.getBoundingClientRect();
            const visible = r.width > 40 && r.bottom > 0 && r.top < window.innerHeight && r.right > 0 && r.left < window.innerWidth;
            return visible ? r : null;
        },
        destroy() {
            query.removeEventListener('change', onQueryChange);
            motion.removeEventListener('change', onMotionChange);
            inkObserver?.disconnect();
            window.clearTimeout(announceTimer);
            mode?.destroy();
            headContext?.revert();
            active = null;
        },
    };

    active = handle;
    return handle;
}
