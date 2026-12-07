/* projects.js — draws the Work section from projects-data.js.

   This file only RENDERS. The words, links and images live in projects-data.js, and the scroll animation
   lives in work-scene.js. It:
     - builds the category tabs ("All", "Web Development", "AI & Data Science") with live counts
     - draws one row per project, alternating sides automatically
     - adds the quiet reserved rows after the real projects of the open category
     - shows a link only when the data has it, and a quiet placeholder when a preview image is missing

   Hand-off to work-scene.js (so the two files never import each other):
     'work:leave'     fired on the section before the rows are replaced. If the motion code calls
                      event.preventDefault() it must call event.detail.proceed() when its exit animation is done.
     'work:rendered'  fired after the new rows are in the page. */

import { workSettings, categories, projects, reservedSlots } from './projects-data.js';
import { buildMockup } from './project-mockups.js';

const STATUS_LABELS = {
    prototype: 'Prototype',
    'in-progress': 'In progress',
    complete: 'Complete',
    planned: 'Planned',
};

const ALL = 'all';
const pad = (value) => String(value).padStart(2, '0');

function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
}

function categoryLabel(id) {
    return categories.find((category) => category.id === id)?.label || '';
}

/* ----- What belongs to a category ----- */

function projectsFor(categoryId) {
    return projects.filter((project) => categoryId === ALL || project.category === categoryId);
}

function slotsFor(categoryId) {
    return reservedSlots.filter((slot) => categoryId === ALL || slot.category === categoryId);
}

function numberOf(project) {
    return project.number || pad(projects.indexOf(project) + 1);
}

/* ----- Links ----- */

function actionLink(href, label, project, what) {
    const a = el('a', 'project-link');
    a.href = href;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    a.setAttribute('aria-label', `${label} for ${project.title}${what} (opens in a new tab)`);
    const arrow = el('span', 'project-link__arrow', '↗');
    arrow.setAttribute('aria-hidden', 'true');
    a.append(el('span', 'project-link__text label', label), arrow);
    return a;
}

/* ----- The large preview frame ----- */

function placeholderArt(project) {
    const box = el('div', 'stage__placeholder');
    box.append(el('span', 'stage__initial', (project.title || '?').trim().charAt(0)), el('span', 'label', 'Preview coming soon'));
    return box;
}

