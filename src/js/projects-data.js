/* projects-data.js — everything the Work section shows. This is the ONLY file you edit to add a project.

   HOW TO ADD A PROJECT
   1. Copy one object in `projects` below and paste it at the end of the list.
   2. Change the fields. Leave out any field you don't have (no live demo? no `liveUrl` line).
   3. Save. The section draws it, counts it, filters it by category and puts it on the correct side.
      Rows alternate automatically (text left, then preview left, and so on).

   PROJECT FIELDS
     id            unique, lowercase, no spaces (used for the row's anchor)
     number        optional, e.g. '03'. If left out, the order in this list is used.
     title         project name
     category      'web' or 'ai'  (the ids from `categories` below)
     description   one or two honest sentences
     technologies  list of short labels
     highlights    optional, up to four short facts (shown as a small ruled list)
     note          optional footnote for anything a visitor should not misread
     preview       what the large frame shows. Use ONE of:
                     { image: { src: '/images/projects/name.webp', alt: 'what the picture shows' }, caption: '…' }
                     { mockup: 'civicpulse', caption: '…' }   (a built-in CSS illustration, see project-mockups.js)
                   If the image is missing or fails to load, a quiet placeholder is shown instead.
     githubUrl     optional, “View GitHub” appears only when this is set
     liveUrl       optional, “Live demo” appears only when this is set. Never add a link you have not opened.
     status        optional: 'prototype' | 'in-progress' | 'complete' | 'planned'. Only set what is true.
     featured      true = large preview. false = a more compact row.
     tone          'ember' (warm red glow) or 'tide' (teal glow) behind the preview

   Screenshots go in  public/images/projects/  and are referenced as  /images/projects/<file>
*/

export const workSettings = {
    // Adds an "All" tab in front of the categories, so both projects can be seen alternating in one list.
    showAllTab: true,
    // The tab that is open first: 'all', or a category id.
    defaultCategory: 'all',
};

export const categories = [
    { id: 'web', label: 'Web Development', short: 'Web' },
    { id: 'ai', label: 'AI & Data Science', short: 'AI & DS' },
];

export const projects = [
    {
        id: 'civicpulse',
        number: '01',
        title: 'CivicPulse',
        category: 'web',
        description:
            'An AI-powered community resource coordination platform that helps NGOs turn fragmented community needs into actionable tasks, prioritize urgency, match volunteers and track impact.',
        technologies: ['React', 'Vite', 'Tailwind CSS', 'Node.js', 'Express', 'Firebase', 'AI / ML integrations'],
        // Taken from the repository README
        highlights: [
            'Urgency scoring and categorisation',
            'Duplicate report handling',
            'Six-factor volunteer matching',
            'Live heatmap and impact dashboard',
        ],
        // Accurate by inspection: the task board is built on sample data in this repository.
        note: 'Parts of the interface, such as the task board, run on sample data in this build.',
        preview: {
            mockup: 'civicpulse',
            caption: 'Interface illustration based on the app’s screens, not a screenshot.',
        },
        githubUrl: 'https://github.com/IshwariUgale-hub/civicpluse',
        // The README lists https://civicpulse.vercel.app as the frontend, but that address has NOT been opened and
        // confirmed from here, so no demo link is shown. Add  liveUrl: 'https://…'  once you have checked it.
        // liveUrl: '',
        status: 'prototype',
        featured: true,
        tone: 'tide',
    },
    {
        id: 'fraudscope-ai',
        number: '02',
        title: 'FraudScope AI',
        category: 'ai',
        description:
            'An explainable financial fraud intelligence prototype that evaluates transaction risk, identifies suspicious behavioural signals and provides human-readable reasons behind its predictions.',
        technologies: ['Python', 'scikit-learn', 'Pandas', 'NumPy', 'Streamlit'],
        // Taken from the repository README
        highlights: [
            'Risk score from 0 to 100: LOW, MEDIUM or HIGH',
            'Behavioural feature engineering',
            'Gradient-boosted model plus a rules engine',
            'A plain-language reason for every score',
        ],
        note: 'A machine-learning prototype for demonstration. It is not connected to any bank, UPI, payment gateway or customer data.',
        preview: {
            image: {
                src: '/images/projects/fraudscope-dashboard.webp',
                alt: 'The FraudScope AI dashboard scoring a simulated transaction 88 out of 100, high risk, with plain-language reasons.',
            },
            caption: 'Screenshot of the local Streamlit dashboard, using simulated data.',
        },
        githubUrl: 'https://github.com/IshwariUgale-hub/FraudScope-ai',
        // No hosted demo exists: the dashboard runs locally, so there is deliberately no liveUrl.
        status: 'prototype',
        featured: true,
        tone: 'ember',
    },

    /* ↓ Add your next project here. Example:
    {
        id: 'my-next-project',
        title: 'My Next Project',
        category: 'web',                    // 'web' or 'ai'
        description: 'One or two honest sentences.',
        technologies: ['HTML', 'CSS', 'JavaScript'],
        preview: { image: { src: '/images/projects/my-next-project.webp', alt: 'Describe the picture' }, caption: 'Screenshot of …' },
        githubUrl: 'https://github.com/…',
        featured: true,
        tone: 'tide',
    },
    */
];

/* Quiet “reserved” rows that show where future work will go. They are NOT projects: they have no links and no
   fictional content. Delete an entry to remove its row. When a category has a real project in place of a slot,
   you can leave the slot here too; it simply follows the real projects.
   Numbers continue after the real projects automatically. */
export const reservedSlots = [
    {
        id: 'slot-web',
        category: 'web',
        kicker: 'Reserved',
        title: 'Next experiment',
        text: 'Space for the next web build.',
    },
    {
        id: 'slot-ai',
        category: 'ai',
        kicker: 'Reserved',
        title: 'Future work',
        text: 'Space for the next model or data story.',
    },
];
