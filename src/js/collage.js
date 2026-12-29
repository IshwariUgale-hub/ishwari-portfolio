/* collage.js: pointer depth, scroll parallax and section entrances for the scrapbook layers. */
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

export function initCollage() {
    gsap.matchMedia().add('(prefers-reduced-motion: no-preference)', () => {
        const bits = gsap.utils.toArray('[data-depth]');
        const move = (e) => {
            const x = e.clientX / innerWidth - 0.5, y = e.clientY / innerHeight - 0.5;
            bits.forEach((b) => gsap.to(b, { x: x * b.dataset.depth, y: y * b.dataset.depth, duration: 0.9, overwrite: 'auto' }));
        };
        if (matchMedia('(pointer: fine)').matches) addEventListener('pointermove', move);

        gsap.to('.collage', { yPercent: -18, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: 0.8 } });
        const enter = (targets, trigger, from) => gsap.from(targets, { ...from, duration: 0.9, stagger: 0.1, ease: 'power3.out', scrollTrigger: { trigger, start: 'top 80%', once: true } });
        enter('.frame .bit', '.about-stage', { scale: 0, rotation: -60, ease: 'back.out(1.6)' });
        enter('.about-col--story', '.about-grid', { xPercent: -8, rotation: -3, opacity: 0 });
        enter('.about-col--craft', '.about-grid', { xPercent: 8, rotation: 3, opacity: 0 });
        // enter('.about-profile__cell', '.about-profile', { y: 60, rotationX: -80, opacity: 0, transformOrigin: 'top' });
        return () => removeEventListener('pointermove', move);
    });
}
