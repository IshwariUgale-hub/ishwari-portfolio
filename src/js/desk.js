/* desk.js — the interactive creative desk (between About and Education).

   The desk objects are real HTML (links and buttons) in index.html, so they work
   for keyboard and screen-reader users. This module adds the behaviour:
   - subtle pointer parallax across the desk
   - phone: tap to light up and show name + number + a tel: call button
   - yellow folder: opens the "Ishwari Software" panel (focus trapped, Esc closes)
   - kitten: draggable inside the desk only (pointer + touch + arrow keys)
   Everything is wired with one AbortController, so destroy() removes every listener. */

import { siteConfig } from './config.js';

let active = null;

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

export function initDesk() {
    if (active) active.destroy();

    const root = document.querySelector('[data-desk]');
    const stage = root?.querySelector('[data-desk-stage]');
    if (!root || !stage) return null;

    const controller = new AbortController();
    const { signal } = controller;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
    const cleanups = [];

    applyConfig(root);
    revealOnEnter(root, cleanups, signal);
    if (finePointer.matches && !reduced.matches) initParallax(stage, signal);
    initPhone(root, signal);
    initFolder(root, signal);
    initKitten(stage, signal, cleanups);

    active = {
        destroy() {
            controller.abort();
            cleanups.forEach((fn) => fn());
            document.documentElement.classList.remove('is-scroll-locked');
            document.documentElement.style.removeProperty('--scrollbar-comp');
            root.classList.remove('js-desk', 'is-in');
            active = null;
        },
    };
    return active;
}

/* Single source of truth: config.js feeds the phone and LinkedIn objects. */
function applyConfig(root) {
    const phone = siteConfig.phone;
    if (phone) {
        const digits = phone.replace(/[^\d+]/g, '');
        const pretty = phone.replace(/^(\+\d{2})\s?(\d{5})\s?(\d{5})$/, '$1 $2 $3');
        root.querySelector('[data-phone-number]')?.replaceChildren(pretty);
        const call = root.querySelector('[data-phone-call]');
        if (call) {
            call.href = `tel:${digits}`;
            call.setAttribute('aria-label', `Call ${siteConfig.name || 'Ishwari Ugale'} on ${pretty}`);
        }
    }
    if (siteConfig.linkedinUrl) {
        const li = root.querySelector('[data-linkedin]');
        if (li) li.href = siteConfig.linkedinUrl;
    }
}

/* Objects drift in once, the first time the desk is on screen. */
function revealOnEnter(root, cleanups, signal) {
    root.classList.add('js-desk');
    if (!('IntersectionObserver' in window)) {
        root.classList.add('is-in');
        return;
    }
    const io = new IntersectionObserver(
        (entries) => {
            if (entries.some((e) => e.isIntersecting)) {
                root.classList.add('is-in');
                io.disconnect();
            }
        },
        { threshold: 0.18 },
    );
    io.observe(root);
    cleanups.push(() => io.disconnect());
    signal.addEventListener('abort', () => io.disconnect());
}

/* Cursor parallax: objects shift by a few px, deeper objects by more. */
function initParallax(stage, signal) {
    let frame = 0;
    let mx = 0;
    let my = 0;
    const apply = () => {
        frame = 0;
        stage.style.setProperty('--mx', mx.toFixed(3));
        stage.style.setProperty('--my', my.toFixed(3));
    };
    stage.addEventListener(
        'pointermove',
        (e) => {
            if (e.pointerType !== 'mouse') return;
            const r = stage.getBoundingClientRect();
            mx = ((e.clientX - r.left) / r.width - 0.5) * 2;
            my = ((e.clientY - r.top) / r.height - 0.5) * 2;
            if (!frame) frame = requestAnimationFrame(apply);
        },
        { passive: true, signal },
    );
    stage.addEventListener(
        'pointerleave',
        () => {
            mx = 0;
            my = 0;
            if (!frame) frame = requestAnimationFrame(apply);
        },
        { signal },
    );
    signal.addEventListener('abort', () => frame && cancelAnimationFrame(frame));
}

