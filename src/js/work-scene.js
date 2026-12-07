/* work-scene.js — the motion of the Work section. projects.js draws the rows; this file animates them.

   - Heading, intro and the category bar come in as the section is reached.
   - Each project row: the number and category slide in from their side, the title rises out of a mask, the
     text and tags follow, and the preview is revealed by a wipe with a slow settle. Odd and even rows use
     opposite directions, matching the alternating layout.
   - The sticky bar shows "01 / 02" and the project in view, and a thin line fills as you move through the list.
   - Switching category: the rows fade out, are replaced, and come back in.

   Everything is time-based and tied to ScrollTrigger with "play, then reverse when scrolling back up".
   Nothing is pinned and the scroll is never locked.

   The CSS (work.css) already describes the FINAL state, so with prefers-reduced-motion (or no JavaScript) the
   section simply appears as it is. Only the scroll indicator (counter and line) still follows the scroll,
   because it is information, not decoration.

   Lifecycle: the heading and the rows each live in their own gsap.context(). The rows' context is rebuilt after
   every render and everything is reverted by destroy(), so initWorkScene() can run again without leaving
   duplicate ScrollTriggers behind. */

import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

let active = null;
const motionQuery = window.matchMedia('(prefers-reduced-motion: no-preference)');

/* Staggered reveal of several elements inside one timeline.
   Each element gets its own fromTo(), offset in time. A single-target fromTo() applies its start state straight
   away (so nothing flashes at its final position before the trigger) and reverses correctly when scrolling back
   up. A stagger on a multi-target tween does neither: only the first target gets its start state in time. */
function reveal(tl, targets, from, to, position) {
    if (!targets || !targets.length) return;
    const { stagger = 0, ...vars } = to;
    Array.from(targets).forEach((target, i) => {
        tl.fromTo(target, from, vars, position + i * stagger);
    });
}

