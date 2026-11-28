/* projects.js — draws the Work section from the list below.
   An empty project {} shows a neutral placeholder. To add a real project,
   fill in the fields of one entry. Anything you leave out stays a placeholder. */

/*
  Fields you can use:
  {
    title: 'Your project title',
    description: 'One or two honest sentences.',
    tags: ['HTML', 'CSS', 'JavaScript'],
    status: 'in-progress',          // 'planned' | 'in-progress' | 'complete' (optional)
    github: 'https://github.com/…', // this project's repository (optional)
    demo: 'https://…',              // live demo (optional)
    image: { src: '/images/your-image.jpg', alt: 'Describe the image' },
  }
*/
export const projects = [{}, {}, {}, {}];

const STATUS_LABELS = {
    planned: 'Planned',
    'in-progress': 'In progress',
    complete: 'Complete',
};

function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
}

function link(href, text) {
    const a = el('a', 'text-link label', text);
    a.href = href;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    return a;
}

function buildProject(project, index) {
    const number = String(index + 1).padStart(2, '0');
    const isPlaceholder = !project.title;

    const item = el('li', 'work-list__item');
    const article = el('article', 'project');
    if (isPlaceholder) article.classList.add('is-placeholder');
    const titleId = `project-title-${number}`;
    article.setAttribute('aria-labelledby', titleId);

    // ----- Text side -----
    const text = el('div', 'project__text');
    text.append(el('p', 'label project__index muted', `Project ${number}`));

    if (project.status && STATUS_LABELS[project.status]) {
        text.append(el('p', `status status--${project.status} label`, STATUS_LABELS[project.status]));
    } else if (isPlaceholder) {
        text.append(el('p', 'status status--ghost label', 'Status (optional)'));
    }

    const title = el('h3', 'project__title', project.title || 'Project title will be added');
    title.id = titleId;
    text.append(title);

    text.append(el('p', 'project__description', project.description || 'Description will be added later'));

    const tags = el('ul', 'tag-list');
    tags.setAttribute('role', 'list');
    const tagList = project.tags && project.tags.length ? project.tags : ['Technology', 'Technology', 'Technology'];
    tagList.forEach((name) => {
        const li = el('li');
        li.append(el('span', project.tags && project.tags.length ? 'tag' : 'tag tag--ghost', name));
        tags.append(li);
    });
    text.append(tags);

    const links = el('div', 'project__links');
    if (project.github) links.append(link(project.github, 'GitHub ↗'));
    if (project.demo) links.append(link(project.demo, 'Live demo ↗'));
    if (isPlaceholder) {
        links.append(el('p', 'label muted', 'GitHub and live demo links will be added'));
    }
    if (links.children.length) text.append(links);

    // ----- Media side -----
    const media = el('div', 'media-frame project__media');
    if (project.image && project.image.src) {
        const img = el('img');
        img.src = project.image.src;
        img.alt = project.image.alt || '';
        img.loading = 'lazy';
        media.classList.add('media-frame--filled');
        media.append(img);
    } else {
        media.append(el('span', 'label muted', 'Image will be added'));
    }

    article.append(text, media);
    item.append(article);
    return item;
}

export function initProjects() {
    const list = document.getElementById('work-list');
    if (!list) return;
    list.replaceChildren(...projects.map(buildProject));
}