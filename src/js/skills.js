/* skills.js — the scroll-driven choreography of the Skills scene.

   What happens as the scene scrolls into view (all scrubbed by the scrollbar, nothing autoplays,
   nothing is pinned, and scrolling back up plays it in reverse):

     1. the yellow sticky note drops onto the desk and its handwriting inks in
     2. the closed navy notebook rises
     3. the cover turns on the spine: its back is the left page, the right page is revealed
     4. the book recentres as it opens, its shadow grows
     5. titles, group labels and underlines appear, then every skill tag, one after another

   The CSS (skills.css) already describes the FINAL open state. This file only animates *from* the
   closed state *to* that state, so with JavaScript off, or with prefers-reduced-motion, visitors
   just see the open notebook.

   Lifecycle: every tween and ScrollTrigger is created inside gsap.matchMedia(), which reverts them
   when the breakpoint or the reduced-motion setting changes. initSkills() can therefore be called
   again at any time without leaving duplicate ScrollTriggers behind. */

import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

let active = null;

/* The scene is a side-by-side spread from 46em up, and two stacked pages on phones (see skills.css). */
const QUERIES = {
    side: '(min-width: 46em) and (prefers-reduced-motion: no-preference)',
    stacked: '(max-width: 45.99em) and (prefers-reduced-motion: no-preference)',
};

export function initSkills() {
    if (active) active.destroy();

    const scene = document.querySelector('[data-skills]');
    if (!scene) return null;

    const pick = (selector) => scene.querySelector(selector);
    const pickAll = (selector) => Array.from(scene.querySelectorAll(selector));

    const stage = pick('[data-skills-stage]');
    const book = pick('[data-skills-book]');
    const leaf = pick('[data-skills-leaf]');
    if (!stage || !book || !leaf) return null;

    const parts = {
        art: pick('[data-skills-art]'),
        note: pick('[data-skills-note]'),
        noteTitle: pick('[data-note-title]'),
        noteArrow: pickAll('[data-note-arrow]'),
        ground: pick('[data-skills-ground]'),
        frontShade: pick('[data-skills-front-shade]'),
        backShade: pick('[data-skills-back-shade]'),
        cast: pick('[data-skills-cast]'),
        titles: pickAll('[data-nb-title]'),
        labels: pickAll('[data-nb-label]'),
        rules: pickAll('[data-nb-rule]'),
        tagsLeft: pickAll('[data-nb-tag="left"]'),
        tagsRight: pickAll('[data-nb-tag="right"]'),
    };

    const mm = gsap.matchMedia();

    mm.add(
        QUERIES,
        (context) => {
            const stacked = Boolean(context.conditions.stacked);
            buildDesk(scene, parts);
            buildNotebook(stage, book, leaf, parts, stacked);
        },
        scene
    );

    // Web fonts change the tags' size once they arrive, so positions are measured again
    const onFontsReady = () => {
        if (active === handle) ScrollTrigger.refresh();
    };
    document.fonts?.ready.then(onFontsReady);

    function destroy() {
        mm.revert();
        active = null;
    }

    const handle = { destroy };
    active = handle;
    return handle;
}

/* The pastel desk drifts very slightly against the page, so it feels like a separate sheet of paper. */
function buildDesk(scene, { art }) {
    if (!art) return;

    gsap.fromTo(
        art,
        { yPercent: -3 },
        {
            yPercent: 3,
            ease: 'none',
            scrollTrigger: {
                trigger: scene,
                start: 'top bottom',
                end: 'bottom top',
                scrub: true,
            },
        }
    );
}

/* Sticky note + notebook, as one scrubbed timeline.
   The trigger range is chosen so the animation is already complete when someone lands on #skills
   through the navigation, and the open book stays still while it is being read. */