export function initWorkScene() {
    if (active) active.destroy();

    const root = document.querySelector('[data-work]');
    const list = document.getElementById('work-list');
    if (!root || !list) return null;

    const bar = root.querySelector('[data-work-bar]');
    const nowNum = root.querySelector('[data-work-now-num]');
    const nowTitle = root.querySelector('[data-work-now-title]');

    let headContext = null;
    let rowsContext = null;
    let spyContext = null;

    /* ----- section heading, intro, category bar ----- */
    function buildHead() {
        headContext?.revert();
        headContext = null;
        if (!motionQuery.matches) return;

        headContext = gsap.context(() => {
            const titleInner = root.querySelector('.work__title-inner');
            const intro = root.querySelectorAll('.work__eyebrow, .work__intro');
            const tabs = root.querySelectorAll('.work-tab');

            const tl = gsap.timeline({
                defaults: { ease: 'power3.out' },
                scrollTrigger: { trigger: root.querySelector('.work__head'), start: 'top 85%', toggleActions: 'play none none reverse' },
            });

            if (titleInner) tl.fromTo(titleInner, { yPercent: 108 }, { yPercent: 0, duration: 1 }, 0);
            reveal(tl, intro, { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.7, stagger: 0.12 }, 0.2);
            reveal(tl, tabs, { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.6, stagger: 0.1 }, 0.45);
            if (bar) tl.fromTo(bar, { '--bar-line': 0 }, { '--bar-line': 1, duration: 0.9, ease: 'power2.inOut' }, 0.5);
        }, root);
    }

    /* ----- one timeline per row ----- */
    function buildRows() {
        rowsContext?.revert();
        rowsContext = null;
        if (!motionQuery.matches) return;

        rowsContext = gsap.context(() => {
            const rows = list.querySelectorAll('.work-list__item');

            rows.forEach((row, index) => {
                const fromLeft = index % 2 === 0; // text sits on the left in even positions (first row = 0)
                const side = fromLeft ? -1 : 1;
                const q = (selector) => row.querySelectorAll(selector);

                const tl = gsap.timeline({
                    defaults: { ease: 'power3.out' },
                    scrollTrigger: { trigger: row, start: 'top 80%', toggleActions: 'play none none reverse' },
                });

                reveal(tl, q('[data-rv="meta"]'), { opacity: 0, x: side * 18 }, { opacity: 1, x: 0, duration: 0.6, stagger: 0.08 }, 0);
                reveal(tl, q('[data-rv="title"]'), { yPercent: 108 }, { yPercent: 0, duration: 0.95 }, 0.08);
                reveal(tl, q('[data-rv="body"]'), { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 0.7, stagger: 0.1 }, 0.3);
                reveal(tl, q('[data-rv="tag"]'), { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.5, stagger: 0.04 }, 0.42);
                reveal(tl, q('[data-rv="fact"]'), { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.5, stagger: 0.07 }, 0.5);
                reveal(tl, q('[data-rv="action"]'), { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.5, stagger: 0.08 }, 0.62);

                // The preview is revealed by a wipe that starts on the text's side, while the picture settles inward
                const media = q('[data-rv="media"]');
                const stage = row.querySelector('.stage, .slot-frame');
                const art = row.querySelector('[data-rv="art"]');
                const wipe = fromLeft ? 'inset(0% 100% 0% 0%)' : 'inset(0% 0% 0% 100%)';
                if (stage) {
                    tl.fromTo(stage, { clipPath: wipe }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.15, ease: 'power3.inOut' }, 0.05);
                } else if (media.length) {
                    reveal(tl, media, { opacity: 0 }, { opacity: 1, duration: 0.8 }, 0.1);
                }
                if (art) tl.fromTo(art, { scale: 1.14 }, { scale: 1, duration: 1.5, ease: 'power3.out' }, 0.05);
                const tapes = q('.tape');
                reveal(tl, tapes, { opacity: 0, scale: 0.6 }, { opacity: 1, scale: 1, duration: 0.5, stagger: 0.12, ease: 'back.out(2)' }, 0.9);
            });
        }, list);
    }

    /* ----- scroll indicator: which project is in view, and how far through the list ----- */
    function buildSpy() {
        spyContext?.revert();
        spyContext = null;

        const projects = [...list.querySelectorAll('.project:not(.project--slot)')];
        if (!projects.length || !bar) return;

        const pad = (n) => String(n).padStart(2, '0');
        const setNow = (index) => {
            if (nowNum) nowNum.textContent = pad(index + 1);
            if (nowTitle) nowTitle.textContent = projects[index].dataset.title || '';
        };

        // The project "in view" is the last one whose top has passed 58% of the screen. Working it out from the
        // scroll position (not from enter/leave events) keeps it right even after a jump with the scrollbar or a link.
        let shown = -1;
        const update = () => {
            const line = window.innerHeight * 0.58;
            let index = 0;
            projects.forEach((project, i) => {
                if (project.getBoundingClientRect().top <= line) index = i;
            });
            if (index !== shown) {
                shown = index;
                setNow(index);
            }
        };

        spyContext = gsap.context(() => {
            ScrollTrigger.create({
                trigger: list,
                start: 'top bottom',
                end: 'bottom top',
                onUpdate: update,
                onRefresh: update,
            });

            const progress = (self) => bar.style.setProperty('--progress', self.progress.toFixed(4));
            ScrollTrigger.create({
                trigger: list,
                start: 'top 65%',
                end: 'bottom 55%',
                onUpdate: progress,
                onRefresh: progress,
            });
        }, list);
    }

    /* ----- category switch: rows leave, projects.js swaps them, 'work:rendered' brings the new ones in ----- */
    function onLeave(event) {
        if (!motionQuery.matches) return; // projects.js proceeds straight away
        const rows = list.querySelectorAll('.work-list__item');
        if (!rows.length) return;

        event.preventDefault();
        rowsContext?.revert(); // stop the old scroll animations before the rows are removed
        rowsContext = null;
        gsap.to(rows, {
            opacity: 0,
            y: -14,
            duration: 0.32,
            stagger: 0.06,
            ease: 'power2.in',
            overwrite: true,
            onComplete: event.detail.proceed,
        });
    }

    function onRendered() {
        buildRows();
        buildSpy();
        ScrollTrigger.refresh();
    }

    root.addEventListener('work:leave', onLeave);
    root.addEventListener('work:rendered', onRendered);

    const onMotionChange = () => {
        buildHead();
        buildRows();
        ScrollTrigger.refresh();
    };
    motionQuery.addEventListener('change', onMotionChange);

    // Web fonts change the text sizes once they arrive, so every position is measured again
    const onFontsReady = () => {
        if (active === handle) ScrollTrigger.refresh();
    };
    document.fonts?.ready.then(onFontsReady);

    // First paint: the rows are already in the page (projects.js ran first)
    buildHead();
    buildRows();
    buildSpy();

    function destroy() {
        root.removeEventListener('work:leave', onLeave);
        root.removeEventListener('work:rendered', onRendered);
        motionQuery.removeEventListener('change', onMotionChange);
        headContext?.revert();
        rowsContext?.revert();
        spyContext?.revert();
        gsap.killTweensOf(list.querySelectorAll('.work-list__item'));
        active = null;
    }

    const handle = { destroy };
    active = handle;
    return handle;
}
