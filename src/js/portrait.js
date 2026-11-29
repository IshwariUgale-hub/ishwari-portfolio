/* portrait.js — About section portrait interactions.
 *
 * Both themes now use the original grayscale photograph directly in the DOM
 * (no WebGL, no stippling). This keeps the portrait clean and recognisable.
 *
 * What this module still provides:
 *  - Subtle mouse-parallax micro-drift on "HI, I'M" and "ISHWARI." (desktop only)
 *  - Soft scale/brightness pulse on the portrait on hover
 *  - Theme-change awareness (drives the CSS [data-theme] attribute, nothing else)
 */

import gsap from 'gsap';

let activePortrait = null;

export function initPortrait() {
    if (activePortrait) activePortrait.destroy();

    const stage       = document.querySelector('[data-about-stage]');
    const portraitWrap = stage?.querySelector('[data-stage-portrait]');
    const photoEl     = portraitWrap?.querySelector('.about-stage__photo');
    const hiEl        = stage?.querySelector('[data-stage-hi]');
    const nameEl      = stage?.querySelector('[data-stage-name]');

    if (!stage || !portraitWrap) return null;

    // No WebGL — make sure any leftover class is removed
    portraitWrap.classList.remove('is-webgl');

    const reducedQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const mobileQuery  = window.matchMedia('(max-width: 767px), (pointer: coarse)');

    const canParallax = () => !reducedQuery.matches && !mobileQuery.matches;

    // Smooth quickTo targets for the text parallax
    const hiXTo   = hiEl   ? gsap.quickTo(hiEl,   'x', { duration: 0.72, ease: 'power3.out' }) : null;
    const hiYTo   = hiEl   ? gsap.quickTo(hiEl,   'y', { duration: 0.72, ease: 'power3.out' }) : null;
    const nameXTo = nameEl ? gsap.quickTo(nameEl, 'x', { duration: 0.65, ease: 'power3.out' }) : null;
    const nameYTo = nameEl ? gsap.quickTo(nameEl, 'y', { duration: 0.65, ease: 'power3.out' }) : null;

    // Portrait hover — very subtle brightness lift, no distortion
    let hoverTween = null;
    const onPortraitEnter = () => {
        if (reducedQuery.matches) return;
        hoverTween?.kill();
        hoverTween = gsap.to(portraitWrap, {
            '--portrait-brightness': 1.06,
            duration: 0.55,
            ease: 'power2.out',
        });
    };
    const onPortraitLeave = () => {
        hoverTween?.kill();
        hoverTween = gsap.to(portraitWrap, {
            '--portrait-brightness': 1,
            duration: 0.7,
            ease: 'power2.inOut',
        });
    };

    const onStageMove = (e) => {
        if (e.pointerType === 'touch' || reducedQuery.matches) return;
        if (!canParallax()) return;

        const r  = stage.getBoundingClientRect();
        const nx = (e.clientX - r.left)  / Math.max(r.width,  1) - 0.5;
        const ny = (e.clientY - r.top)   / Math.max(r.height, 1) - 0.5;

        hiXTo?.(nx * 9);
        hiYTo?.(ny * 6);
        nameXTo?.(nx * 13);
        nameYTo?.(ny * 7);
    };

    const onStageLeave = () => {
        hiXTo?.(0);   hiYTo?.(0);
        nameXTo?.(0); nameYTo?.(0);
    };

    stage.addEventListener('pointermove', onStageMove,    { passive: true });
    stage.addEventListener('pointerleave', onStageLeave);
    portraitWrap.addEventListener('pointerenter', onPortraitEnter);
    portraitWrap.addEventListener('pointerleave',  onPortraitLeave);

    function destroy() {
        stage.removeEventListener('pointermove',  onStageMove);
        stage.removeEventListener('pointerleave', onStageLeave);
        portraitWrap.removeEventListener('pointerenter', onPortraitEnter);
        portraitWrap.removeEventListener('pointerleave',  onPortraitLeave);
        hoverTween?.kill();
        hiXTo?.(0);   hiYTo?.(0);
        nameXTo?.(0); nameYTo?.(0);
        portraitWrap.classList.remove('is-webgl');
        activePortrait = null;
    }

    activePortrait = { destroy };
    return activePortrait;
}