function buildStage(project) {
    const shell = el('div', 'stage-shell');
    shell.dataset.rv = 'media';

    const stage = el('div', 'stage');
    stage.dataset.tone = project.tone || 'ember';

    const art = el('div', 'stage__art');
    art.dataset.rv = 'art';
    const preview = project.preview || {};

    const mockup = preview.mockup ? buildMockup(preview.mockup) : null;
    if (mockup) {
        art.append(mockup);
    } else if (preview.image && preview.image.src) {
        const img = el('img', 'stage__img');
        img.src = preview.image.src;
        img.alt = preview.image.alt || '';
        img.loading = 'lazy';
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
    shell.append(stage, el('span', 'tape tape--a'), el('span', 'tape tape--b'));
    return shell;
}

/* ----- A real project ----- */

function buildProject(project) {
    const number = numberOf(project);
    const item = el('li', 'work-list__item');
    item.dataset.category = project.category;

    const article = el('article', 'project');
    article.id = `project-${project.id}`;
    article.dataset.project = project.id;
    article.dataset.title = project.title;
    if (project.featured === false) article.classList.add('project--compact');
    const titleId = `project-title-${project.id}`;
    article.setAttribute('aria-labelledby', titleId);

    // ----- text -----
    const text = el('div', 'project__text');

    const meta = el('p', 'project__meta label');
    meta.dataset.rv = 'meta';
    meta.append(el('span', 'project__num', number), el('span', 'project__rule'), el('span', 'project__cat', categoryLabel(project.category)));
    text.append(meta);

    if (project.status && STATUS_LABELS[project.status]) {
        const status = el('p', `status status--${project.status} label`, STATUS_LABELS[project.status]);
        status.dataset.rv = 'meta';
        text.append(status);
    }

    const title = el('h3', 'project__title');
    title.id = titleId;
    const mask = el('span', 'project__title-mask');
    const inner = el('span', 'project__title-inner', project.title);
    inner.dataset.rv = 'title';
    mask.append(inner);
    title.append(mask);
    text.append(title);

    const description = el('p', 'project__description', project.description);
    description.dataset.rv = 'body';
    text.append(description);

    if (project.technologies && project.technologies.length) {
        const tags = el('ul', 'tag-list project__tags');
        tags.setAttribute('role', 'list');
        project.technologies.forEach((name) => {
            const li = el('li');
            li.dataset.rv = 'tag';
            li.append(el('span', 'tag', name));
            tags.append(li);
        });
        text.append(tags);
    }

    if (project.highlights && project.highlights.length) {
        const facts = el('ul', 'project__facts');
        facts.setAttribute('role', 'list');
        project.highlights.slice(0, 4).forEach((fact) => {
            const li = el('li', 'label', fact);
            li.dataset.rv = 'fact';
            facts.append(li);
        });
        text.append(facts);
    }

    const links = el('div', 'project__links');
    if (project.githubUrl) {
        const link = actionLink(project.githubUrl, 'View GitHub', project, ' on GitHub');
        link.dataset.rv = 'action';
        links.append(link);
    }
    if (project.liveUrl) {
        const link = actionLink(project.liveUrl, 'Live demo', project, '');
        link.dataset.rv = 'action';
        links.append(link);
    }
    if (links.children.length) text.append(links);

    if (project.note) {
        const note = el('p', 'project__note label muted', project.note);
        note.dataset.rv = 'body';
        text.append(note);
    }

    // ----- media -----
    const media = el('figure', 'project__media');
    media.append(buildStage(project));
    const caption = project.preview && project.preview.caption;
    if (caption) {
        const figcaption = el('figcaption', 'project__caption label muted', caption);
        figcaption.dataset.rv = 'body';
        media.append(figcaption);
    }

    article.append(text, media);
    item.append(article);
    return item;
}

/* ----- A reserved row: quiet, no links, no invented content ----- */

function buildSlot(slot, number) {
    const item = el('li', 'work-list__item');
    const article = el('article', 'project project--slot');
    article.dataset.slot = slot.id;
    const titleId = `project-title-${slot.id}`;
    article.setAttribute('aria-labelledby', titleId);

    const text = el('div', 'project__text');
    const meta = el('p', 'project__meta label muted');
    meta.dataset.rv = 'meta';
    meta.append(el('span', 'project__num', pad(number)), el('span', 'project__rule'), el('span', 'project__cat', slot.kicker || 'Reserved'));
    text.append(meta);

    const title = el('h3', 'project__title');
    title.id = titleId;
    const mask = el('span', 'project__title-mask');
    const inner = el('span', 'project__title-inner', slot.title || 'Next experiment');
    inner.dataset.rv = 'title';
    mask.append(inner);
    title.append(mask);
    text.append(title);

    if (slot.text) {
        const copy = el('p', 'project__description muted', slot.text);
        copy.dataset.rv = 'body';
        text.append(copy);
    }

    const media = el('div', 'project__media');
    const frame = el('div', 'slot-frame');
    frame.dataset.rv = 'media';
    frame.setAttribute('aria-hidden', 'true');
    frame.append(el('span', 'slot-frame__plus'), el('span', 'slot-frame__index label', pad(number)));
    media.append(frame);

    article.append(text, media);
    item.append(article);
    return item;
}

/* ----- The section ----- */

export function initProjects() {
    const root = document.querySelector('[data-work]');
    const list = document.getElementById('work-list');
    if (!root || !list) return;

    const tabsHost = root.querySelector('[data-work-tabs]');
    const panel = root.querySelector('#work-panel');
    const status = root.querySelector('[data-work-status]');
    const nowTotal = root.querySelector('[data-work-now-total]');
    const nowNum = root.querySelector('[data-work-now-num]');
    const nowTitle = root.querySelector('[data-work-now-title]');
    const bar = root.querySelector('[data-work-bar]');

    const tabIds = [...(workSettings.showAllTab ? [ALL] : []), ...categories.map((category) => category.id)];
    let current = tabIds.includes(workSettings.defaultCategory) ? workSettings.defaultCategory : tabIds[0];
    const tabs = new Map();

    function render() {
        const real = projectsFor(current);
        const slots = slotsFor(current);

        const rows = real.map(buildProject);
        slots.forEach((slot) => rows.push(buildSlot(slot, projects.length + reservedSlots.indexOf(slot) + 1)));
        list.replaceChildren(...rows);

        if (nowTotal) nowTotal.textContent = pad(real.length);
        if (nowNum) nowNum.textContent = real.length ? '01' : '00';
        if (nowTitle) nowTitle.textContent = real.length ? real[0].title : '';
        bar?.toggleAttribute('data-empty', real.length === 0);

        const name = current === ALL ? 'all categories' : categoryLabel(current);
        if (status) status.textContent = `Showing ${real.length} ${real.length === 1 ? 'project' : 'projects'} in ${name}.`;
        panel?.setAttribute('aria-labelledby', `work-tab-${current}`);

        root.dispatchEvent(new CustomEvent('work:rendered', { detail: { category: current, count: real.length } }));
    }

    function moveInk() {
        const active = tabs.get(current);
        if (!active || !tabsHost) return;
        tabsHost.style.setProperty('--ink-x', `${active.offsetLeft}px`);
        tabsHost.style.setProperty('--ink-w', `${active.offsetWidth}px`);
    }

    function select(id, { focus = false } = {}) {
        if (id === current) {
            if (focus) tabs.get(id)?.focus();
            return;
        }
        current = id;
        tabs.forEach((button, key) => {
            const on = key === id;
            button.setAttribute('aria-selected', String(on));
            button.tabIndex = on ? 0 : -1;
        });
        moveInk();
        if (focus) tabs.get(id)?.focus();

        // The motion code may play an exit animation first and call proceed() when it is done
        const leave = new CustomEvent('work:leave', { cancelable: true, detail: { proceed: render } });
        const handled = !root.dispatchEvent(leave);
        if (!handled) render();
    }

    // ----- tabs -----
    if (tabsHost) {
        tabsHost.replaceChildren();
        tabIds.forEach((id) => {
            const isAll = id === ALL;
            const category = categories.find((item) => item.id === id);
            const button = el('button', 'work-tab');
            button.type = 'button';
            button.id = `work-tab-${id}`;
            button.setAttribute('role', 'tab');
            button.setAttribute('aria-controls', 'work-panel');
            button.setAttribute('aria-selected', String(id === current));
            button.tabIndex = id === current ? 0 : -1;

            const full = el('span', 'work-tab__label work-tab__label--full', isAll ? 'All' : category.label);
            const short = el('span', 'work-tab__label work-tab__label--short', isAll ? 'All' : category.short || category.label);
            const count = el('span', 'work-tab__count', pad(projectsFor(id).length));
            count.setAttribute('aria-hidden', 'true');
            button.setAttribute('aria-label', `${isAll ? 'All projects' : category.label}, ${projectsFor(id).length}`);
            button.append(full, short, count);

            button.addEventListener('click', () => select(id));
            button.addEventListener('keydown', (event) => {
                const index = tabIds.indexOf(id);
                let next = null;
                if (event.key === 'ArrowRight') next = tabIds[(index + 1) % tabIds.length];
                if (event.key === 'ArrowLeft') next = tabIds[(index - 1 + tabIds.length) % tabIds.length];
                if (event.key === 'Home') next = tabIds[0];
                if (event.key === 'End') next = tabIds[tabIds.length - 1];
                if (next) {
                    event.preventDefault();
                    select(next, { focus: true });
                }
            });

            tabs.set(id, button);
            tabsHost.append(button);
        });
        tabsHost.append(el('span', 'work-tabs__ink'));

        // The ink underline follows the open tab, also after a resize or when the fonts arrive
        if (typeof ResizeObserver === 'function') new ResizeObserver(moveInk).observe(tabsHost);
        document.fonts?.ready.then(moveInk);
        moveInk();
    }

    render();
}
