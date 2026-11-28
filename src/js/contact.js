/* contact.js — résumé links, optional phone number, and copy-to-clipboard. */

import { siteConfig } from './config.js';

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
            link.textContent = link.dataset.pending || 'Coming soon';
        }
    });
}

function setupPhone() {
    if (!siteConfig.showPhone || !siteConfig.phone) return;
    const list = document.getElementById('contact-list');
    if (!list) return;

    const digits = siteConfig.phone.replace(/[^\d+]/g, '');

    const row = document.createElement('li');
    row.className = 'contact-row';

    const label = document.createElement('span');
    label.className = 'label contact-row__label muted';
    label.textContent = 'Phone';

    const value = document.createElement('a');
    value.className = 'contact-row__value';
    value.href = `tel:${digits}`;
    value.textContent = siteConfig.phone;

    const copy = document.createElement('button');
    copy.type = 'button';
    copy.className = 'pill pill--small';
    copy.dataset.copy = siteConfig.phone;
    copy.textContent = 'Copy';
    copy.setAttribute('aria-label', 'Copy phone number');

    row.append(label, value, copy);
    list.append(row);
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
    setupResume();
    setupPhone();
    setupCopy();
}