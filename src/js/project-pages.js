/* project-pages.js — case-study pages inside the one-page portfolio, with real URLs.

   WHY THIS DESIGN
   The home page is never unloaded. A case study is drawn in a full-screen layer above it, and the address
   bar is kept in step with the History API:   /   →   /projects/<id>   →   back to   /
   Because the home page stays mounted underneath, "Go back" has nothing to rebuild: the pinned showcase is
   still exactly where it was, and the layer simply shrinks back onto the project's picture.

   URLs
     /projects/<id>   a case study. Works as a direct link and after a refresh (see "Hosting" in README.md).
     Browser back / forward work, because every step is a real history entry (popstate is handled below).
     "Next project" REPLACES the entry instead of adding one, so Back always returns to the showcase, not
     through every case study that was read.

   GO BACK
     - remembers which project was open and the scroll position of the page,
     - asks work-scene.js to put the showcase back on that project (or the one last read), without a reload,
     - shrinks the layer onto that project's picture, or fades if it is not on screen.
     Opened directly by link: there is no earlier page, so Go Back pushes "/" and shows the showcase at that project.

   ACCESSIBILITY
     While a case is open the page behind is `inert`, focus moves to the case title, Escape goes back, and
     focus returns to the link that opened it. Reduced motion: no animation, the layer just appears. */

import gsap from 'gsap';
import { getWorkScene } from './work-scene.js';
import { getProject, indexOfProject, projectUrl, el } from './project-store.js';
import { buildCase, initCaseBehaviour, playCaseIntro } from './case-study.js';

const HOME_TITLE = document.title;
const PATH = /^\/projects\/([^/]+)\/?$/;
const FULL = 'inset(0px 0px 0px 0px round 0px)';

const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

let host = null;
let veil = null;
let open = null; // { id, root, cleanup, trigger }
let returnState = null; // { index, y } of the showcase when a case was opened from it

/* ----- helpers ----- */

function idFromLocation() {
    const match = window.location.pathname.match(PATH);
    return match ? decodeURIComponent(match[1]) : null;
}

function insetFromRect(rect) {
    const vw = document.documentElement.clientWidth;
    const vh = window.innerHeight;
    const side = (value) => `${Math.max(0, Math.round(value))}px`;
    return `inset(${side(rect.top)} ${side(vw - rect.right)} ${side(vh - rect.bottom)} ${side(rect.left)} round 14px)`;
}

function centreInset() {
    const vw = document.documentElement.clientWidth;
    const vh = window.innerHeight;
    return `inset(${Math.round(vh / 2)}px ${Math.round(vw / 2)}px ${Math.round(vh / 2)}px ${Math.round(vw / 2)}px round 14px)`;
}

function createHost() {
    if (host) return;
    host = el('div', 'case-host');
    host.id = 'case-root';
    host.hidden = true;
    host.setAttribute('role', 'region');
    host.setAttribute('aria-label', 'Project details');
    veil = el('div', 'case-veil');
    veil.setAttribute('aria-hidden', 'true');
    host.append(veil);
    document.body.append(host);
}

function lockPage(on) {
    document.documentElement.classList.toggle('case-open', on);
    ['main', 'site-header'].forEach((id) => {
        const node = document.getElementById(id);
        if (node) node.inert = on;
    });
}

function settle() {
    if (!host) return;
    gsap.killTweensOf([host, veil]);
    gsap.set(host, { clearProps: 'clipPath' });
    gsap.set(veil, { clearProps: 'clipPath' });
}

/* ----- opening ----- */

function showCase(project, { fromRect = null, animate = true, trigger = null } = {}) {
    createHost();
    settle();

    const root = buildCase(project);
    open?.cleanup?.();
    host.replaceChildren(root, veil);
    host.hidden = false;
    host.scrollTop = 0;
    lockPage(true);
    document.title = `${project.title} — Ishwari Ugale`;

    const cleanup = initCaseBehaviour(root, host);
    open = { id: project.id, root, cleanup, trigger: trigger || open?.trigger || null };

    const focusTitle = () => root.querySelector('#case-title')?.focus({ preventScroll: true });

    if (!animate || reduced()) {
        if (!reduced()) playCaseIntro(root); // direct link: no layer to grow, but the title still rises in
        focusTitle();
        return;
    }

    const from = fromRect ? insetFromRect(fromRect) : centreInset();
    gsap.fromTo(host, { clipPath: from }, { clipPath: FULL, duration: 1, ease: 'power4.inOut', onComplete: () => gsap.set(host, { clearProps: 'clipPath' }) });
    gsap.fromTo(root.querySelector('.case-bar'), { opacity: 0, y: -16 }, { opacity: 1, y: 0, duration: 0.6, delay: 0.55, ease: 'power3.out' });
    const media = root.querySelector('[data-intro-media]');
    if (media) gsap.fromTo(media, { opacity: 0, y: 48 }, { opacity: 1, y: 0, duration: 1, delay: 0.5, ease: 'power3.out' });
    playCaseIntro(root)?.delay(0.45);
    window.setTimeout(focusTitle, 700);
}

/* ----- closing ----- */

function restoreShowcase(index) {
    const scene = getWorkScene();
    if (!scene) return null;
    if (returnState && returnState.index === index && !scene.isHorizontal()) {
        window.scrollTo({ top: returnState.y, behavior: 'instant' });
    } else {
        scene.jumpTo(index);
    }
    return scene;
}

