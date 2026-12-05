/* contact-scene.js — the animation of the Contact scene ("a conversation waiting to happen").

   1. Headline: LET’S slides in from the left, the word slot from the right, and they meet on one line.
      Then the slot cycles through CONNECT, CHAT, BRAINSTORM, BUILD TOGETHER, CREATE SOMETHING.
      The slot is sized by a hidden "Connect" and every phrase is scaled to fit it, so the text can
      change without ever moving the layout.
   2. Hover or focus a stamp on the letter: the slot swaps to that stamp's name (EMAIL, LINKEDIN, ...).
   3. Envelope: rises, the flap opens, the letter slides out, the stamps are stuck on one by one.
      This part is scrubbed by the scrollbar, so it plays backwards when scrolling up. Nothing is pinned.

   The CSS (contact.css) already describes the FINAL scene. This file only animates *from* the closed
   envelope *to* it. With JavaScript off, or prefers-reduced-motion, visitors see the finished scene
   (the headline then just shows CONNECT, and the stamps still rename it on hover).

   Lifecycle: all tweens and ScrollTriggers live inside gsap.matchMedia(), which reverts them when the
   breakpoint or the reduced-motion setting changes. initContactScene() can be called again at any time
   without leaving duplicate ScrollTriggers (or duplicate DOM) behind. */

import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

let active = null;

const HOLD = 2.6; // seconds each rotating word stays
const motionQuery = window.matchMedia('(prefers-reduced-motion: no-preference)');

const QUERIES = {
    side: '(min-width: 40em) and (prefers-reduced-motion: no-preference)',
    stacked: '(max-width: 39.99em) and (prefers-reduced-motion: no-preference)',
};

export function initContactScene() {
    if (active) active.destroy();

    const scene = document.querySelector('[data-contact]');
    if (!scene) return null;

    const rotator = createRotator(scene);
    const unbindStamps = bindStamps(scene, rotator);
    const mm = gsap.matchMedia();

    mm.add(
        QUERIES,
        (context) => {
            const stacked = Boolean(context.conditions.stacked);
            const cleanups = [buildHeading(scene, rotator, stacked), buildEnvelope(scene), buildDecor(scene)];
            return () => cleanups.forEach((fn) => fn && fn());
        },
        scene
    );

    // Web fonts change the text widths once they arrive: measure the word slot and the triggers again
    const onFontsReady = () => {
        if (active !== handle) return;
        rotator.fit();
        ScrollTrigger.refresh();
    };
    document.fonts?.ready.then(onFontsReady);

    function destroy() {
        mm.revert();
        unbindStamps();
        rotator.destroy();
        active = null;
    }

    const handle = { destroy };
    active = handle;
    return handle;
}

/* A staggered reveal of several elements inside a timeline.
   The start state is set explicitly at time 0 for ALL targets: GSAP only pre-renders the first target of a
   staggered from()/fromTo() that sits later in a timeline, so the others would otherwise show their final
   state until the scrub reached them and then jump. */
function reveal(tl, targets, from, to, position) {
    tl.set(targets, from, 0);
    tl.to(targets, to, position);
}

/* ==========================================================================
   Text helpers
   ========================================================================== */

/* Wraps every character in a span so it can be animated alone. Returns the spans and a restore function. */
function splitChars(el) {
    const original = el.textContent;
    el.textContent = '';
    const chars = [...original].map((character) => {
        const span = document.createElement('span');
        span.className = 'ct-char';
        span.textContent = character;
        el.append(span);
        return span;
    });
    return { chars, restore: () => (el.textContent = original) };
}

/* ==========================================================================
   The rotating word
   ========================================================================== */

