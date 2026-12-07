/* case-study.js — the reusable case-study template.

   buildCase(project)  returns the DOM of one case-study page, built ONLY from that project's entry in
                       projects-data.js. A section with no content in the data is simply not drawn:
                       no empty Problem block, no empty Live demo button, no made-up links.
   initCaseBehaviour() wires the small interactions (scroll reveals, reading progress, the step explorer,
                       the cursor light on feature cards) and returns a function that removes them again.
   playCaseIntro()     the entrance of the hero text, used by the page transition in project-pages.js.

   Page structure:  bar (project number, name, Go back, theme)  →  hero  →  problem  →  solution
                    →  features & implementation  →  technologies  →  links  →  next project */

import gsap from 'gsap';
import { getProjects, indexOfProject, STATUS_LABELS, el, numberOf, pad, categoryLabel, projectUrl, buildStage, isUrl } from './project-store.js';

const motionOk = () => window.matchMedia('(prefers-reduced-motion: no-preference)').matches;

function reveal(node, order = 0) {
    node.dataset.reveal = '';
    node.style.setProperty('--i', String(order));
    return node;
}

/* An eyebrow + heading pair that opens each section: "02 — The problem" */
function sectionHead(number, label, heading) {
    const head = el('header', 'case-section__head');
    const eyebrow = el('p', 'case-eyebrow label');
    eyebrow.append(el('span', 'case-eyebrow__num', pad(number)), el('span', 'case-eyebrow__rule'), el('span', 'case-eyebrow__text', label));
    const h2 = el('h2', 'case-section__title', heading);
    head.append(eyebrow, h2);
    return reveal(head);
}

function section(id, className) {
    const node = el('section', `case-section ${className || ''}`.trim());
    node.id = id;
    return node;
}

function tagList(names, className = '') {
    const ul = el('ul', `tag-list ${className}`.trim());
    ul.setAttribute('role', 'list');
    names.forEach((name) => {
        const li = el('li');
        li.append(el('span', 'tag', name));
        ul.append(li);
    });
    return ul;
}

/* ===================================================================== hero */

function buildHero(project, index, total) {
    const hero = el('header', 'case-hero');
    hero.id = 'case-top';

    const meta = el('p', 'case-hero__meta label');
    meta.dataset.intro = '';
    meta.append(el('span', 'case-hero__num', numberOf(project)), el('span', 'case-hero__rule'), el('span', '', categoryLabel(project.category)));
    if (project.status && STATUS_LABELS[project.status]) {
        meta.append(el('span', `status status--${project.status}`, STATUS_LABELS[project.status]));
    }

    const title = el('h1', 'case-hero__title');
    title.id = 'case-title';
    title.tabIndex = -1;
    const mask = el('span', 'case-hero__title-mask');
    const inner = el('span', 'case-hero__title-inner', project.title);
    inner.dataset.introTitle = '';
    mask.append(inner);
    title.append(mask);

    const body = el('div', 'case-hero__body');
    if (project.tagline) {
        const tagline = el('p', 'case-hero__tagline', project.tagline);
        tagline.dataset.intro = '';
        body.append(tagline);
    }
    const overview = el('p', 'case-hero__overview lead', project.overview || project.description);
    overview.dataset.intro = '';
    body.append(overview);

    if (project.technologies?.length) {
        const tags = tagList(project.technologies, 'case-hero__tags');
        tags.dataset.intro = '';
        body.append(tags);
    }

    const facts = el('dl', 'case-facts label');
    facts.dataset.intro = '';
    const addFact = (term, value) => {
        const box = el('div', 'case-facts__row');
        box.append(el('dt', 'muted', term), el('dd', '', value));
        facts.append(box);
    };
    addFact('Category', categoryLabel(project.category) || '—');
    if (project.status && STATUS_LABELS[project.status]) addFact('Status', STATUS_LABELS[project.status]);
    addFact('Project', `${numberOf(project)} of ${pad(total)}`);
    body.append(facts);

    if (project.note) {
        const note = el('p', 'case-note label muted', project.note);
        note.dataset.intro = '';
        body.append(note);
    }

    const media = el('figure', 'case-hero__media');
    media.dataset.introMedia = '';
    const shell = el('div', 'stage-shell');
    shell.append(buildStage(project, { eager: true }));
    media.append(shell);
    if (project.preview?.caption) media.append(el('figcaption', 'project__caption label muted', project.preview.caption));

    hero.append(meta, title, body, media);
    return hero;
}