function buildNotebook(stage, book, leaf, parts, stacked) {
    const { note, noteTitle, noteArrow, ground, frontShade, backShade, cast } = parts;

    const tl = gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: {
            trigger: stage,
            start: 'top 92%',
            end: 'top 35%',
            scrub: 0.7,
            invalidateOnRefresh: true,
        },
    });

    /* ----- 1. Sticky note: drops in, then the lettering inks in and the arrow is drawn ----- */
    if (note) {
        tl.fromTo(
            note,
            { yPercent: -45, rotation: -12, scale: 1.12, opacity: 0 },
            { yPercent: 0, rotation: 0, scale: 1, opacity: 1, duration: 2.2, ease: 'power3.out' },
            0.4
        );
    }

    if (noteTitle) {
        // The lettering starts as an outline (the CSS adds a thin stroke) and fills with its own ink colour
        const [r, g, b] = (getComputedStyle(noteTitle).color.match(/[\d.]+/g) || [14, 102, 87]).slice(0, 3);
        tl.fromTo(
            noteTitle,
            { color: `rgba(${r}, ${g}, ${b}, 0)` },
            { color: `rgba(${r}, ${g}, ${b}, 1)`, duration: 1.4, ease: 'power1.inOut' },
            1.4
        );
    }

    if (noteArrow.length) {
        tl.fromTo(
            noteArrow,
            { strokeDashoffset: 1 },
            { strokeDashoffset: 0, duration: 0.9, stagger: 0.7, ease: 'power1.inOut' },
            2.0
        );
    }

    /* ----- 2. The closed book rises (it sits in the right half of its box, so it is shifted to the middle) ----- */
    const closed = stacked ? { xPercent: 0, yPercent: -25 } : { xPercent: -25, yPercent: 0 };
    const open = { xPercent: 0, yPercent: 0 };

    tl.fromTo(
        book,
        { ...closed, y: 90, rotation: -4, scale: 0.92, opacity: 0 },
        { ...closed, y: 0, rotation: -2, scale: 0.95, opacity: 1, duration: 2.6, ease: 'power2.out' },
        0
    );

    /* ----- 3 + 4. The cover turns on the spine while the book recentres and settles ----- */
    tl.to(book, { ...open, rotation: 0, scale: 1, duration: 4.2, ease: 'power2.inOut' }, 2.6);

    tl.to(leaf, stacked ? { rotationX: 180, duration: 4.2, ease: 'power2.inOut' } : { rotationY: -180, duration: 4.2, ease: 'power2.inOut' }, 2.6);

    // Light and shadow while it turns: the cover darkens as it leaves the light, the page it uncovers is
    // shaded by it, and the inside of the leaf brightens as it lands.
    if (frontShade) tl.to(frontShade, { opacity: 1, duration: 2.1, ease: 'sine.in' }, 2.6);
    if (backShade) tl.fromTo(backShade, { opacity: 0.9 }, { opacity: 0, duration: 2.1, ease: 'sine.out' }, 4.7);
    if (cast) {
        tl.fromTo(cast, { opacity: 0 }, { opacity: 0.9, duration: 2.1, ease: 'sine.in' }, 2.6);
        tl.to(cast, { opacity: 0, duration: 2.1, ease: 'sine.out' }, 4.7);
    }

    if (ground) {
        tl.fromTo(
            ground,
            stacked ? { opacity: 0.5 } : { scaleX: 0.5, opacity: 0.6, transformOrigin: '75% 50%' },
            stacked ? { opacity: 1, duration: 4.2, ease: 'power2.inOut' } : { scaleX: 1, opacity: 1, duration: 4.2, ease: 'power2.inOut' },
            2.6
        );
    }

    /* ----- 5. The pages get written on ----- */
    if (parts.titles.length) {
        tl.from(parts.titles, { opacity: 0, y: 12, rotation: -2, duration: 0.9, stagger: 0.4, ease: 'power2.out' }, 5.9);
    }

    if (parts.labels.length) {
        tl.from(parts.labels, { opacity: 0, x: -10, duration: 0.7, stagger: 0.45, ease: 'power2.out' }, 6.1);
    }

    if (parts.rules.length) {
        tl.from(parts.rules, { scaleX: 0, duration: 0.8, stagger: 0.45, ease: 'power2.inOut' }, 6.4);
    }

    const tagFrom = { opacity: 0, y: 14, scale: 0.85, duration: 0.8, ease: 'back.out(1.6)' };
    if (parts.tagsLeft.length) tl.from(parts.tagsLeft, { ...tagFrom, stagger: 0.09 }, 6.3);
    if (parts.tagsRight.length) tl.from(parts.tagsRight, { ...tagFrom, stagger: 0.07 }, 6.4);
}