function createRotator(scene) {
    const rot = scene.querySelector('[data-ct-rot]');
    const ghost = rot?.querySelector('.ct-rot__ghost');
    if (!rot || !ghost) {
        const noop = () => {};
        return { setReady: noop, setInView: noop, hover: noop, unhover: noop, reset: noop, fit: noop, destroy: noop };
    }

    const originalHtml = rot.innerHTML;
    const phrases = (rot.dataset.words || 'Connect').split('|').map((text) => text.trim());
    const names = [...scene.querySelectorAll('[data-contact-word]')].map((el) => el.dataset.contactWord);

    const words = new Map(); // text → element
    let current = null;
    let index = 0;
    let ready = false;
    let inView = false;
    let hovering = false;
    let timer = null;

    // Build one element per phrase and per stamp name. Two-word phrases are set on two lines, at half
    // the size, so they fill the same box as CONNECT.
    rot.querySelectorAll('.ct-rot__word').forEach((el) => el.remove());
    [...new Set([...phrases, ...names])].forEach((text) => {
        const el = document.createElement('span');
        el.className = 'ct-rot__word';
        el.setAttribute('aria-hidden', 'true');

        const parts = text.split(' ');
        const lines = parts.length === 2 ? parts : [text];
        el.dataset.lines = String(lines.length);

        el._chars = [];
        lines.forEach((lineText) => {
            const line = document.createElement('span');
            line.className = 'ct-rot__line';
            [...lineText].forEach((character) => {
                const span = document.createElement('span');
                span.className = 'ct-char';
                span.textContent = character;
                line.append(span);
                el._chars.push(span);
            });
            el.append(line);
        });

        rot.append(el);
        words.set(text, el);
    });

    current = words.get(phrases[0]);
    current.classList.add('is-active');

    /* Scale each phrase so it fits the box that CONNECT defines */
    function fit() {
        const slotWidth = ghost.offsetWidth;
        if (!slotWidth) return;
        words.forEach((el) => {
            el.style.setProperty('--fit', '1');
            const widest = Math.max(...[...el.children].map((line) => line.offsetWidth));
            const limit = el.dataset.lines === '2' ? 0.5 : 1;
            el.style.setProperty('--fit', Math.min(limit, (slotWidth / widest) * 0.985).toFixed(4));
        });
    }

    function enter(el) {
        const chars = el._chars;
        gsap.killTweensOf(chars);
        const wasActive = el.classList.contains('is-active');
        el.classList.add('is-active');

        if (!motionQuery.matches) {
            gsap.set(chars, { clearProps: 'transform' });
            return;
        }

        if (!wasActive) gsap.set(chars, { yPercent: 130 });
        gsap.to(chars, { yPercent: 0, duration: 0.75, ease: 'power3.out', stagger: 0.03, delay: 0.14, overwrite: true });
        // blur-to-sharp on the whole word (one filter, not one per letter)
        gsap.fromTo(el, { filter: 'blur(7px)' }, { filter: 'blur(0px)', duration: 0.6, delay: 0.14, ease: 'power2.out', clearProps: 'filter', overwrite: 'auto' });
    }

    function leave(el) {
        const chars = el._chars;
        gsap.killTweensOf(chars);

        if (!motionQuery.matches) {
            el.classList.remove('is-active');
            return;
        }

        gsap.to(chars, {
            yPercent: -130,
            duration: 0.45,
            ease: 'power3.in',
            stagger: 0.02,
            overwrite: true,
            onComplete: () => {
                if (el !== current) el.classList.remove('is-active');
            },
        });
    }

    function show(el) {
        if (!el) return;
        const previous = current;
        current = el;
        words.forEach((word) => {
            if (word !== el && word.classList.contains('is-active')) leave(word);
        });
        if (previous !== el || !el.classList.contains('is-active')) enter(el);
    }

    function advance() {
        index = (index + 1) % phrases.length;
        show(words.get(phrases[index]));
        timer = gsap.delayedCall(HOLD, advance);
    }

    function sync() {
        const run = motionQuery.matches && ready && inView && !hovering && !document.hidden;
        if (run && !timer) timer = gsap.delayedCall(HOLD, advance);
        if (!run && timer) {
            timer.kill();
            timer = null;
        }
    }

    const onVisibility = () => sync();
    document.addEventListener('visibilitychange', onVisibility);
    motionQuery.addEventListener('change', sync);

    const resizeObserver = typeof ResizeObserver === 'function' ? new ResizeObserver(() => fit()) : null;
    resizeObserver?.observe(ghost);
    fit();

    return {
        setReady(value) {
            ready = value;
            sync();
        },
        setInView(value) {
            inView = value;
            sync();
        },
        /* a stamp is hovered or focused: its name takes over the slot */
        hover(name) {
            const el = words.get(name);
            if (!el) return;
            hovering = true;
            sync();
            show(el);
        },
        unhover() {
            if (!hovering) return;
            hovering = false;
            show(words.get(phrases[index]));
            sync();
        },
        reset() {
            index = 0;
            hovering = false;
            sync();
            words.forEach((word) => {
                gsap.killTweensOf(word._chars);
                gsap.set(word._chars, { clearProps: 'transform' });
                word.classList.remove('is-active');
            });
            current = words.get(phrases[0]);
            current.classList.add('is-active');
        },
        fit,
        destroy() {
            if (timer) timer.kill();
            words.forEach((word) => gsap.killTweensOf(word._chars));
            document.removeEventListener('visibilitychange', onVisibility);
            motionQuery.removeEventListener('change', sync);
            resizeObserver?.disconnect();
            rot.innerHTML = originalHtml;
        },
    };
}

