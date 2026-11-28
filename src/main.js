/* main.js — the entry point. Vite starts here. */

// 1) Styles. Order matters: later files can override earlier ones.
import './styles/reset.css';
import './styles/variables.css';
import './styles/global.css';
import './styles/layout.css';
import './styles/components.css';
import './styles/responsive.css';

// 2) TEMPORARY Phase 2 test: lets you flip theme and motion by hand.
//    Phase 3 replaces this with the real navigation.js.
const root = document.documentElement;

function flip(attribute, a, b, storageKey) {
    const next = root.getAttribute(attribute) === a ? b : a;
    root.setAttribute(attribute, next);
    try {
        localStorage.setItem(storageKey, next);
    } catch (e) {
        /* storage can be blocked; the toggle still works for this visit */
    }
}

document.getElementById('theme-test')?.addEventListener('click', () => {
    flip('data-theme', 'light', 'dark', 'theme');
});

document.getElementById('motion-test')?.addEventListener('click', () => {
    flip('data-motion', 'full', 'reduced', 'motion');
});