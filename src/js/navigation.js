/* navigation.js — everything in the "page chrome":
   1) theme + motion switches  2) full-screen menu  3) header state on scroll
   4) highlighting the current section in the navigation. */

const root = document.documentElement;
const THEME_COLORS = { light: '#ebe9e4', dark: '#111317' };

function save(key, value) {
    try {
        localStorage.setItem(key, value);
    } catch (e) {
        /* storage may be blocked; the setting still works for this visit */
    }
}

/* ---------- 1) Switches ---------- */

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

function setMotion(motion) {
    root.setAttribute('data-motion', motion);
    document
        .querySelectorAll('[data-switch="motion"]')
        .forEach((button) => button.setAttribute('aria-checked', String(motion === 'full')));
    save('motion', motion);
    // The hero scene (Phase 4) and GSAP (Phase 5) listen for this event.
    window.dispatchEvent(new CustomEvent('motionchange', { detail: { motion } }));
}

function initSwitches() {
    // Make the buttons match whatever the page set before it painted
    setTheme(root.getAttribute('data-theme') || 'light');
    setMotion(root.getAttribute('data-motion') || 'full');

    document.querySelectorAll('[data-switch="theme"]').forEach((button) => {
        button.addEventListener('click', () => {
            setTheme(root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark');
        });
    });

    document.querySelectorAll('[data-switch="motion"]').forEach((button) => {
        button.addEventListener('click', () => {
            setMotion(root.getAttribute('data-motion') === 'full' ? 'reduced' : 'full');
        });
    });
}

/* ---------- 2) Full-screen menu ---------- */

function initMenu() {
    const header = document.getElementById('site-header');
    const button = document.getElementById('menu-button');
    const overlay = document.getElementById('menu-overlay');
    if (!header || !button || !overlay) return;

    const buttonText = button.querySelector('.menu-button__text');
    // Things behind the menu must not be reachable by keyboard while it is open
    const background = [
        document.getElementById('main'),
        document.querySelector('.site-footer'),
        document.querySelector('.dock'),
    ].filter(Boolean);

    function open() {
        overlay.inert = false;
        overlay.setAttribute('aria-hidden', 'false');
        overlay.classList.add('is-open');
        header.classList.add('is-menu-open');
        root.classList.add('menu-open');
        button.setAttribute('aria-expanded', 'true');
        buttonText.textContent = 'Close';
        background.forEach((node) => (node.inert = true));
        // Wait a moment: the overlay is still fading in, and a browser will not
        // move focus to something that is not visible yet.
        window.setTimeout(() => overlay.querySelector('a')?.focus(), 60);
    }

    function close(returnFocus = true) {
        overlay.classList.remove('is-open');
        overlay.setAttribute('aria-hidden', 'true');
        overlay.inert = true;
        header.classList.remove('is-menu-open');
        root.classList.remove('menu-open');
        button.setAttribute('aria-expanded', 'false');
        buttonText.textContent = 'Menu';
        background.forEach((node) => (node.inert = false));
        if (returnFocus) button.focus();
    }

    button.addEventListener('click', () => {
        button.getAttribute('aria-expanded') === 'true' ? close() : open();
    });

    document.addEventListener('keydown', (event) => {
        if (event.key === 'Escape' && overlay.classList.contains('is-open')) close();
    });

    // Choosing a link closes the menu; the browser then scrolls to the section
    overlay.querySelectorAll('a[href^="#"]').forEach((link) => {
        link.addEventListener('click', () => close(false));
    });
}

/* ---------- 3) Header state on scroll ---------- */

function initScrollState() {
    const header = document.getElementById('site-header');
    if (!header) return;

    let waiting = false;
    function update() {
        header.classList.toggle('is-condensed', window.scrollY > 80);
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
    update();
}

/* ---------- 4) Current section highlight ---------- */

function initActiveLink() {
    const sections = document.querySelectorAll('[data-nav-section]');
    const links = document.querySelectorAll('.site-nav__link, .menu-overlay__link');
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
        // A section counts as "current" when it crosses the middle of the screen
        { rootMargin: '-45% 0px -50% 0px' }
    );

    sections.forEach((section) => observer.observe(section));
}

export function initNavigation() {
    initSwitches();
    initMenu();
    initScrollState();
    initActiveLink();
}