/* Stamps ↔ headline (and the P.S. caption on the letter, which still works when the headline is off-screen) */
function bindStamps(scene, rotator) {
    const stamps = [...scene.querySelectorAll('[data-contact-word]')];
    const caption = scene.querySelector('[data-ct-caption]');
    const fallback = caption?.dataset.default || '';
    const cleanups = [];

    const on = (stamp) => {
        const name = stamp.dataset.contactWord;
        rotator.hover(name);
        if (caption) {
            caption.textContent = `→ ${name}`;
            caption.classList.add('is-name');
        }
    };

    const off = () => {
        rotator.unhover();
        if (caption) {
            caption.textContent = fallback;
            caption.classList.remove('is-name');
        }
    };

    stamps.forEach((stamp) => {
        const enter = () => on(stamp);
        stamp.addEventListener('pointerenter', enter);
        stamp.addEventListener('pointerleave', off);
        stamp.addEventListener('focus', enter);
        stamp.addEventListener('blur', off);
        cleanups.push(() => {
            stamp.removeEventListener('pointerenter', enter);
            stamp.removeEventListener('pointerleave', off);
            stamp.removeEventListener('focus', enter);
            stamp.removeEventListener('blur', off);
        });
    });

    return () => cleanups.forEach((fn) => fn());
}

/* ==========================================================================
   Headline entrance
   ========================================================================== */

function buildHeading(scene, rotator, stacked) {
    const title = scene.querySelector('[data-ct-title]');
    const letEl = scene.querySelector('[data-ct-let]');
    const slot = scene.querySelector('[data-ct-slot]');
    const stroke = scene.querySelector('[data-ct-stroke]');
    const lead = scene.querySelector('[data-ct-lead]');
    if (!title || !letEl || !slot) return null;

    const letters = splitChars(letEl);
    const slotChars = slot.querySelectorAll('.ct-rot__word.is-active .ct-char');

    // On a phone the words have less room, so they travel a shorter way and fade in
    const travel = stacked ? 0.5 : 0.72;

    const tl = gsap.timeline({
        defaults: { ease: 'power4.out' },
        scrollTrigger: {
            trigger: title,
            start: 'top 88%',
            toggleActions: 'play none none reverse',
            invalidateOnRefresh: true,
            onLeaveBack: () => {
                rotator.setReady(false);
                rotator.reset();
            },
        },
        onComplete: () => rotator.setReady(true),
    });

    tl.fromTo(letEl, { x: () => -window.innerWidth * travel, opacity: stacked ? 0 : 1 }, { x: 0, opacity: 1, duration: 1.5 }, 0);
    tl.fromTo(slot, { x: () => window.innerWidth * travel, opacity: stacked ? 0 : 1 }, { x: 0, opacity: 1, duration: 1.5 }, 0);

    // a little character-level momentum: the letters straighten up as they arrive
    reveal(tl, letters.chars, { skewX: -16, yPercent: 14 }, { skewX: 0, yPercent: 0, duration: 1.2, stagger: 0.05, ease: 'back.out(1.5)' }, 0.1);
    reveal(tl, slotChars, { skewX: 16, yPercent: 14 }, { skewX: 0, yPercent: 0, duration: 1.2, stagger: 0.045, ease: 'back.out(1.5)' }, 0.15);

    if (stroke) {
        tl.fromTo(stroke, { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 0.9, ease: 'power2.inOut' }, 1.15);
    }

    // The words only change while the headline is on screen
    const visibility = ScrollTrigger.create({
        trigger: title,
        start: 'top 96%',
        end: 'bottom 4%',
        onToggle: (self) => rotator.setInView(self.isActive),
    });

    const leadTween = lead
        ? gsap.fromTo(
            lead,
            { y: 18, opacity: 0 },
            {
                y: 0,
                opacity: 1,
                duration: 0.8,
                ease: 'power3.out',
                scrollTrigger: { trigger: lead, start: 'top 90%', toggleActions: 'play none none reverse' },
            }
        )
        : null;

    return () => {
        visibility.kill();
        leadTween?.kill();
        letters.restore();
    };
}

/* ==========================================================================
   Envelope, flap, letter, stamps (scrubbed, reversible)
   ========================================================================== */

