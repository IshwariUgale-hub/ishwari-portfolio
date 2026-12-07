/* projects.js — draws the Work section from projects-data.js (through project-store.js).

   This file only RENDERS. The words, links and images live in projects-data.js, the scroll motion lives in
   work-scene.js, and the case-study pages live in project-pages.js.

   It builds:
     - one "panel" per project (alternating sides, numbered by position in the list)
     - the project bar under the showcase, one button per project, named after the project
     - the "02 / 03" counter

   If the list is empty the whole section is hidden, so no empty frame is ever shown.

   Hand-off to work-scene.js: 'work:rendered' is fired on the section once everything is in the page. */

import { getProjects, STATUS_LABELS, el, numberOf, pad, categoryLabel, projectUrl, buildStage } from './project-store.js';

function buildPanel(project, index) {
    const number = numberOf(project);
    const item = el('li', 'panel');
    item.dataset.index = String(index);
    item.dataset.side = index % 2 === 0 ? 'text-left' : 'media-left';

    const article = el('article', 'project');
    article.id = `project-${project.id}`;
    article.dataset.project = project.id;
    const titleId = `project-title-${project.id}`;
    article.setAttribute('aria-labelledby', titleId);

    /* ----- text ----- */
    const text = el('div', 'project__text');
    text.dataset.part = 'text';

    const meta = el('p', 'project__meta label');
    meta.dataset.rv = '';
    meta.append(el('span', 'project__num', number), el('span', 'project__rule'), el('span', 'project__cat', categoryLabel(project.category)));
    text.append(meta);

    if (project.status && STATUS_LABELS[project.status]) {
        const status = el('p', `status status--${project.status} label`, STATUS_LABELS[project.status]);
        status.dataset.rv = '';
        text.append(status);
    }

    const title = el('h3', 'project__title');
    title.id = titleId;
    const mask = el('span', 'project__title-mask');
    const inner = el('span', 'project__title-inner', project.title);
    inner.dataset.part = 'title';
    mask.append(inner);
    title.append(mask);
    text.append(title);

    const description = el('p', 'project__description', project.description);
    description.dataset.rv = '';
    text.append(description);

    if (project.technologies?.length) {
        const tags = el('ul', 'tag-list project__tags');
        tags.setAttribute('role', 'list');
        project.technologies.forEach((name) => {
            const li = el('li');
            li.append(el('span', 'tag', name));
            tags.append(li);
        });
        tags.dataset.rv = '';
        text.append(tags);
    }

    if (project.highlights?.length) {
        const facts = el('ul', 'project__facts');
        facts.setAttribute('role', 'list');
        facts.dataset.rv = '';
        project.highlights.slice(0, 4).forEach((fact) => facts.append(el('li', 'label', fact)));
        text.append(facts);
    }

    const cta = el('a', 'case-cta');
    cta.href = projectUrl(project);
    cta.dataset.caseLink = project.id;
    cta.setAttribute('aria-label', `View project details: ${project.title}`);
    const ctaText = el('span', 'case-cta__text label', 'View project details');
    const ctaArrow = el('span', 'case-cta__arrow', '→');
    ctaArrow.setAttribute('aria-hidden', 'true');
    cta.append(ctaText, ctaArrow);
    cta.dataset.rv = '';
    text.append(cta);

    /* ----- media ----- */
    const media = el('figure', 'project__media');
    media.dataset.part = 'media';
    const shell = el('div', 'stage-shell');
    const stage = buildStage(project);
    stage.dataset.part = 'stage';

    // The picture is also a link, for people with a mouse or touch screen. The button above is the accessible one.
    const open = el('a', 'stage-link');
    open.href = projectUrl(project);
    open.dataset.caseLink = project.id;
    open.tabIndex = -1;
    open.setAttribute('aria-hidden', 'true');
    open.append(stage);
    shell.append(open);
    media.append(shell);

    const caption = project.preview?.caption;
    if (caption) {
        const figcaption = el('figcaption', 'project__caption label muted', caption);
        figcaption.dataset.rv = '';
        media.append(figcaption);
    }

    article.append(text, media);
    item.append(article);
    return item;
}

function buildNav(host, projects) {
    host.replaceChildren();
    host.style.setProperty('--count', String(projects.length));

    const list = el('ol', 'work-nav__list');
    list.setAttribute('role', 'list');
    projects.forEach((project, index) => {
        const li = el('li', 'work-nav__cell');
        const button = el('button', 'work-nav__item');
        button.type = 'button';
        button.dataset.index = String(index);
        button.setAttribute('aria-label', `Show project ${pad(index + 1)}: ${project.title}`);
        button.append(el('span', 'work-nav__num', numberOf(project)), el('span', 'work-nav__name', project.title));
        li.append(button);
        list.append(li);
    });
    list.append(el('span', 'work-nav__ink'));
    host.append(list);
}

export function initProjects() {
    const root = document.querySelector('[data-work]');
    const list = document.getElementById('work-list');
    if (!root || !list) return;

    const projects = getProjects();

    // Nothing to show means nothing is drawn, not even the heading
    if (!projects.length) {
        root.hidden = true;
        return;
    }

    list.replaceChildren(...projects.map(buildPanel));

    const nav = root.querySelector('[data-work-nav]');
    if (nav) buildNav(nav, projects);

    root.querySelectorAll('[data-work-total]').forEach((node) => (node.textContent = pad(projects.length)));
    root.querySelectorAll('[data-work-now-num]').forEach((node) => (node.textContent = '01'));
    root.querySelectorAll('[data-work-now-title]').forEach((node) => (node.textContent = projects[0].title));
    root.toggleAttribute('data-single', projects.length === 1);

    const status = root.querySelector('[data-work-status]');
    if (status) status.textContent = `Showing ${projects.length} ${projects.length === 1 ? 'project' : 'projects'}. Currently: ${projects[0].title}.`;

    root.dispatchEvent(new CustomEvent('work:rendered', { detail: { count: projects.length } }));
}
