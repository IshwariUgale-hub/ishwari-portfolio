/* contact.js — the Contact section's links (from config.js), résumé, optional phone stamp, and copy-to-clipboard.
   The scroll animation lives in contact-scene.js. */

import { siteConfig } from './config.js';

/* Links come from config.js. The hrefs in index.html are only a fallback for when JavaScript is off. */
function setupLinks() {
    const urls = {
        email: siteConfig.email ? `mailto:${siteConfig.email}` : '',
        linkedin: siteConfig.linkedinUrl,
        github: siteConfig.githubUrl,
    };

    document.querySelectorAll('[data-contact-link]').forEach((link) => {
        const href = urls[link.dataset.contactLink];
        if (href) link.href = href;
    });

    if (siteConfig.email) {
        document.querySelectorAll('[data-copy="email"], .ct-copy').forEach((button) => {
            button.dataset.copy = siteConfig.email;
        });
    }
}

function setupResume() {
    document.querySelectorAll('[data-resume]').forEach((link) => {
        if (siteConfig.resumeUrl) {
            link.href = siteConfig.resumeUrl;
            link.target = '_blank';
            link.rel = 'noopener noreferrer';
        } else {
            link.removeAttribute('href');
            link.setAttribute('aria-disabled', 'true');
            link.classList.add('is-disabled');
            // Stamps are icons, so only plain text links get their text replaced
            if (!link.classList.contains('stamp')) {
                link.textContent = link.dataset.pending || 'Coming soon';
            }
        }
    });
}

/* Phone: one more stamp on the letter, only when showPhone is true in config.js */
function setupPhone() {
    if (!siteConfig.showPhone || !siteConfig.phone) return;
    const list = document.getElementById('contact-list');
    if (!list) return;

    const digits = siteConfig.phone.replace(/[^\d+]/g, '');

    const item = document.createElement('li');
    item.innerHTML = `
        <a class="stamp stamp--phone" data-contact-word="Phone" aria-label="Call Ishwari">
            <span class="stamp__paper">
                <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                    <path d="M6.6 3.5h2.7l1.3 3.6-1.7 1.2a10 10 0 0 0 5.8 5.8l1.2-1.7 3.6 1.3v2.7a1.8 1.8 0 0 1-1.9 1.8A15.4 15.4 0 0 1 4.8 5.4 1.8 1.8 0 0 1 6.6 3.5Z" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/>
                </svg>
            </span>
        </a>`;
    item.querySelector('a').href = `tel:${digits}`;
    list.append(item);
}

async function copyText(text) {
    try {
        await navigator.clipboard.writeText(text);
        return true;
    } catch (error) {
        // Fallback for browsers that block the Clipboard API
        const area = document.createElement('textarea');
        area.value = text;
        area.setAttribute('readonly', '');
        area.style.position = 'fixed';
        area.style.opacity = '0';
        document.body.append(area);
        area.select();
        let ok = false;
        try {
            ok = document.execCommand('copy');
        } catch (e) {
            ok = false;
        }
        area.remove();
        return ok;
    }
}

function setupCopy() {
    const status = document.getElementById('copy-status');

    document.addEventListener('click', async (event) => {
        const button = event.target.closest('[data-copy]');
        if (!button) return;

        const original = button.dataset.label || button.textContent;
        button.dataset.label = original;

        const ok = await copyText(button.dataset.copy);
        button.textContent = ok ? 'Copied' : 'Copy failed';
        if (status) status.textContent = ok ? 'Copied to clipboard' : 'Could not copy';

        window.setTimeout(() => {
            button.textContent = original;
            if (status) status.textContent = '';
        }, 1800);
    });
}

export function initContact() {
    setupLinks();
    setupResume();
    setupPhone();
    setupCopy();
}