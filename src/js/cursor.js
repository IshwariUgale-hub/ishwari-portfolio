/* cursor.js — minimal dual-layer circular cursor for fine-pointer devices.

   - Outer ring follows smoothly with damped easing and sleeps when settled
   - Inner precision dot tracks pointer coordinates immediately
   - Responds subtly to links, buttons, nav items, project/achievement cards,
     and the hero fluid shader; hidden on touch devices & reduced motion. */

const INTERACTIVE_SELECTOR =
    'a, button, [role="button"], [role="switch"], input, textarea, select, label[for], .tag';
const CARD_SELECTOR = '.project, .feature, .skill-group';

let activeCursor = null;

export function initCursor() {
    if (activeCursor) activeCursor.destroy();

    const finePointerQuery = window.matchMedia('(hover: hover) and (pointer: fine)');
    const reducedQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

    if (!finePointerQuery.matches || reducedQuery.matches) {
        const onEligibilityChange = () => {
            if (finePointerQuery.matches && !reducedQuery.matches) {
                finePointerQuery.removeEventListener('change', onEligibilityChange);
                reducedQuery.removeEventListener('change', onEligibilityChange);
                initCursor();
            }
        };
        finePointerQuery.addEventListener('change', onEligibilityChange);
        reducedQuery.addEventListener('change', onEligibilityChange);
        activeCursor = {
            destroy() {
                finePointerQuery.removeEventListener('change', onEligibilityChange);
                reducedQuery.removeEventListener('change', onEligibilityChange);
                activeCursor = null;
            },
        };
        return activeCursor;
    }

    const root = document.documentElement;
    const el = document.createElement('div');
    el.className = 'cursor';
    el.setAttribute('aria-hidden', 'true');

    const ring = document.createElement('div');
    ring.className = 'cursor__ring';

    const dot = document.createElement('div');
    dot.className = 'cursor__dot';

    el.append(ring, dot);
    document.body.append(el);

    root.classList.add('has-custom-cursor');

    let targetX = -100;
    let targetY = -100;
    let currentX = -100;
    let currentY = -100;
    let visible = false;
    let rafId = 0;
    let lastTime = 0;
    let destroyed = false;

    function setHoverState(target) {
        if (!target || typeof target.closest !== 'function') return;
        const isInteractive = Boolean(target.closest(INTERACTIVE_SELECTOR));
        const isCard = !isInteractive && Boolean(target.closest(CARD_SELECTOR));
        el.classList.toggle('is-hover', isInteractive);
        el.classList.toggle('is-card', isCard);
        el.classList.toggle('is-hero', Boolean(target.closest('#home')));
    }

    function applyTransforms() {
        ring.style.transform = `translate3d(${currentX.toFixed(2)}px, ${currentY.toFixed(2)}px, 0)`;
        dot.style.transform = `translate3d(${targetX.toFixed(2)}px, ${targetY.toFixed(2)}px, 0)`;
    }

    function render(now) {
        if (destroyed) return;
        const dt = lastTime ? Math.min((now - lastTime) / 1000, 0.05) : 0.016;
        lastTime = now;

        const ease = 1 - Math.exp(-16 * dt);
        currentX += (targetX - currentX) * ease;
        currentY += (targetY - currentY) * ease;

        applyTransforms();

        if (Math.hypot(targetX - currentX, targetY - currentY) > 0.15) {
            rafId = requestAnimationFrame(render);
        } else {
            currentX = targetX;
            currentY = targetY;
            applyTransforms();
            rafId = 0;
            lastTime = 0;
        }
    }

    function schedule() {
        if (!rafId && !destroyed) {
            rafId = requestAnimationFrame(render);
        }
    }

    function showAt(x, y) {
        if (!visible) {
            currentX = x;
            currentY = y;
            visible = true;
            el.classList.add('is-visible');
        }
        applyTransforms();
    }

    function hide() {
        visible = false;
        el.classList.remove('is-visible', 'is-hover', 'is-card', 'is-pressed', 'is-hero');
        if (rafId) {
            cancelAnimationFrame(rafId);
            rafId = 0;
            lastTime = 0;
        }
    }

    const onPointerMove = (event) => {
        if (event.pointerType === 'touch') {
            hide();
            return;
        }
        targetX = event.clientX;
        targetY = event.clientY;
        showAt(targetX, targetY);
        setHoverState(event.target);
        schedule();
    };

    const onPointerDown = (event) => {
        if (event.pointerType === 'touch') {
            hide();
            return;
        }
        el.classList.add('is-pressed');
    };

    const onPointerUp = () => {
        el.classList.remove('is-pressed');
    };

    const onMouseLeave = () => hide();

    const onConditionChange = () => {
        if (!finePointerQuery.matches || reducedQuery.matches) {
            destroy();
            initCursor();
        }
    };

    document.addEventListener('pointermove', onPointerMove, { passive: true });
    document.addEventListener('pointerdown', onPointerDown, { passive: true });
    document.addEventListener('pointerup', onPointerUp, { passive: true });
    document.addEventListener('mouseleave', onMouseLeave);
    finePointerQuery.addEventListener('change', onConditionChange);
    reducedQuery.addEventListener('change', onConditionChange);

    function destroy() {
        if (destroyed) return;
        destroyed = true;
        hide();
        root.classList.remove('has-custom-cursor');
        document.removeEventListener('pointermove', onPointerMove);
        document.removeEventListener('pointerdown', onPointerDown);
        document.removeEventListener('pointerup', onPointerUp);
        document.removeEventListener('mouseleave', onMouseLeave);
        finePointerQuery.removeEventListener('change', onConditionChange);
        reducedQuery.removeEventListener('change', onConditionChange);
        el.remove();
        activeCursor = null;
    }

    activeCursor = { destroy };
    return activeCursor;
}