function buildEnvelope(scene) {
    const stage = scene.querySelector('[data-ct-stage]');
    const env = scene.querySelector('[data-ct-env]');
    const flap = scene.querySelector('[data-ct-flap]');
    const seal = scene.querySelector('[data-ct-seal]');
    const clip = scene.querySelector('[data-ct-clip]');
    const letter = scene.querySelector('[data-ct-letter]');
    if (!stage || !env || !flap || !clip || !letter) return null;

    const stamps = scene.querySelectorAll('[data-ct-stamps] .stamp');
    const letterBits = letter.querySelectorAll('.ct-letter__hello, .ct-letter__text, .ct-letter__ps');
    const aside = scene.querySelector('[data-ct-aside]');
    const asidePaths = scene.querySelectorAll('[data-ct-aside-path]');
    const copy = scene.querySelector('.ct-copy');

    const flapOpen = Number(gsap.getProperty(flap, 'rotationX')) || 138; // the final angle comes from the CSS
    gsap.set(flap, { zIndex: 4 }); // closed: the flap lies over the front of the envelope

    // The letter starts tucked inside the envelope. These two read the real sizes, so they stay right on every screen.
    const reserve = () => clip.offsetHeight - env.offsetHeight;
    const closedOffset = () => reserve() + env.offsetHeight - letter.offsetHeight - 8 - letter.offsetTop;

    // Navigation links scroll with scrollIntoView(), which respects scroll-margin-top. Setting it here makes
    // "Contact" land on the finished scene (headline + open envelope) instead of the top of the page.
    // It is measured again on every ScrollTrigger refresh, so it stays right after resizes and font loads.
    const setLanding = (self) => {
        const padding = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
        const sceneTop = scene.getBoundingClientRect().top + window.scrollY;
        scene.style.scrollMarginTop = `${Math.round(sceneTop - padding - self.end)}px`;
    };

    const tl = gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: {
            trigger: stage,
            // clamp(): the range can never reach past the end of the page, so the letter always finishes opening
            start: 'clamp(top 85%)',
            end: 'clamp(top 28%)',
            scrub: 0.7,
            invalidateOnRefresh: true,
            onRefresh: setLanding,
        },
    });

    // 1. the envelope rises into view
    tl.fromTo(env, { y: 90, opacity: 0, scale: 0.94, rotation: -2.5 }, { y: 0, opacity: 1, scale: 1, rotation: 0, duration: 3, ease: 'power2.out' }, 0);

    // 2. the seal gives a little, then the flap opens
    if (seal) {
        tl.to(seal, { scale: 1.12, rotation: -14, duration: 0.5, ease: 'power1.out' }, 2.7);
        tl.to(seal, { scale: 1, rotation: 0, duration: 0.5, ease: 'power1.in' }, 3.2);
    }
    tl.fromTo(flap, { rotationX: 0 }, { rotationX: flapOpen, duration: 3, ease: 'power2.inOut' }, 3);
    tl.set(flap, { zIndex: 1 }, 4.4); // half-way over, it goes behind the letter

    // 3. the letter is pulled out: it is only revealed above the envelope as it rises
    tl.fromTo(clip, { clipPath: () => `inset(${reserve()}px -30px 0px -30px)` }, { clipPath: 'inset(0px -30px 0px -30px)', duration: 3.4, ease: 'power2.inOut' }, 4.7);
    tl.fromTo(letter, { y: closedOffset, rotation: -2 }, { y: 0, rotation: 0.6, duration: 3.4, ease: 'power3.inOut' }, 4.7);

    // 4. the words on the letter, then the stamps are stuck on one after another
    if (letterBits.length) {
        reveal(tl, letterBits, { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.9, stagger: 0.25 }, 7.1);
    }
    if (stamps.length) {
        reveal(tl, stamps, { opacity: 0, y: 18, scale: 0.55 }, { opacity: 1, y: 0, scale: 1, duration: 0.9, stagger: 0.2, ease: 'back.out(1.8)' }, 7.5);
    }

    // 5. small handwritten aside + the copy link
    if (aside) tl.fromTo(aside, { opacity: 0 }, { opacity: 1, duration: 0.8 }, 8.1);
    if (asidePaths.length) reveal(tl, asidePaths, { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 0.8, stagger: 0.5, ease: 'power1.inOut' }, 8.4);
    if (copy) tl.fromTo(copy, { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: 0.7 }, 8.4);

    // Keyboard users: the stamps are real links even while the envelope is closed. Focusing one jumps the page
    // to the point where the letter is fully out, so the focus ring is never on something hidden.
    const onFocusIn = (event) => {
        if (!event.target.closest('[data-ct-stamps], .ct-copy')) return;
        const st = tl.scrollTrigger;
        if (st && st.progress < 0.98) window.scrollTo({ top: st.end + 2, behavior: 'instant' });
    };
    scene.addEventListener('focusin', onFocusIn);

    return () => {
        scene.removeEventListener('focusin', onFocusIn);
        scene.style.removeProperty('scroll-margin-top');
    };
}

/* ==========================================================================
   Hand-made details drift at slightly different speeds
   ========================================================================== */

function buildDecor(scene) {
    scene.querySelectorAll('[data-ct-depth]').forEach((el) => {
        const depth = Number(el.dataset.ctDepth) || 0.3;
        gsap.fromTo(
            el,
            { yPercent: -depth * 40 },
            {
                yPercent: depth * 40,
                ease: 'none',
                scrollTrigger: { trigger: scene, start: 'top bottom', end: 'bottom bottom', scrub: true },
            }
        );
    });
    return null;
}
