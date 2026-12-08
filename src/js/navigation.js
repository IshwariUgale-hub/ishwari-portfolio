/* navigation.js — everything in the "page chrome":
   1) theme switch  2) compact horizontal pill menu  3) header state on scroll
   4) highlighting the current section in the navigation
   5) accessible smooth anchor scrolling. */

const root = document.documentElement;
const THEME_COLORS = { light: '#ebe9e4', dark: '#0b0c10' };

function save(key, value) {
    try {
        localStorage.setItem(key, value);
    } catch (e) {
        /* storage may be blocked; the setting still works for this visit */
    }
}

/* ---------- 1) Theme switch ---------- */

function setTheme(theme) {
    root.setAttribute('data-theme', theme);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', THEME_COLORS[theme]);
    document
        .querySelectorAll('[data-switch="theme"]')
        .forEach((button) => button.setAttribute('aria-checked', String(theme === 'dark')));
    save('theme', theme);
    window.dispatchEvent(new CustomEvent('themechange', { detail: { theme } }));
}

function initSwitches() {
    setTheme(root.getAttribute('data-theme') || 'light');

    document.querySelectorAll('[data-switch="theme"]').forEach((button) => {
        button.addEventListener('click', () => {
            setTheme(root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark');
        });
    });
}

/* ---------- 2) Compact horizontal pill menu ---------- */

function initMenu() {
    const header = document.getElementById('site-header');
    const button = document.getElementById('menu-button');
    const pill = document.getElementById('nav-pill');
    const closeBtn = document.getElementById('menu-close');
    if (!header || !button || !pill) return;

    function isOpen() {
        return pill.classList.contains('is-open');
    }

    function open() {
        pill.inert = false;
        pill.setAttribute('aria-hidden', 'false');
        pill.classList.add('is-open');
        header.classList.add('is-menu-open');
        button.setAttribute('aria-expanded', 'true');
        window.setTimeout(() => {
            const current = pill.querySelector('.nav-pill__link[aria-current="true"]');
            (current || pill.querySelector('.nav-pill__link'))?.focus();
        }, 60);
    }

    function close(returnFocus = true) {
        if (!isOpen()) return;
        pill.classList.remove('is-open');
        pill.setAttribute('aria-hidden', 'true');
        pill.inert = true;
        header.classList.remove('is-menu-open');
        button.setAttribute('aria-expanded', 'false');
        if (returnFocus) button.focus();
    }

    button.addEventListener('click', () => {
        isOpen() ? close() : open();
    });

    closeBtn?.addEventListener('click', () => close(true));

    document.addEventListener('keydown', (event) => {
        if (event.key === 'Escape' && isOpen()) close(true);
    });

    document.addEventListener('click', (event) => {
        if (!isOpen()) return;
        if (!pill.contains(event.target) && !button.contains(event.target)) {
            close(false);
        }
    });

    pill.querySelectorAll('a[href^="#"]').forEach((link) => {
        link.addEventListener('click', () => close(false));
    });
}

/* ---------- 3) Header state on scroll ---------- */


function initScrollState() {
    const header = document.getElementById('site-header');
    const hero = document.getElementById('home');

    if (!header || !hero) return;

    let waiting = false;

    function update() {
        // Existing navigation behavior
        header.classList.toggle(
            'is-condensed',
            window.scrollY > 80
        );

        // Hide only the wordmark after Hero ends
        const heroBottom = hero.getBoundingClientRect().bottom;

        header.classList.toggle(
            'is-after-hero',
            heroBottom <= 0
        );

        waiting = false;
    }

    window.addEventListener(
        'scroll',
        () => {
            if (!waiting) {
                waiting = true;
                requestAnimationFrame(update);
            }
        },
        { passive: true }
    );

    window.addEventListener('resize', update);

    update();
}


/* ---------- 4) Current section highlight ---------- */

function initActiveLink() {
    const sections = document.querySelectorAll('[data-nav-section]');
    const links = document.querySelectorAll('.site-nav__link, .nav-pill__link');
    if (!sections.length || !links.length || !('IntersectionObserver' in window)) return;

    const observer = new IntersectionObserver(
        (entries) => {
            entries.forEach((entry) => {
                if (!entry.isIntersecting) return;
                const current = entry.target.dataset.navSection;
                links.forEach((link) => {
                    const isCurrent = link.getAttribute('href') === `#${current}`;
                    if (isCurrent) link.setAttribute('aria-current', 'true');
                    else link.removeAttribute('aria-current');
                });
            });
        },
        { rootMargin: '-45% 0px -50% 0px' }
    );

    sections.forEach((section) => observer.observe(section));
}

/* ---------- 5) Accessible smooth anchor scrolling ---------- */

function initSmoothAnchors() {
    const reducedQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

    document.addEventListener('click', (event) => {
        const link = event.target.closest('a[href^="#"]');
        if (!link) return;

        const hash = link.getAttribute('href');
        if (!hash || hash === '#') return;

        const target = document.getElementById(hash.slice(1));
        if (!target) return;

        event.preventDefault();

        const behavior = reducedQuery.matches ? 'auto' : 'smooth';
        target.scrollIntoView({ behavior, block: 'start' });

        if (window.location.hash !== hash) {
            history.pushState(null, '', hash);
        }

        if (!target.hasAttribute('tabindex')) {
            target.setAttribute('tabindex', '-1');
            target.addEventListener('blur', () => target.removeAttribute('tabindex'), { once: true });
        }
        target.focus({ preventScroll: true });
    });
}

export function initNavigation() {
    initSwitches();
    initMenu();
    initScrollState();
    initActiveLink();
    initSmoothAnchors();
}
