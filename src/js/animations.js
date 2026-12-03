/* animations.js — Phase 5: GSAP + ScrollTrigger section reveals and
   scroll-linked ambient atmosphere without section overlap or ghosting. */

import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

let activeAnimations = null;

export function initAnimations() {
    if (activeAnimations) activeAnimations.destroy();

    const reducedQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    let ctx = null;

    function setup() {
        if (ctx) ctx.revert();

        if (reducedQuery.matches) {
            ctx = null;
            return;
        }

        ctx = gsap.context(() => {
            const atmosphere = document.querySelector('.page-atmosphere');
            if (atmosphere) {
                ScrollTrigger.create({
                    trigger: document.documentElement,
                    start: 'top top',
                    end: 'bottom bottom',
                    scrub: 0.6,
                    onUpdate: (self) => {
                        const p = self.progress;
                        const x = 52 - Math.sin(p * Math.PI * 1.5) * 16;
                        const y = 22 + p * 46;
                        atmosphere.style.setProperty('--atmo-x', `${x.toFixed(1)}%`);
                        atmosphere.style.setProperty('--atmo-y', `${y.toFixed(1)}%`);
                    },
                });
            }

            // Section headers: mono index fades in, its hairline draws, then the title rises
            gsap.utils.toArray('.section-head').forEach((head) => {
                const index = head.querySelector('.section-head__index');
                const line = head.querySelector('.section-head__line');
                const title = head.querySelector('.section-head__title');
                if (!index && !title) return;

                const fromRight = head.classList.contains('section-head--right');
                const tl = gsap.timeline({
                    scrollTrigger: {
                        trigger: head,
                        start: 'top 88%',
                        once: true,
                    },
                });

                if (index) {
                    tl.from(index, {
                        y: 10,
                        opacity: 0,
                        duration: 0.55,
                        ease: 'power3.out',
                        clearProps: 'transform,opacity',
                    });
                }

                if (line) {
                    tl.from(
                        line,
                        {
                            scaleX: 0,
                            transformOrigin: fromRight ? 'right center' : 'left center',
                            duration: 0.7,
                            ease: 'power3.out',
                            clearProps: 'transform',
                        },
                        0.05
                    );
                }

                if (title) {
                    tl.from(
                        title,
                        {
                            y: 26,
                            opacity: 0,
                            duration: 0.8,
                            ease: 'power3.out',
                            clearProps: 'transform,opacity',
                        },
                        index ? '-=0.4' : 0
                    );
                }
            });

            // About editorial portrait composition entrance + contained subtle parallax
            const aboutStage = document.querySelector('[data-about-stage]');
            if (aboutStage) {
                const hi = aboutStage.querySelector('[data-stage-hi]');
                const portrait = aboutStage.querySelector('[data-stage-portrait]');
                const chars = aboutStage.querySelectorAll('.about-stage__char');
                const tagline = aboutStage.querySelector('[data-stage-tagline]');

                const stageTl = gsap.timeline({
                    scrollTrigger: {
                        trigger: aboutStage,
                        start: 'top 78%',
                        once: true,
                    },
                });

                if (hi) {
                    stageTl.from(hi, {
                        y: 26,
                        opacity: 0,
                        duration: 0.85,
                        ease: 'power3.out',
                        clearProps: 'transform,opacity',
                    });
                }

                if (portrait) {
                    stageTl.from(
                        portrait,
                        {
                            y: 22,
                            scale: 0.96,
                            opacity: 0,
                            duration: 1.05,
                            ease: 'power3.out',
                            clearProps: 'transform,opacity',
                        },
                        hi ? '-=0.62' : 0
                    );
                }

                if (chars.length) {
                    stageTl.from(
                        chars,
                        {
                            yPercent: 108,
                            opacity: 0,
                            duration: 0.88,
                            stagger: 0.036,
                            ease: 'power4.out',
                            clearProps: 'transform,opacity',
                        },
                        '-=0.74'
                    );
                }

                if (tagline) {
                    stageTl.from(
                        tagline,
                        {
                            y: 12,
                            opacity: 0,
                            duration: 0.65,
                            ease: 'power3.out',
                            clearProps: 'transform,opacity',
                        },
                        '-=0.45'
                    );
                }

                // Subtle relative parallax strictly inside #about (never bleeds into other sections)
                if (portrait && hi) {
                    gsap.fromTo(
                        portrait,
                        { yPercent: -1.8 },
                        {
                            yPercent: 1.8,
                            ease: 'none',
                            scrollTrigger: {
                                trigger: aboutStage,
                                start: 'top bottom',
                                end: 'bottom top',
                                scrub: true,
                            },
                        }
                    );
                }
            }

            // About body (below the portrait): the headline rises out of its masks, then
            // each block arrives as it scrolls in and the profile grid follows as one group.
            // The network graphic draws itself (see about-field.js).
            const aboutBody = document.querySelector('[data-about-body]');
            if (aboutBody) {
                const head = aboutBody.querySelector('.about-head');
                const label = aboutBody.querySelector('.about-head__label');
                const tick = aboutBody.querySelector('.about-head__label .about-head__tick');
                const lines = aboutBody.querySelectorAll('.about-head__line-inner');

                if (head) {
                    const headTl = gsap.timeline({
                        scrollTrigger: {
                            trigger: head,
                            start: 'top 85%',
                            once: true,
                        },
                    });

                    if (label) {
                        headTl.from(label, {
                            y: 10,
                            opacity: 0,
                            duration: 0.55,
                            ease: 'power3.out',
                            clearProps: 'transform,opacity',
                        });
                    }

                    if (tick) {
                        headTl.from(
                            tick,
                            {
                                scaleX: 0,
                                transformOrigin: 'left center',
                                duration: 0.7,
                                ease: 'power3.out',
                                clearProps: 'transform',
                            },
                            0.05
                        );
                    }

                    if (lines.length) {
                        headTl.from(
                            lines,
                            {
                                yPercent: 110,
                                duration: 0.95,
                                stagger: 0.12,
                                ease: 'power4.out',
                                clearProps: 'transform',
                            },
                            label ? '-=0.35' : 0
                        );
                    }
                }

                gsap.utils.toArray('[data-about-item]', aboutBody).forEach((item) => {
                    gsap.from(item, {
                        y: 22,
                        opacity: 0,
                        duration: 0.8,
                        ease: 'power3.out',
                        clearProps: 'transform,opacity',
                        scrollTrigger: {
                            trigger: item,
                            start: 'top 88%',
                            once: true,
                        },
                    });
                });

                const profileCells = aboutBody.querySelectorAll('.about-profile__cell');
                if (profileCells.length) {
                    gsap.from(profileCells, {
                        y: 14,
                        opacity: 0,
                        duration: 0.6,
                        stagger: 0.07,
                        ease: 'power3.out',
                        clearProps: 'transform,opacity',
                        scrollTrigger: {
                            trigger: '.about-profile__grid',
                            start: 'top 90%',
                            once: true,
                        },
                    });
                }
            }

            // Education timeline: the dot appears, the rail draws down to the next node, the text rises
            gsap.utils.toArray('.edu-node').forEach((node) => {
                const dot = node.querySelector('.edu-node__dot');
                const line = node.querySelector('.edu-node__line');
                const texts = node.querySelectorAll('.edu-node__when, .edu-node__body, .edu-node__figures');

                const tl = gsap.timeline({
                    scrollTrigger: {
                        trigger: node,
                        start: 'top 84%',
                        once: true,
                    },
                });

                if (dot) {
                    tl.from(dot, {
                        scale: 0,
                        duration: 0.5,
                        ease: 'power3.out',
                        clearProps: 'transform',
                    });
                }

                if (line) {
                    tl.from(
                        line,
                        {
                            scaleY: 0,
                            transformOrigin: 'top center',
                            duration: 0.9,
                            ease: 'power2.inOut',
                            clearProps: 'transform',
                        },
                        0.1
                    );
                }

                if (texts.length) {
                    tl.from(
                        texts,
                        {
                            y: 16,
                            opacity: 0,
                            duration: 0.7,
                            stagger: 0.08,
                            ease: 'power3.out',
                            clearProps: 'transform,opacity',
                        },
                        0.12
                    );
                }
            });

            // Skills: each group rises, then its words follow in a quick, quiet cascade
            gsap.utils.toArray('.skill-group').forEach((group) => {
                const terms = group.querySelectorAll('.skill-term');

                const tl = gsap.timeline({
                    scrollTrigger: {
                        trigger: group,
                        start: 'top 88%',
                        once: true,
                    },
                });

                tl.from(group, {
                    y: 24,
                    opacity: 0,
                    duration: 0.75,
                    ease: 'power3.out',
                    clearProps: 'transform,opacity',
                });

                if (terms.length) {
                    tl.from(
                        terms,
                        {
                            y: 10,
                            opacity: 0,
                            duration: 0.5,
                            stagger: 0.022,
                            ease: 'power3.out',
                            clearProps: 'transform,opacity',
                        },
                        '-=0.45'
                    );
                }
            });

            // Work intro + individual project cards
            const workIntro = document.querySelector('.work__intro');
            if (workIntro) {
                gsap.from(workIntro, {
                    y: 16,
                    opacity: 0,
                    duration: 0.65,
                    ease: 'power3.out',
                    clearProps: 'transform,opacity',
                    scrollTrigger: {
                        trigger: workIntro,
                        start: 'top 88%',
                        once: true,
                    },
                });
            }

            gsap.utils.toArray('.work-list__item').forEach((item) => {
                const text = item.querySelector('.project__text');
                const media = item.querySelector('.project__media');

                const tl = gsap.timeline({
                    scrollTrigger: {
                        trigger: item,
                        start: 'top 84%',
                        once: true,
                    },
                });

                if (text) {
                    tl.from(text, {
                        y: 24,
                        opacity: 0,
                        duration: 0.75,
                        ease: 'power3.out',
                        clearProps: 'transform,opacity',
                    });
                }

                if (media) {
                    tl.from(
                        media,
                        {
                            y: 24,
                            scale: 0.975,
                            opacity: 0,
                            duration: 0.85,
                            ease: 'power3.out',
                            clearProps: 'transform,opacity',
                        },
                        text ? '-=0.55' : 0
                    );
                }
            });

            // Achievements feature cards
            gsap.utils.toArray('.achievements .feature').forEach((feature) => {
                gsap.from(feature, {
                    y: 22,
                    opacity: 0,
                    duration: 0.75,
                    ease: 'power3.out',
                    clearProps: 'transform,opacity',
                    scrollTrigger: {
                        trigger: feature,
                        start: 'top 86%',
                        once: true,
                    },
                });
            });

            // Contact lead & rows
            const contactLead = document.querySelector('.contact__lead');
            if (contactLead) {
                gsap.from(contactLead, {
                    y: 18,
                    opacity: 0,
                    duration: 0.7,
                    ease: 'power3.out',
                    clearProps: 'transform,opacity',
                    scrollTrigger: {
                        trigger: contactLead,
                        start: 'top 86%',
                        once: true,
                    },
                });
            }

            const contactRows = document.querySelectorAll('.contact-row');
            if (contactRows.length) {
                gsap.from(contactRows, {
                    y: 16,
                    opacity: 0,
                    duration: 0.6,
                    stagger: 0.07,
                    ease: 'power3.out',
                    clearProps: 'transform,opacity',
                    scrollTrigger: {
                        trigger: '.contact-list',
                        start: 'top 86%',
                        once: true,
                    },
                });
            }
        });

        ScrollTrigger.refresh();
    }

    // Web fonts change text sizes after load, so trigger positions are measured again once they arrive
    document.fonts?.ready.then(() => {
        if (activeAnimations) ScrollTrigger.refresh();
    });

    const onReducedChange = () => setup();
    reducedQuery.addEventListener('change', onReducedChange);

    setup();

    function destroy() {
        reducedQuery.removeEventListener('change', onReducedChange);
        if (ctx) {
            ctx.revert();
            ctx = null;
        }
        activeAnimations = null;
    }

    activeAnimations = { destroy };
    return activeAnimations;
}