/* ===================================================================== problem / solution */

function buildProblem(project, number) {
    const p = project.problem;
    if (!p || !(p.summary || p.points?.length || p.who || p.why)) return null;

    const sec = section('case-problem', 'case-problem');
    sec.setAttribute('aria-labelledby', 'case-problem-title');
    const head = sectionHead(number, 'The problem', 'What needed solving');
    head.querySelector('h2').id = 'case-problem-title';

    const body = el('div', 'case-split__body');
    if (p.summary) body.append(reveal(el('p', 'case-statement', p.summary), 1));

    if (p.who || p.why) {
        const grid = el('dl', 'case-pair');
        if (p.who) {
            const box = el('div', 'case-pair__item');
            box.append(el('dt', 'label muted', 'Who feels it'), el('dd', '', p.who));
            grid.append(reveal(box, 2));
        }
        if (p.why) {
            const box = el('div', 'case-pair__item');
            box.append(el('dt', 'label muted', 'Why it matters'), el('dd', '', p.why));
            grid.append(reveal(box, 3));
        }
        body.append(grid);
    }

    if (p.points?.length) {
        const ul = el('ul', 'case-list');
        ul.setAttribute('role', 'list');
        p.points.forEach((text, i) => ul.append(reveal(el('li', '', text), i + 2)));
        body.append(ul);
    }

    sec.append(head, body);
    return sec;
}

function buildSolution(project, number) {
    const s = project.solution;
    if (!s || !(s.summary || s.points?.length)) return null;

    const sec = section('case-solution', 'case-solution');
    sec.setAttribute('aria-labelledby', 'case-solution-title');
    const head = sectionHead(number, 'My solution', 'How it answers the problem');
    head.querySelector('h2').id = 'case-solution-title';

    const body = el('div', 'case-split__body');
    if (s.summary) body.append(reveal(el('p', 'case-statement', s.summary), 1));

    if (s.points?.length) {
        const ol = el('ol', 'case-steps');
        s.points.forEach((text, i) => {
            const li = el('li', 'case-steps__item');
            li.append(el('span', 'case-steps__num label', pad(i + 1)), el('span', 'case-steps__text', text));
            ol.append(reveal(li, i + 2));
        });
        body.append(ol);
    }

    sec.append(head, body);
    return sec;
}

/* ===================================================================== features + implementation */

