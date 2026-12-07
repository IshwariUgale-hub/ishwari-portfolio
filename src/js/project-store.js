/* project-store.js — small helpers shared by the showcase (projects.js), the case-study pages
   (case-study.js) and the router (project-pages.js). The data itself lives in projects-data.js.

   Only VALID projects are ever returned: an entry without an id, a title and a description is ignored,
   so a half-finished object can never put an empty card on the page. */

import { projects as rawProjects, categories } from './projects-data.js';
import { buildMockup } from './project-mockups.js';

const seen = new Set();
const list = rawProjects.filter((project) => {
    const ok = project && typeof project.id === 'string' && project.id.trim() && project.title && project.description;
    if (!ok || seen.has(project.id)) return false;
    seen.add(project.id);
    return true;
});

export const STATUS_LABELS = {
    prototype: 'Prototype',
    'in-progress': 'In progress',
    complete: 'Complete',
    planned: 'Planned',
};

export const pad = (value) => String(value).padStart(2, '0');

export function getProjects() {
    return list;
}

export function getProject(id) {
    return list.find((project) => project.id === id) || null;
}

export function indexOfProject(id) {
    return list.findIndex((project) => project.id === id);
}

/* Numbers always follow the order of the list, so they stay right when projects are added or reordered */
export function numberOf(project) {
    return pad(list.indexOf(project) + 1);
}

export function categoryLabel(id) {
    return categories.find((category) => category.id === id)?.label || '';
}

export function projectUrl(project) {
    return `/projects/${encodeURIComponent(project.id)}`;
}

export function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
}

/* A link is drawn only for an address that starts with http:// or https:// */
export function isUrl(value) {
    return typeof value === 'string' && /^https?:\/\//i.test(value.trim());
}

/* ----- The large preview frame: a real screenshot, a built-in illustration, or a quiet fallback ----- */

function placeholderArt(project) {
    const box = el('div', 'stage__placeholder');
    box.append(el('span', 'stage__initial', (project.title || '?').trim().charAt(0)));
    return box;
}

export function buildStage(project, { eager = false } = {}) {
    const stage = el('div', 'stage');
    stage.dataset.tone = project.tone || 'ember';

    const art = el('div', 'stage__art');
    const preview = project.preview || {};
    const mockup = preview.mockup ? buildMockup(preview.mockup) : null;

    if (mockup) {
        art.append(mockup);
    } else if (preview.image && preview.image.src) {
        const img = el('img', 'stage__img');
        img.src = preview.image.src;
        img.alt = preview.image.alt || '';
        img.loading = eager ? 'eager' : 'lazy';
        img.decoding = 'async';
        img.addEventListener('error', () => {
            stage.classList.add('is-fallback');
            art.replaceChildren(placeholderArt(project));
        });
        art.append(img);
    } else {
        stage.classList.add('is-fallback');
        art.append(placeholderArt(project));
    }

    stage.append(el('span', 'stage__glow'), art);
    return stage;
}