/* Phone → lights up, shows contact details, call button is a real tel: link. */
function initPhone(root, signal) {
    const wrap = root.querySelector('[data-phone]');
    const btn = wrap?.querySelector('.phone__body');
    if (!wrap || !btn) return;
    const status = wrap.querySelector('[data-phone-status]');

    const set = (on) => {
        wrap.classList.toggle('is-active', on);
        btn.setAttribute('aria-expanded', String(on));
        btn.setAttribute('aria-label', on ? 'Phone: hide contact details' : 'Phone: show contact details');
        if (status) {
            const num = wrap.querySelector('[data-phone-number]')?.textContent ?? '';
            status.textContent = on ? `Ishwari Ugale, ${num}. Use the Call button to dial.` : '';
        }
    };

    btn.addEventListener('click', () => set(!wrap.classList.contains('is-active')), { signal });
    document.addEventListener(
        'pointerdown',
        (e) => {
            if (wrap.classList.contains('is-active') && !wrap.contains(e.target)) set(false);
        },
        { signal },
    );
    document.addEventListener(
        'keydown',
        (e) => {
            if (e.key === 'Escape' && wrap.classList.contains('is-active')) {
                set(false);
                btn.focus();
            }
        },
        { signal },
    );
}

/* Folder → modal panel with focus trap, Esc / scrim / close button to dismiss. */
function initFolder(root, signal) {
    const trigger = root.querySelector('[data-folder]');
    const panel = document.querySelector('[data-sw-panel]');
    const sheet = panel?.querySelector('[data-sw-sheet]');
    if (!trigger || !panel || !sheet) return;

    let closeTimer = 0;

    const lockScroll = (on) => {
        const html = document.documentElement;
        if (on) {
            const comp = window.innerWidth - html.clientWidth;
            html.style.setProperty('--scrollbar-comp', `${comp}px`);
        } else {
            html.style.removeProperty('--scrollbar-comp');
        }
        html.classList.toggle('is-scroll-locked', on);
    };

    const open = () => {
        clearTimeout(closeTimer);
        panel.hidden = false;
        trigger.setAttribute('aria-expanded', 'true');
        lockScroll(true);
        requestAnimationFrame(() => {
            panel.classList.add('is-open');
            sheet.focus({ preventScroll: true });
        });
    };

    const close = () => {
        if (panel.hidden) return;
        panel.classList.remove('is-open');
        trigger.setAttribute('aria-expanded', 'false');
        closeTimer = window.setTimeout(() => {
            panel.hidden = true;
            lockScroll(false);
            trigger.focus({ preventScroll: true });
        }, 280);
    };

    trigger.addEventListener('click', open, { signal });
    panel.querySelectorAll('[data-sw-close]').forEach((el) => el.addEventListener('click', close, { signal }));
    panel.addEventListener(
        'keydown',
        (e) => {
            if (e.key === 'Escape') {
                e.stopPropagation();
                close();
                return;
            }
            if (e.key !== 'Tab') return;
            const focusables = [...sheet.querySelectorAll('button, a[href], [tabindex]:not([tabindex="-1"])')];
            if (!focusables.length) return;
            const first = focusables[0];
            const last = focusables[focusables.length - 1];
            if (e.shiftKey && (document.activeElement === first || document.activeElement === sheet)) {
                e.preventDefault();
                last.focus();
            } else if (!e.shiftKey && document.activeElement === last) {
                e.preventDefault();
                first.focus();
            }
        },
        { signal },
    );
    signal.addEventListener('abort', () => {
        clearTimeout(closeTimer);
        panel.hidden = true;
        panel.classList.remove('is-open');
    });
}

/* Kitten → draggable, clamped to the desk stage. touch-action:none is set on the
   kitten only, so touching anywhere else on the desk still scrolls the page. */