function buildFlow(flow) {
    if (!flow?.steps?.length) return null;
    const steps = flow.steps;
    const wrap = el('div', 'flow');
    reveal(wrap);

    if (flow.title) wrap.append(el('h3', 'flow__title', flow.title));
    if (flow.intro) wrap.append(el('p', 'flow__intro muted', flow.intro));

    const scroller = el('div', 'flow__scroll');
    const list = el('div', 'flow__steps');
    list.setAttribute('role', 'tablist');
    list.setAttribute('aria-label', flow.title || 'Steps');
    list.style.setProperty('--n', String(steps.length));

    const panel = el('div', 'flow__panel');
    panel.setAttribute('role', 'tabpanel');
    panel.id = 'flow-panel';
    panel.tabIndex = 0;

    const buttons = steps.map((step, i) => {
        const b = el('button', 'flow__step');
        b.type = 'button';
        b.id = `flow-tab-${i}`;
        b.setAttribute('role', 'tab');
        b.setAttribute('aria-controls', 'flow-panel');
        if (step.planned) b.classList.add('is-planned');
        b.append(el('span', 'flow__idx label', pad(i + 1)), el('span', 'flow__label', step.label));
        list.append(b);
        return b;
    });

    function select(index, { focus = false, scroll = true } = {}) {
        buttons.forEach((b, i) => {
            const on = i === index;
            b.setAttribute('aria-selected', String(on));
            b.tabIndex = on ? 0 : -1;
            b.classList.toggle('is-reached', i <= index);
        });
        const step = steps[index];
        panel.setAttribute('aria-labelledby', `flow-tab-${index}`);
        panel.replaceChildren(el('p', 'flow__count label muted', `Step ${pad(index + 1)} of ${pad(steps.length)}`), el('h4', 'flow__heading', step.label), el('p', 'flow__text', step.text));
        if (step.planned) panel.append(el('p', 'flow__planned label', 'Planned: not connected yet'));
        panel.classList.remove('is-swapping');
        void panel.offsetWidth; // restart the little entrance
        panel.classList.add('is-swapping');
        if (focus) buttons[index].focus();
        if (scroll) buttons[index].scrollIntoView({ block: 'nearest', inline: 'center', behavior: motionOk() ? 'smooth' : 'auto' });
    }

    buttons.forEach((b, i) => {
        b.addEventListener('click', () => select(i));
        b.addEventListener('keydown', (event) => {
            let next = null;
            if (event.key === 'ArrowRight' || event.key === 'ArrowDown') next = (i + 1) % steps.length;
            if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') next = (i - 1 + steps.length) % steps.length;
            if (event.key === 'Home') next = 0;
            if (event.key === 'End') next = steps.length - 1;
            if (next !== null) {
                event.preventDefault();
                select(next, { focus: true });
            }
        });
    });

    scroller.append(list);
    wrap.append(scroller, panel);
    select(0, { scroll: false });
    return wrap;
}

function buildFeatures(project, number) {
    const features = project.features?.filter((f) => f && f.title);
    const flow = buildFlow(project.flow);
    if (!features?.length && !flow && !project.insight) return null;

    const sec = section('case-features', 'case-features');
    sec.setAttribute('aria-labelledby', 'case-features-title');
    const head = sectionHead(number, 'Features & implementation', 'What it does, and how it fits together');
    head.querySelector('h2').id = 'case-features-title';
    sec.append(head);

    if (features?.length) {
        const grid = el('ul', 'feature-grid');
        grid.setAttribute('role', 'list');
        features.forEach((feature, i) => {
            const li = el('li', 'feature');
            const card = el('div', 'feature__card');
            card.append(el('span', 'feature__num label', pad(i + 1)), el('h3', 'feature__title', feature.title));
            if (feature.text) card.append(el('p', 'feature__text', feature.text));
            li.append(card);
            grid.append(reveal(li, i % 4));
        });
        sec.append(grid);
    }

    if (flow) sec.append(flow);

    if (project.insight?.text) {
        const box = el('aside', 'insight');
        if (project.insight.label) box.append(el('p', 'insight__label label', project.insight.label));
        box.append(el('p', project.insight.mono ? 'insight__text insight__text--mono' : 'insight__text', project.insight.text));
        sec.append(reveal(box));
    }

    return sec;
}

/* ===================================================================== technologies */

function buildStack(project, number) {
    const groups = project.stack?.filter((g) => g && g.group && g.items?.length);
    if (!groups?.length) return null;

    const sec = section('case-stack', 'case-stack');
    sec.setAttribute('aria-labelledby', 'case-stack-title');
    const head = sectionHead(number, 'Technologies used', 'The tools behind it');
    head.querySelector('h2').id = 'case-stack-title';

    const grid = el('div', 'stack-grid');
    let hasPlanned = false;

    groups.forEach((group, i) => {
        const box = el('section', 'stack-group');
        box.setAttribute('aria-label', group.group);
        box.append(el('h3', 'stack-group__title label muted', group.group));

        const ul = el('ul', 'tag-list stack-group__list');
        ul.setAttribute('role', 'list');
        group.items.forEach((item) => {
            const name = typeof item === 'string' ? item : item.name;
            const planned = typeof item === 'object' && item.planned;
            if (!name) return;
            const li = el('li');
            const tag = el('span', planned ? 'tag tag--ghost' : 'tag', name);
            if (planned) {
                hasPlanned = true;
                tag.title = 'Planned';
                tag.append(el('span', 'visually-hidden', ' (planned)'));
            }
            li.append(tag);
            ul.append(li);
        });
        box.append(ul);
        grid.append(reveal(box, i));
    });

    sec.append(head, grid);
    if (hasPlanned) sec.append(reveal(el('p', 'stack-legend label muted', 'Dashed badges are planned and not yet part of the working build.'), 2));
    return sec;
}