function finishClose(closing) {
    host.hidden = true;
    host.replaceChildren(veil);
    gsap.set(host, { clearProps: 'clipPath' });
    closing.cleanup?.();
    lockPage(false);
    document.title = HOME_TITLE;
    open = null;

    const target = closing.trigger?.isConnected ? closing.trigger : document.querySelector(`[data-case-link="${closing.id}"]`);
    if (target) target.focus({ preventScroll: true });
}

function hideCase({ animate = true } = {}) {
    if (!open) return;
    settle();
    const closing = open;
    const index = Math.max(0, indexOfProject(closing.id));

    // the showcase goes back to this project BEFORE the layer shrinks, so the picture it lands on is already there
    const scene = restoreShowcase(index);
    returnState = null;

    if (!animate || reduced()) {
        finishClose(closing);
        return;
    }

    // wait a frame so the restored layout is measured, not the old one
    requestAnimationFrame(() => {
        const rect = scene?.getStageRect(index);
        if (rect) {
            gsap.fromTo(host, { clipPath: FULL }, { clipPath: insetFromRect(rect), duration: 0.85, ease: 'power4.inOut', onComplete: () => finishClose(closing) });
        } else {
            gsap.to(host, { opacity: 0, duration: 0.4, ease: 'power2.out', onComplete: () => { gsap.set(host, { clearProps: 'opacity' }); finishClose(closing); } });
        }
    });
}

/* ----- case → case ("Next project", or browser back/forward between two cases) ----- */

function switchCase(project) {
    if (!open) return;

    settle();
    const from = open;

    const swap = () => {
        from.cleanup?.();

        const root = buildCase(project);
        host.replaceChild(root, from.root);
        host.scrollTop = 0;

        const cleanup = initCaseBehaviour(root, host);

        open = {
            id: project.id,
            root,
            cleanup,
            trigger: from.trigger
        };

        document.title = `${project.title} — Ishwari Ugale`;
        root.querySelector('#case-title')?.focus({ preventScroll: true });

        return root;
    };

    if (reduced()) {
        swap();
        return;
    }

    gsap.fromTo(
        veil,
        {
            clipPath: 'inset(0% 100% 0% 0%)'
        },
        {
            clipPath: 'inset(0% 0% 0% 0%)',
            duration: 0.7,
            ease: 'power3.inOut',

            onComplete: () => {
                const root = swap();

                gsap.to(veil, {
                    clipPath: 'inset(0% 0% 0% 100%)',
                    duration: 0.75,
                    ease: 'power3.inOut',
                    delay: 0.08,

                    onComplete: () => {
                        gsap.set(veil, {
                            clearProps: 'clipPath'
                        });
                    }
                });

                playCaseIntro(root)?.delay(0.45);
            }
        }
    );
}


/* ----- keeping the page in step with the address bar ----- */

function sync({ animate = true } = {}) {
    const id = idFromLocation();
    const project = id ? getProject(id) : null;

    if (id && !project) {
        // a link to a project that does not exist: show the portfolio instead of an empty page
        window.history.replaceState({}, '', '/');
        if (open) hideCase({ animate: false });
        return;
    }

    if (project) {
        if (!open) showCase(project, { animate });
        else if (open.id !== project.id) switchCase(project);
    } else if (open) {
        hideCase({ animate });
    }
}

function openFromShowcase(link) {
    const project = getProject(link.dataset.caseLink);
    if (!project) return;
    const scene = getWorkScene();
    const index = indexOfProject(project.id);

    returnState = { index, y: window.scrollY };
    const fromRect = scene?.getStageRect(index) || null;

    window.history.pushState({ case: project.id, internal: true }, '', projectUrl(project));
    showCase(project, { fromRect, trigger: link });
}

function goBack() {
    if (!open) return;
    if (window.history.state?.internal) {
        window.history.back(); // popstate → sync() closes the layer
    } else {
        // opened by a direct link or a refresh: there is no earlier page to return to, so make one
        window.history.pushState({}, '', '/');
        sync({ animate: true });
    }
}

function goNext(link) {
    const project = getProject(link.dataset.caseNext);
    if (!project || !open) return;
    window.history.replaceState({ case: project.id, internal: window.history.state?.internal === true }, '', projectUrl(project));
    switchCase(project);
}

export function initProjectPages() {
    window.history.scrollRestoration = 'manual';

    document.addEventListener('click', (event) => {
        if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

        const link = event.target.closest('[data-case-link]');
        if (link) {
            event.preventDefault();
            openFromShowcase(link);
            return;
        }
        const next = event.target.closest('[data-case-next]');
        if (next) {
            event.preventDefault();
            goNext(next);
            return;
        }
        if (event.target.closest('[data-case-back]')) {
            event.preventDefault();
            goBack();
        }
    });

    document.addEventListener('keydown', (event) => {
        if (event.key === 'Escape' && open) goBack();
    });

    // The browser restores the old scroll position just after popstate (smoothly, because the page uses
    // scroll-behavior: smooth). Waiting a moment lets it finish first, so our restore of the project has the last word.
    window.addEventListener('popstate', () => {
        document.documentElement.style.scrollBehavior = 'auto';
        window.setTimeout(() => {
            sync({ animate: true });
            window.setTimeout(() => document.documentElement.style.removeProperty('scroll-behavior'), 80);
        }, 60);
    });

    // First load: the address may already be a case study (shared link, refresh)
    const id = idFromLocation();
    if (id && getProject(id)) {
        window.history.replaceState({ case: id, internal: false }, '', window.location.pathname);
    }
    sync({ animate: false });
}
