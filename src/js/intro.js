/* intro.js: the page is assembled from paper, then the pieces slide away. Once per session. */
import { gsap } from 'gsap';

export function initIntro() {
    const loader = document.querySelector('[data-loader]');
    if (!loader) return;
    let seen = false;
    try { seen = sessionStorage.getItem('assembled'); sessionStorage.setItem('assembled', '1'); } catch { /* private mode */ }
    if (seen || (location.hash && location.hash !== '#home') || matchMedia('(prefers-reduced-motion: reduce)').matches) return loader.remove();

    const paper = loader.querySelectorAll('i');
    const away = [[-120, -40], [120, -30], [-100, 90], [110, 80], [0, -140]];
    gsap.timeline({ onComplete: () => loader.remove() })
        .from(paper, { xPercent: (i) => away[i][0], yPercent: (i) => away[i][1], rotation: (i) => (i % 2 ? 40 : -40), duration: 0.7, stagger: 0.07, ease: 'back.out(1.2)' })
        .from(loader.querySelector('p'), { scale: 1.5, opacity: 0, duration: 0.45, ease: 'power3.out' }, 0.45)
        .to(loader.querySelector('p'), { y: -30, opacity: 0, duration: 0.3 }, '+=0.2')
        .to(paper, { xPercent: (i) => away[i][0] * 1.5, yPercent: (i) => away[i][1] * 1.5, rotation: (i) => (i % 2 ? -25 : 25), duration: 0.8, ease: 'power3.inOut', stagger: 0.04 }, '<')
        .to(loader, { backgroundColor: 'transparent', duration: 0.5 }, '<0.1')
        .from('.collage .bit', { scale: 0.6, opacity: 0, duration: 0.6, stagger: 0.05, ease: 'back.out(1.7)' }, '<0.2');
    setTimeout(() => loader.remove(), 5000);
}