/* ===================================================================== links */

function buildLinks(project, number) {
    const links = [];
    if (isUrl(project.githubUrl)) links.push({ href: project.githubUrl, label: 'GitHub repository', hint: 'Source code', aria: `GitHub repository for ${project.title}` });
    if (isUrl(project.liveUrl)) links.push({ href: project.liveUrl, label: 'Live demo', hint: 'Deployed application', aria: `Live demo of ${project.title}` });
    if (!links.length) return null; // nothing real to link to: the section is not drawn

    const sec = section('case-links', 'case-links');
    sec.setAttribute('aria-labelledby', 'case-links-title');
    const head = sectionHead(number, 'Project links', 'See it for yourself');
    head.querySelector('h2').id = 'case-links-title';

    const list = el('ul', 'link-list');
    list.setAttribute('role', 'list');
    links.forEach((link, i) => {
        const li = el('li');
        const a = el('a', 'link-row');
        a.href = link.href;
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        a.setAttribute('aria-label', `${link.aria} (opens in a new tab)`);
        const text = el('span', 'link-row__text');
        text.append(el('span', 'link-row__hint label muted', link.hint), el('span', 'link-row__label', link.label));
        const arrow = el('span', 'link-row__arrow', '↗');
        arrow.setAttribute('aria-hidden', 'true');
        a.append(text, arrow);
        li.append(a);
        list.append(reveal(li, i));
    });

    sec.append(head, list);
    return sec;
}

/* ===================================================================== next project */

function buildNext(project) {
    const all = getProjects();
    const foot = el('footer', 'case-next');

    if (all.length < 2) {
        const back = el('button', 'case-next__link case-next__link--solo');
        back.type = 'button';
        back.dataset.caseBack = '';
        back.append(el('span', 'case-next__label label muted', 'Keep exploring'), el('span', 'case-next__title', 'Back to all projects'));
        foot.append(back);
        return foot;
    }

    const next = all[(indexOfProject(project.id) + 1) % all.length];
    const a = el('a', 'case-next__link');
    a.href = projectUrl(next);
    a.dataset.caseNext = next.id;
    a.setAttribute('aria-label', `Next project: ${next.title}`);
    const arrow = el('span', 'case-next__arrow', '→');
    arrow.setAttribute('aria-hidden', 'true');
    a.append(
        el('span', 'case-next__label label muted', `Next project · ${numberOf(next)}`),
        el('span', 'case-next__title', next.title),
        arrow
    );
    foot.append(a);
    return foot;
}

/* ===================================================================== the page */

export function buildCase(project) {
    const all = getProjects();
    const index = indexOfProject(project.id);

    const root = el('div', 'case');
    root.dataset.project = project.id;

    /* ----- header: number, name, Go back, theme, reading progress ----- */
    const bar = el('header', 'case-bar');
    const back = el('button', 'case-back');
    back.type = 'button';
    back.dataset.caseBack = '';
    back.setAttribute('aria-label', 'Go back to the projects');
    const backArrow = el('span', 'case-back__arrow', '←');
    backArrow.setAttribute('aria-hidden', 'true');
    back.append(backArrow, el('span', 'case-back__text label', 'Go back'));

    const label = el('p', 'case-bar__title label');
    label.append(el('span', 'case-bar__num', numberOf(project)), el('span', 'case-bar__name', project.title), el('span', 'case-bar__total muted', `/ ${pad(all.length)}`));

    const side = el('div', 'case-bar__side');
    side.append(el('span', 'case-bar__brand label muted', 'Ishwari Ugale'));
    const theme = el('button', 'case-theme label');
    theme.type = 'button';
    theme.dataset.caseTheme = '';
    theme.setAttribute('aria-label', 'Switch between light and dark theme');
    theme.append(el('span', '', 'Theme'));
    side.append(theme);

    const progress = el('span', 'case-bar__progress');
    progress.setAttribute('aria-hidden', 'true');
    bar.append(back, label, side, progress);

    /* ----- body ----- */
    const article = el('article', 'case-main');
    article.setAttribute('aria-labelledby', 'case-title');
    article.append(buildHero(project, index, all.length));

    let n = 1;
    [buildProblem, buildSolution, buildFeatures, buildStack, buildLinks].forEach((make) => {
        const node = make(project, n);
        if (node) {
            article.append(node);
            n += 1;
        }
    });

    root.append(bar, article, buildNext(project));
    return root;
}

