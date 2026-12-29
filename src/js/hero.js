/* hero.js — orchestrates the fluid WebGL background and GSAP editorial typography.

   1) Mounts the Three.js fluid shader scene (with CSS gradient wash fallback)
   2) Runs smooth GSAP masked-line transitions across the hero role phrases
   3) Feeds subtle pointer coordinates into the fluid shader
   4) Pauses background motion & phrase cycling when off-screen, hidden, or
      when reduced motion is active, and syncs live with theme/motion switches. */

import gsap from 'gsap';
import { createScene } from './scene.js';

const root = document.documentElement;
const PHRASE_HOLD_SECONDS = 3.6;

let activeHero = null;

export function initHero() {
    if (activeHero) activeHero.destroy();

    const hero = document.getElementById('home');
    const visual = hero?.querySelector('[data-hero-canvas]');
    if (!hero || !visual) return null;

    const phrases = Array.from(hero.querySelectorAll('[data-hero-phrase]'));
    const reveals = Array.from(hero.querySelectorAll('[data-hero-reveal]'));

    const reducedQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const mobileQuery = window.matchMedia('(max-width: 767px), (pointer: coarse)');

    let scene = null;
    let inView = true;
    let tabVisible = !document.hidden;
    let animating = false;
    let dragging = false;
    let stillDrawn = false;

    let currentPhraseIndex = 0;
    let cycleCall = null;
    let transitionTl = null;
    let introPlayed = false;

    /* ----- WebGL fluid scene ----- */

    function buildScene() {
        return; // ink background switched off: the hero is now paper (scrapbook.css)
        const isMobile = mobileQuery.matches;
        try {
            scene = createScene(visual, {
                pixelRatioCap: isMobile ? 1.5 : 2,
                isMobile,
                theme: root.getAttribute('data-theme') || 'light',
            });
            visual.classList.add('is-webgl');
        } catch (error) {
            scene = null;
            visual.classList.remove('is-webgl');
            console.warn('Hero fluid WebGL unavailable, using CSS atmospheric fallback.', error);
        }
    }

    function teardownScene() {
        if (scene) scene.dispose();
        scene = null;
        animating = false;
        dragging = false;
        stillDrawn = false;
        visual.classList.remove('is-webgl');
    }

    /* ----- GSAP editorial phrase transitions ----- */

    function linesOf(phrase) {
        return Array.from(phrase.querySelectorAll('.hero__line-inner'));
    }

    function killTypographyAnimations() {
        cycleCall?.kill();
        cycleCall = null;
        transitionTl?.kill();
        transitionTl = null;
        gsap.killTweensOf(reveals);
        phrases.forEach((phrase) => gsap.killTweensOf([phrase, ...linesOf(phrase)]));
    }

    function snapToStaticPhrase(index = 0) {
        killTypographyAnimations();
        currentPhraseIndex = index;

        gsap.set(reveals, { clearProps: 'transform,opacity' });

        phrases.forEach((phrase, i) => {
            const isCurrent = i === index;
            phrase.classList.toggle('is-active', isCurrent);
            gsap.set(phrase, {
                autoAlpha: isCurrent ? 1 : 0,
            });
            gsap.set(linesOf(phrase), {
                yPercent: 0,
                opacity: isCurrent ? 1 : 0,
                clearProps: 'transform',
            });
        });
    }

    function scheduleNextPhrase() {
        cycleCall?.kill();
        if (!motionAllowed() || !inView || !tabVisible || phrases.length < 2) return;
        cycleCall = gsap.delayedCall(PHRASE_HOLD_SECONDS, advancePhrase);
    }

    function advancePhrase() {
        if (!motionAllowed() || !inView || !tabVisible || phrases.length < 2) return;

        const outgoingIndex = currentPhraseIndex;
        const incomingIndex = (currentPhraseIndex + 1) % phrases.length;
        const outgoing = phrases[outgoingIndex];
        const incoming = phrases[incomingIndex];
        const outLines = linesOf(outgoing);
        const inLines = linesOf(incoming);

        currentPhraseIndex = incomingIndex;

        transitionTl?.kill();
        transitionTl = gsap.timeline({
            onComplete: () => {
                outgoing.classList.remove('is-active');
                gsap.set(outgoing, { autoAlpha: 0 });
                scheduleNextPhrase();
            },
        });

        incoming.classList.add('is-active');
        gsap.set(incoming, { autoAlpha: 1 });
        gsap.set(inLines, { yPercent: 108, opacity: 0 });

        transitionTl
            .to(outLines, {
                yPercent: -108,
                opacity: 0,
                duration: 0.72,
                ease: 'power3.inOut',
                stagger: 0.08,
            })
            .to(
                inLines,
                {
                    yPercent: 0,
                    opacity: 1,
                    duration: 0.96,
                    ease: 'power4.out',
                    stagger: 0.1,
                },
                '-=0.36'
            );
    }

    function playIntro() {
        if (!phrases.length) return;
        const firstPhrase = phrases[0];
        const firstLines = linesOf(firstPhrase);
        const wordmark = document.querySelector('.wordmark');

        snapToStaticPhrase(0);

        if (!motionAllowed()) return;

        introPlayed = true;
        gsap.set(reveals, { y: 18, opacity: 0 });
        gsap.set(firstLines, { yPercent: 112, opacity: 0 });
        if (wordmark) gsap.set(wordmark, { y: -8, opacity: 0 });

        transitionTl = gsap.timeline({
            onComplete: scheduleNextPhrase,
        });

        // First-load subtle spring settle (never repeated on scroll)
        transitionTl.to(firstLines, {
            yPercent: 0,
            opacity: 1,
            duration: 1.15,
            ease: 'back.out(1.38)',
            stagger: 0.12,
        });

        if (wordmark) {
            transitionTl.to(
                wordmark,
                {
                    y: 0,
                    opacity: 1,
                    duration: 0.75,
                    ease: 'power3.out',
                    clearProps: 'transform,opacity',
                },
                '-=0.95'
            );
        }

        transitionTl.to(
            reveals,
            {
                y: 0,
                opacity: 1,
                duration: 0.85,
                ease: 'power3.out',
                stagger: 0.1,
                clearProps: 'transform,opacity',
            },
            '-=0.72'
        );
    }

    /* ----- Motion & visibility synchronization ----- */

    function motionAllowed() {
        return !reducedQuery.matches;
    }

    function sync() {
        const canAnimate = motionAllowed() && inView && tabVisible;

        if (!motionAllowed()) {
            snapToStaticPhrase(0);
            if (scene) {
                scene.stop();
                scene.releasePointer();
                animating = false;
                if (!stillDrawn) {
                    scene.renderStill();
                    stillDrawn = true;
                }
            }
            return;
        }

        stillDrawn = false;

        if (canAnimate) {
            if (scene) {
                scene.start();
                animating = true;
            }
            if (!introPlayed) {
                playIntro();
            } else if (!transitionTl?.isActive() && !cycleCall) {
                scheduleNextPhrase();
            }
        } else {
            cycleCall?.kill();
            cycleCall = null;
            if (transitionTl?.isActive()) {
                transitionTl.progress(1);
            }
            if (scene) {
                scene.stop();
                scene.releasePointer();
                animating = false;
            }
        }
    }

    /* ----- Pointer input ----- */

    function toLocal(event) {
        const rect = visual.getBoundingClientRect();
        return [event.clientX - rect.left, event.clientY - rect.top];
    }

    function onPointerMove(event) {
        if (!scene || !animating) return;
        if (event.pointerType === 'touch' && !dragging) return;
        scene.setPointer(...toLocal(event));
    }

    function onPointerDown(event) {
        if (!scene || !animating || event.pointerType !== 'touch') return;
        dragging = true;
        scene.setPointer(...toLocal(event));
    }

    function onPointerEnd(event) {
        if (!scene) return;
        if (event.pointerType === 'touch') dragging = false;
        scene.releasePointer();
    }

    /* ----- Listeners ----- */

    const onMotionChange = () => sync();
    const onThemeChange = (event) => scene?.setTheme(event.detail?.theme);
    const onVisibilityChange = () => {
        tabVisible = !document.hidden;
        sync();
    };
    const onMobileChange = () => {
        teardownScene();
        buildScene();
        sync();
    };

    hero.addEventListener('pointermove', onPointerMove, { passive: true });
    hero.addEventListener('pointerdown', onPointerDown, { passive: true });
    hero.addEventListener('pointerup', onPointerEnd);
    hero.addEventListener('pointercancel', onPointerEnd);
    hero.addEventListener('pointerleave', onPointerEnd);

    window.addEventListener('themechange', onThemeChange);
    document.addEventListener('visibilitychange', onVisibilityChange);
    reducedQuery.addEventListener('change', onMotionChange);
    mobileQuery.addEventListener('change', onMobileChange);

    let observer = null;
    if ('IntersectionObserver' in window) {
        observer = new IntersectionObserver(
            (entries) => {
                inView = entries[entries.length - 1].isIntersecting;
                sync();
            },
            { threshold: 0 }
        );
        observer.observe(hero);
    }

    /* ----- Initialize ----- */

    buildScene();
    sync();

    function destroy() {
        hero.removeEventListener('pointermove', onPointerMove);
        hero.removeEventListener('pointerdown', onPointerDown);
        hero.removeEventListener('pointerup', onPointerEnd);
        hero.removeEventListener('pointercancel', onPointerEnd);
        hero.removeEventListener('pointerleave', onPointerEnd);
        window.removeEventListener('themechange', onThemeChange);
        document.removeEventListener('visibilitychange', onVisibilityChange);
        reducedQuery.removeEventListener('change', onMotionChange);
        mobileQuery.removeEventListener('change', onMobileChange);
        observer?.disconnect();
        killTypographyAnimations();
        teardownScene();
        activeHero = null;
    }

    activeHero = { destroy };
    return activeHero;
}
