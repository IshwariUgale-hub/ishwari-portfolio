/* project-mockups.js — built-in CSS illustrations that can stand in for a screenshot.

   A project uses one with   preview: { mockup: 'civicpulse', caption: '…' }   in projects-data.js.
   To add another, add a function here that returns an element, and register it in MOCKUPS.

   These are ILLUSTRATIONS, so the Work section always prints their caption under the frame.
   Everything in them is taken from the real interface (page names, card titles, matching factors, task
   stages). They contain no statistics and nothing that pretends to be live data. Styles: work.css (.mc-*). */

const NAV = ['Dashboard', 'Heatmap', 'Task Board', 'Volunteers', 'Reports', 'Survey', 'Analytics', 'Settings'];

// The six factors in the README's volunteer-matching description. The bar lengths are decorative.
const FACTORS = [
    ['Skills', 88],
    ['Proximity', 72],
    ['Availability', 80],
    ['Reliability', 66],
    ['Workload', 54],
    ['Task history', 70],
];

// The stages of the task board in the app
const STAGES = [
    ['Unassigned', 'red', 2],
    ['Assigned', 'amber', 1],
    ['In Progress', 'blue', 2],
    ['Completed', 'green', 1],
];

// Map dots: x, y (percent), urgency ('hi' | 'mid' | 'lo'), size
const DOTS = [
    [22, 58, 'hi', 1.3],
    [31, 46, 'mid', 1],
    [38, 66, 'lo', 0.8],
    [47, 36, 'hi', 1.5],
    [55, 54, 'mid', 1.1],
    [63, 30, 'lo', 0.8],
    [70, 62, 'hi', 1.2],
    [78, 44, 'mid', 0.9],
    [85, 70, 'lo', 0.7],
    [44, 72, 'lo', 0.7],
    [28, 32, 'lo', 0.7],
];

function civicpulse() {
    const root = document.createElement('div');
    root.className = 'mc';
    root.setAttribute('aria-hidden', 'true');

    const nav = NAV.map((label, i) => `<li class="mc-nav__item${i === 0 ? ' is-on' : ''}"><i></i>${label}</li>`).join('');
    const dots = DOTS.map(
        ([x, y, level, size]) => `<i class="mc-dot mc-dot--${level}" style="left:${x}%;top:${y}%;--s:${size}"></i>`
    ).join('');
    const factors = FACTORS.map(
        ([label, value]) => `<li class="mc-factor"><span>${label}</span><b><i style="width:${value}%"></i></b></li>`
    ).join('');
    const stages = STAGES.map(
        ([label, tone, count]) =>
            `<div class="mc-stage mc-stage--${tone}"><p>${label}</p>${'<span></span>'.repeat(count)}</div>`
    ).join('');

    root.innerHTML = `
        <div class="mc-win">
            <aside class="mc-side">
                <p class="mc-brand"><i></i>CivicPulse</p>
                <ul class="mc-nav">${nav}</ul>
            </aside>
            <div class="mc-main">
                <header class="mc-top">
                    <p>NGO Dashboard</p>
                    <span class="mc-chip">Urgent</span>
                </header>
                <div class="mc-grid">
                    <section class="mc-card mc-map">
                        <h4>Mumbai Live Map</h4>
                        <div class="mc-map__plot">${dots}</div>
                    </section>
                    <section class="mc-card mc-match">
                        <h4>AI Recommended</h4>
                        <p class="mc-who"><i></i><span></span></p>
                        <ul class="mc-factors">${factors}</ul>
                    </section>
                </div>
                <section class="mc-card mc-board">
                    <h4>Task Board</h4>
                    <div class="mc-stages">${stages}</div>
                </section>
            </div>
        </div>`;

    return root;
}

/* ----- CropCare-AI: page names and the detection flow come from the repository README. No numbers or
   disease names are shown, because the illustration is not real output. ----- */

const CC_NAV = ['Dashboard', 'Disease Detection', 'History', 'Crop Statistics', 'Weather', 'Profile', 'Settings'];

function cropcare() {
    const root = document.createElement('div');
    root.className = 'mc mc--cc';
    root.setAttribute('aria-hidden', 'true');

    const nav = CC_NAV.map((label, i) => `<li class="mc-nav__item${i === 1 ? ' is-on' : ''}"><i></i>${label}</li>`).join('');
    const rows = [0, 1, 2].map(() => '<li class="cc-row"><i></i><span></span><b></b></li>').join('');

    root.innerHTML = `
        <div class="mc-win cc-win">
            <aside class="mc-side">
                <p class="mc-brand"><i></i>CropCare-AI</p>
                <ul class="mc-nav">${nav}</ul>
            </aside>
            <div class="mc-main">
                <header class="mc-top">
                    <p>Disease Detection</p>
                    <span class="mc-chip cc-chip">Upload a leaf</span>
                </header>
                <div class="mc-grid">
                    <section class="mc-card cc-leafcard">
                        <h4>Leaf image</h4>
                        <div class="cc-leaf"><span class="cc-leaf__blade"></span><span class="cc-leaf__vein"></span><span class="cc-leaf__heat"></span></div>
                    </section>
                    <section class="mc-card cc-result">
                        <h4>Prediction</h4>
                        <p class="cc-line cc-line--l"></p>
                        <p class="cc-line cc-line--m"></p>
                        <div class="cc-conf"><span>Confidence</span><b><i></i></b></div>
                        <p class="cc-tag">Grad-CAM overlay</p>
                    </section>
                </div>
                <section class="mc-card cc-history">
                    <h4>Detection history</h4>
                    <ul>${rows}</ul>
                </section>
            </div>
        </div>`;

    return root;
}

export const MOCKUPS = { civicpulse, cropcare };

export function buildMockup(name) {
    const make = MOCKUPS[name];
    return make ? make() : null;
}