/* ===================================================================== behaviour */

export function initCaseBehaviour(root, scroller) {
    const cleanups = [];
    const bar = root.querySelector('.case-bar');

    /* theme: the real switch lives in index.html and is handled by navigation.js; this button just presses it */
    const theme = root.querySelector('[data-case-theme]');
    const realSwitch = document.querySelector('[data-switch="theme"]');
    if (theme && realSwitch) {
        const onClick = () => realSwitch.click();
        theme.addEventListener('click', onClick);
        cleanups.push(() => theme.removeEventListener('click', onClick));
    } else if (theme) {
        theme.hidden = true;
    }

    /* reading progress along the bottom of the bar */
    let ticking = false;
    const onScroll = () => {
        if (ticking) return;
        ticking = true;
        requestAnimationFrame(() => {
            const max = scroller.scrollHeight - scroller.clientHeight;
            bar?.style.setProperty('--read', max > 0 ? (scroller.scrollTop / max).toFixed(4) : '0');
            bar?.classList.toggle('is-stuck', scroller.scrollTop > 8);
            ticking = false;
        });
    };
    scroller.addEventListener('scroll', onScroll, { passive: true });
    cleanups.push(() => scroller.removeEventListener('scroll', onScroll));
    onScroll();

    /* sections and cards appear as they are reached */
    const items = [...root.querySelectorAll('[data-reveal]')];
    if (!motionOk() || typeof IntersectionObserver !== 'function') {
        items.forEach((node) => node.classList.add('is-in'));
    } else {
        const io = new IntersectionObserver(
            (entries) => {
                entries.forEach((entry) => {
                    if (!entry.isIntersecting) return;
                    entry.target.classList.add('is-in');
                    io.unobserve(entry.target);
                });
            },
            { root: scroller, rootMargin: '0px 0px -8% 0px', threshold: 0.08 }
        );
        items.forEach((node) => io.observe(node));
        cleanups.push(() => io.disconnect());
    }

    /* a soft light follows the cursor across feature cards (mouse only) */
    if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
        root.querySelectorAll('.feature__card').forEach((card) => {
            const move = (event) => {
                const r = card.getBoundingClientRect();
                card.style.setProperty('--mx', `${event.clientX - r.left}px`);
                card.style.setProperty('--my', `${event.clientY - r.top}px`);
            };
            card.addEventListener('pointermove', move);
            cleanups.push(() => card.removeEventListener('pointermove', move));
        });
    }

    return () => cleanups.forEach((fn) => fn());
}

/* The hero text rises in. The picture's own reveal is done by the page transition. */
export function playCaseIntro(root) {
    if (!motionOk()) return null;
    const title = root.querySelector('[data-intro-title]');
    const lines = root.querySelectorAll('[data-intro]');
    const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });
    if (title) tl.fromTo(title, { yPercent: 108 }, { yPercent: 0, duration: 1.05 }, 0);
    lines.forEach((node, i) => tl.fromTo(node, { opacity: 0, y: 22 }, { opacity: 1, y: 0, duration: 0.75 }, 0.15 + i * 0.07));
    return tl;
}