function initKitten(stage, signal, cleanups) {
    const kitten = stage.querySelector('[data-kitten]');
    const resetBtn = stage.querySelector('[data-kitten-reset]');
    if (!kitten) return;

    let x = 0;
    let y = 0;
    let drag = null;
    let tiltTimer = 0;
    let meowTimer = 0;
    let returnTimer = 0;
    const MARGIN = 4;

    const place = (nx, ny) => {
        x = nx;
        y = ny;
        kitten.style.setProperty('--kx', `${x.toFixed(1)}px`);
        kitten.style.setProperty('--ky', `${y.toFixed(1)}px`);
        kitten.classList.toggle('is-lifted', Math.abs(x) + Math.abs(y) > 6);
    };

    /* How far the kitten may still move in each direction while staying on the desk. */
    const room = () => {
        const s = stage.getBoundingClientRect();
        const r = kitten.getBoundingClientRect();
        return {
            minDx: s.left + MARGIN - r.left,
            maxDx: s.right - MARGIN - r.right,
            minDy: s.top + MARGIN - r.top,
            maxDy: s.bottom - MARGIN - r.bottom,
        };
    };

    const nudge = (dx, dy) => {
        const b = room();
        place(x + clamp(dx, Math.min(b.minDx, 0), Math.max(b.maxDx, 0)), y + clamp(dy, Math.min(b.minDy, 0), Math.max(b.maxDy, 0)));
    };

    const meow = () => {
        kitten.classList.add('is-meowing');
        clearTimeout(meowTimer);
        meowTimer = window.setTimeout(() => kitten.classList.remove('is-meowing'), 1100);
    };

    const home = () => {
        kitten.classList.add('is-returning');
        place(0, 0);
        clearTimeout(returnTimer);
        returnTimer = window.setTimeout(() => kitten.classList.remove('is-returning'), 600);
    };

    kitten.addEventListener(
        'pointerdown',
        (e) => {
            if (e.pointerType === 'mouse' && e.button !== 0) return;
            const b = room();
            drag = { id: e.pointerId, sx: e.clientX, sy: e.clientY, ox: x, oy: y, b, lastX: e.clientX, moved: false };
            kitten.setPointerCapture(e.pointerId);
            kitten.classList.remove('is-returning');
            kitten.classList.add('is-dragging');
            e.preventDefault();
        },
        { signal },
    );

    kitten.addEventListener(
        'pointermove',
        (e) => {
            if (!drag || e.pointerId !== drag.id) return;
            const dx = clamp(e.clientX - drag.sx, drag.b.minDx, drag.b.maxDx);
            const dy = clamp(e.clientY - drag.sy, drag.b.minDy, drag.b.maxDy);
            if (Math.abs(e.clientX - drag.sx) + Math.abs(e.clientY - drag.sy) > 5) drag.moved = true;
            place(drag.ox + dx, drag.oy + dy);
            const tilt = clamp((e.clientX - drag.lastX) * 1.1, -14, 14);
            drag.lastX = e.clientX;
            kitten.style.setProperty('--ktilt', `${tilt.toFixed(1)}deg`);
            clearTimeout(tiltTimer);
            tiltTimer = window.setTimeout(() => kitten.style.setProperty('--ktilt', '0deg'), 90);
        },
        { signal },
    );

    const end = (e) => {
        if (!drag || e.pointerId !== drag.id) return;
        const wasTap = !drag.moved;
        drag = null;
        kitten.classList.remove('is-dragging');
        kitten.style.setProperty('--ktilt', '0deg');
        if (kitten.hasPointerCapture(e.pointerId)) kitten.releasePointerCapture(e.pointerId);
        if (wasTap) meow();
    };
    kitten.addEventListener('pointerup', end, { signal });
    kitten.addEventListener('pointercancel', end, { signal });

    kitten.addEventListener(
        'keydown',
        (e) => {
            const step = e.shiftKey ? 48 : 16;
            const moves = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
            if (moves[e.key]) {
                e.preventDefault();
                nudge(...moves[e.key]);
            } else if (e.key === 'Escape' || e.key === 'Home') {
                e.preventDefault();
                home();
            } else if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                meow();
            }
        },
        { signal },
    );

    resetBtn?.addEventListener('click', home, { signal });

    /* Keep the kitten on the desk if the layout changes size (rotate phone, resize window). */
    if ('ResizeObserver' in window) {
        const ro = new ResizeObserver(() => {
            if (drag || (x === 0 && y === 0)) return;
            const b = room();
            const fx = b.minDx > 0 ? b.minDx : b.maxDx < 0 ? b.maxDx : 0;
            const fy = b.minDy > 0 ? b.minDy : b.maxDy < 0 ? b.maxDy : 0;
            if (fx || fy) place(x + fx, y + fy);
        });
        ro.observe(stage);
        cleanups.push(() => ro.disconnect());
    }

    cleanups.push(() => {
        clearTimeout(tiltTimer);
        clearTimeout(meowTimer);
        clearTimeout(returnTimer);
    });
}
