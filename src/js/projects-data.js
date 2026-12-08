/* projects-data.js — the ONLY file you edit to add, change, remove or reorder a project.

   Everything is drawn from this list: the horizontal showcase in the Work section, the project bar
   under it, the numbering (01, 02, 03 … follows the order below), and every case-study page
   (/projects/<id>). There is no placeholder or "coming soon" card: the page shows exactly the
   projects listed here.

   HOW TO ADD A PROJECT
   1. Copy one whole object below and paste it at the end of the list.
   2. Change `id` (lowercase, no spaces: it becomes the URL /projects/<id>) and the other fields.
   3. Delete every field you have no honest content for. Sections with no content are not drawn.
   4. Save. The showcase, the bar, the numbers, the scroll distance and the case page update themselves.

   REQUIRED:  id, title, category, description
   EVERYTHING ELSE IS OPTIONAL

   SHOWCASE FIELDS
     category      'web' or 'ai'  (labels live in `categories` below)
     tagline       one short line shown on the case page
     description   2 sentences at most (the Work section)
     technologies  short badge labels (the Work section and the case-study hero)
     highlights    up to 4 short facts (the Work section)
     status        'prototype' | 'in-progress' | 'complete' | 'planned'. Only set what is true.
     note          a footnote for anything a visitor could misread
     tone          glow colour behind the preview: 'ember' | 'tide' | 'leaf'
     preview       ONE of
                     { image: { src: '/images/projects/name.webp', alt: '…' }, caption: '…' }
                     { mockup: 'civicpulse', caption: '…' }   (built-in CSS illustration, see project-mockups.js)

   CASE-STUDY FIELDS
     overview      one or two sentences under the title
     problem       { who, summary, why, points: [] }
     solution      { summary, points: [] }
     features      [{ title, text }]
     flow          { title, intro, steps: [{ label, text, planned? }] }   an interactive step-by-step
     insight       { label, text, mono? }                                  one highlighted fact
     stack         [{ group: 'Frontend', items: ['React', { name: 'MySQL', planned: true }] }]
     githubUrl     optional. The button appears only when this is set.
     liveUrl       optional. The button appears only when this is set. Never add a link you have not opened.

   Screenshots go in  public/images/projects/  and are referenced as  /images/projects/<file>
*/

export const categories = [
    { id: 'web', label: 'Web Development' },
    { id: 'ai', label: 'AI & Data Science' },
];

export const projects = [
    /* ------------------------------------------------------------------ CivicPulse */
    {
        id: 'civicpulse',
        title: 'CivicPulse',
        category: 'web',
        tagline: 'Community needs, turned into action.',
        description:
            'An AI-powered community resource coordination platform that helps NGOs turn fragmented community needs into actionable tasks, prioritize urgency, match volunteers and track impact.',
        overview:
            'A coordination platform for NGOs: scattered reports go in, and prioritised tasks, matched volunteers and a live view of impact come out.',
        technologies: ['React', 'Vite', 'Tailwind CSS', 'Node.js', 'Express', 'Firebase', 'Groq / Gemini'],
        highlights: [
            'Urgency scoring and categorisation',
            'Duplicate report handling',
            'Six-factor volunteer matching',
            'Live heatmap and impact dashboard',
        ],
        note: 'Parts of the interface, such as the task board, run on sample data in this build.',
        status: 'prototype',
        tone: 'tide',
        preview: {
            mockup: 'civicpulse',
            caption: 'Interface illustration based on the app’s screens, not a screenshot.',
        },
        problem: {
            who: 'Local NGOs, and the volunteers and communities they coordinate.',
            summary:
                'NGOs collect critical community data through paper surveys, WhatsApp messages and field officer notes. Nothing joins those sources together.',
            points: [
                'Fragmented, unstructured data',
                'No unified view of community needs',
                'Manual and slow volunteer coordination',
                'Delayed response in emergencies',
            ],
            why: 'Tools such as Google Forms, Excel, KoboToolbox and WhatsApp each solve an isolated problem, but none of them connects the whole workflow, so urgent needs wait.',
        },
        solution: {
            summary:
                'CivicPulse closes the loop. Community members report needs, the AI scores and routes them, volunteers are matched and dispatched, and the resulting impact is tracked and published.',
            points: [
                'Reports arrive in several formats and become structured data.',
                'Every need gets an urgency score and a category.',
                'The best-fit volunteer is recommended, with a fallback chain so no task is dropped.',
                'Coordinators follow tasks on a board and results on an impact dashboard.',
            ],
        },
        features: [
            { title: 'Flexible data collection', text: 'Quick form, detailed report, CSV upload and OCR, with voice-to-text and an offline-capable PWA that syncs when back online.' },
            { title: 'AI engine', text: 'Urgency scoring, automatic categorisation, deduplication of repeated reports, situation reports, need forecasting and volunteer burnout detection.' },
            { title: 'Live heatmap', text: 'Real-time urgency visualisation with category filters and interactive need pins.' },
            { title: 'Smart volunteer matching', text: 'A six-factor ranking: skills, proximity, availability, reliability, workload and task history.' },
            { title: 'Task management', text: 'A Kanban lifecycle: Unassigned, Assigned, In Progress, Completed, Verified, with real-time updates.' },
            { title: 'Impact dashboard', text: 'Needs resolved, people helped, volunteer hours and response-time analytics.' },
            { title: 'Resource tracking', text: 'Inventory management with resources linked to tasks.' },
            { title: 'Donor transparency', text: 'A public impact portal with real-time updates and geo-tagged proof of work.' },
        ],
        flow: {
            title: 'The loop it closes',
            intro: 'Eight stages, from a raw report to the next round of improvement.',
            steps: [
                { label: 'Collect', text: 'Quick forms, detailed reports, CSV upload and OCR, plus voice-to-text and an offline-capable PWA.' },
                { label: 'Analyze', text: 'The AI engine categorises each report and merges duplicates.' },
                { label: 'Prioritize', text: 'Every need receives an urgency score, so the most pressing work rises first.' },
                { label: 'Match', text: 'Volunteers are ranked on six factors and the best fit is recommended.' },
                { label: 'Deploy', text: 'Tasks move across the Kanban board from Unassigned to Verified.' },
                { label: 'Track', text: 'Updates arrive in real time, and resources are linked to the tasks that use them.' },
                { label: 'Report', text: 'The impact dashboard and the public donor portal show what was resolved.' },
                { label: 'Improve', text: 'Need forecasting and burnout detection point to where to act next.' },
            ],
        },
        insight: {
            label: 'How urgency is scored',
            mono: true,
            text: 'Urgency = (Severity × 0.35) + (People affected × 0.25) + (Time sensitivity × 0.20) + (Vulnerability index × 0.15) − (Duplication penalty × 0.05)',
        },
        stack: [
            { group: 'Frontend', items: ['React (Vite)', 'Tailwind CSS', 'Framer Motion', 'Leaflet + OpenStreetMap', 'Zustand', 'React Query'] },
            { group: 'Backend', items: ['Node.js 20', 'Express', 'Redis', 'Server-Sent Events'] },
            { group: 'Database & auth', items: ['Firebase Firestore', 'Firebase Authentication', 'Firebase Storage'] },
            { group: 'Machine learning / AI', items: ['Groq API (LLaMA 3 70B)', 'Google Gemini 1.5 Flash (fallback)'] },
            { group: 'Tools & services', items: ['Twilio', 'Sentry', 'Pino', 'Vercel', 'Render'] },
        ],
        githubUrl: 'https://github.com/IshwariUgale-hub/civicpluse',
        // The README lists https://civicpulse.vercel.app as the frontend, but that address has NOT been opened and
        // confirmed, so no demo link is shown. After you have checked it, add:  liveUrl: 'https://civicpulse.vercel.app',
    },

    /* ------------------------------------------------------------------ FraudScope AI */
    {
        id: 'fraudscope-ai',
        title: 'FraudScope AI',
        category: 'ai',
        tagline: 'Detect. Explain. Prioritize. Protect.',
        description:
            'An explainable financial fraud intelligence prototype that evaluates transaction risk, identifies suspicious behavioural signals and provides human-readable reasons behind its predictions.',
        overview:
            'A fraud-scoring prototype that gives every transaction a 0 to 100 risk score and says, in plain language, why it was flagged.',
        technologies: ['Python', 'scikit-learn', 'Pandas', 'NumPy', 'Streamlit'],
        highlights: [
            'Risk score from 0 to 100: LOW, MEDIUM or HIGH',
            'Behavioural feature engineering',
            'Gradient-boosted model plus a rules engine',
            'A plain-language reason for every score',
        ],
        note: 'A machine-learning prototype for demonstration. It is not connected to any bank, UPI, payment gateway or customer data.',
        status: 'prototype',
        tone: 'ember',
        preview: {
            image: {
                src: '/images/projects/fraudscope-dashboard.webp',
                alt: 'The FraudScope AI dashboard scoring a simulated transaction 88 out of 100, high risk, with plain-language reasons.',
            },
            caption: 'Screenshot of the local Streamlit dashboard, using simulated data.',
        },
        problem: {
            who: 'Fraud analysts and reviewers who have to verify flagged transactions.',
            summary:
                'Many fraud models return a bare “Fraud / Not Fraud” label. That gives an analyst nothing to act on: how risky is it, why was it flagged, and what should happen next?',
            points: [
                'Fraud data is heavily imbalanced, so plain accuracy is misleading.',
                'Features that quietly use a customer’s future behaviour make every metric look better than it really is.',
            ],
            why: 'A suspicious transaction is not automatically fraudulent. A useful system has to support verification and investigation, not just raise an alarm.',
        },
        solution: {
            summary:
                'FraudScope AI scores a transaction from 0 to 100, assigns a risk level, explains why it was flagged and recommends an action.',
            points: [
                'The score is an ML component (up to 60) plus behavioural rules (up to 40).',
                'An analyst sees how much of a score came from the model and how much from explicit signals.',
                'The Streamlit dashboard scores a transaction, lists a prioritised alert queue and reports model performance.',
            ],
        },
        features: [
            { title: 'Risk score and level', text: 'A 0 to 100 score mapped to LOW (0–30), MEDIUM (31–70) or HIGH (71–100).' },
            { title: 'Behavioural features', text: 'Amount against the customer’s own baseline, hour, night flag, velocity, new device, new location and history depth.' },
            { title: 'Gradient-boosted model', text: 'Class-weighted, trained with a chronological split, with the threshold picked from the precision–recall curve.' },
            { title: 'Auditable rules engine', text: 'Explicit behavioural rules that add to the score and produce the human-readable reasons.' },
            { title: 'Reasons and next action', text: 'A plain-language summary with a recommended action, such as holding for extra verification.' },
            { title: 'Prioritised alert queue', text: 'Flagged transactions ordered so an analyst sees the riskiest first.' },
            { title: 'Honest evaluation', text: 'Precision, recall, F1, PR-AUC, ROC-AUC and the confusion matrix. Accuracy is deliberately not reported.' },
            { title: 'Runs with zero downloads', text: 'A built-in transaction simulator trains the model out of the box; the IEEE-CIS dataset can be dropped in instead.' },
        ],
        flow: {
            title: 'From raw data to a reason',
            intro: 'The six stages of the pipeline, each in its own file.',
            steps: [
                { label: 'Preprocessing', text: 'Raw data becomes canonical events: user, timestamp, amount, device, location and the fraud label. It adapts IEEE-CIS data or generates realistic synthetic data.' },
                { label: 'Features', text: 'Behavioural features are built in one chronological pass, using only information available before each transaction.' },
                { label: 'Model', text: 'Gradient-boosted trees, class-weighted, with a chronological train/test split.' },
                { label: 'Risk engine', text: 'Score = ML component (max 60) + behavioural rules (max 40), plus the readable reasons.' },
                { label: 'Predictor', text: 'One object the dashboard calls to score a transaction for a given customer.' },
                { label: 'Dashboard', text: 'A Streamlit app to score a transaction, review the alert queue and inspect model performance.' },
            ],
        },
        insight: {
            label: 'Why the score has two parts',
            text: 'The model catches patterns nobody wrote down. The rules are auditable and produce the “why” sentence. Keeping them separate means an analyst can always see how much came from a black box and how much from an explicit signal.',
        },
        stack: [
            { group: 'Language', items: ['Python'] },
            { group: 'Machine learning / data', items: ['scikit-learn (gradient-boosted trees)', 'Pandas', 'NumPy', 'joblib'] },
            { group: 'Dashboard', items: ['Streamlit'] },
            { group: 'Tools & libraries', items: ['Matplotlib', 'Seaborn', 'Jupyter'] },
        ],
        githubUrl: 'https://github.com/IshwariUgale-hub/FraudScope-ai',
        // No hosted demo exists: the dashboard runs locally, so there is deliberately no liveUrl.
    },

    /* ------------------------------------------------------------------ CropCare-AI */

    {
        id: 'cropcare-ai',
        title: 'CropCare-AI',
        category: 'ai',
        tagline: 'Healthier crops, caught early.',
        description:
            'An AI-powered smart farming platform that detects crop diseases from leaf images, provides prediction confidence and Grad-CAM visual explanations, and helps farmers monitor crop health through an integrated dashboard.',
        overview:
            'CropCare-AI combines deep learning, image processing and a connected web application to help farmers identify crop diseases. Farmers can upload leaf images, receive AI-powered predictions, understand model explanations and manage their detection records from one dashboard.',

        technologies: [
            'React',
            'Vite',
            'Tailwind CSS',
            'JavaScript',
            'Python',
            'FastAPI',
            'MySQL',
            'TensorFlow',
            'Keras',
            'MobileNetV2',
            'NumPy',
            'Pillow',
            'Grad-CAM',
        ],

        highlights: [
            'AI-powered crop disease classification from leaf images',
            'Grad-CAM visual explanations for model predictions',
            'Connected detection history and crop statistics',
            'Integrated weather information and farmer dashboard',
        ],

        status: 'complete',
        tone: 'leaf',

        preview: {
            mockup: 'cropcare',
            caption: 'A visual overview of the CropCare-AI application.',
        },

        problem: {
            who: 'Farmers, especially those without easy access to agricultural experts.',
            summary:
                'Crop diseases can significantly affect agricultural productivity and crop quality. Identifying symptoms early and understanding possible diseases can help farmers make timely decisions.',
            points: [
                'Identifying crop diseases manually can be difficult and time-consuming.',
                'Access to expert agricultural consultation is not always convenient.',
                'Managing crop health and previous disease detections can become difficult without a centralised system.',
            ],
            why:
                'Early disease identification helps farmers understand crop health conditions and take appropriate preventive or corrective measures.',
        },

        solution: {
            summary:
                'CropCare-AI provides an integrated platform where farmers can upload crop leaf images, receive AI-based disease predictions, view confidence scores and Grad-CAM explanations, and manage detection records through a connected dashboard.',
            points: [
                'Upload crop leaf images through a responsive web interface.',
                'Process images through an integrated Python FastAPI backend.',
                'Use a trained TensorFlow image classification model for disease prediction.',
                'Visualise model attention through Grad-CAM explanations.',
                'Store and retrieve detection records using MySQL.',
                'Monitor crop statistics, weather information and detection history from the dashboard.',
            ],
        },

        features: [
            {
                title: 'Landing, login and signup',
                text: 'Application introduction and user authentication interfaces.',
            },
            {
                title: 'Dashboard',
                text: 'A centralised dashboard displaying crop scanning statistics, recent detections, crop health information and weather updates.',
            },
            {
                title: 'AI disease detection',
                text: 'Upload a crop leaf image and receive an AI-powered disease classification with a prediction confidence score.',
            },
            {
                title: 'Grad-CAM visualisation',
                text: 'Generates visual heatmaps highlighting the image regions that influence the model prediction.',
            },
            {
                title: 'Detection history',
                text: 'Stores and displays previous detection records, allowing farmers to review their crop disease analysis.',
            },
            {
                title: 'Crop statistics',
                text: 'Provides crop-related statistics and insights through the application dashboard.',
            },
            {
                title: 'Weather information',
                text: 'Displays weather-related information to help farmers stay informed about environmental conditions.',
            },
            {
                title: 'Profile and settings',
                text: 'Manage personal and farm information, application preferences, language, notifications and detection settings.',
            },
        ],

        flow: {
            title: 'From a leaf photo to an intelligent prediction',
            intro:
                'An integrated end-to-end workflow connecting image upload, backend processing, AI inference, visual explanation and database storage.',
            steps: [
                {
                    label: 'Upload',
                    text: 'The farmer signs in, opens the dashboard and uploads a crop leaf image.',
                },
                {
                    label: 'Backend API',
                    text: 'The FastAPI backend receives the image and handles the application request.',
                },
                {
                    label: 'Preprocess',
                    text: 'The image is loaded, processed and resized to the required 224 × 224 input dimensions.',
                },
                {
                    label: 'Classify',
                    text: 'The trained TensorFlow/Keras CNN model, using a MobileNetV2 base, predicts the crop disease.',
                },
                {
                    label: 'Explain',
                    text: 'Grad-CAM generates a visual explanation highlighting the image regions that influenced the prediction.',
                },
                {
                    label: 'Store',
                    text: 'The prediction details and detection record are saved in MySQL and made available through detection history.',
                },
            ],
        },

        stack: [
            {
                group: 'Frontend',
                items: [
                    'React',
                    'Vite',
                    'Tailwind CSS',
                    'Lucide React',
                    'JavaScript',
                ],
            },
            {
                group: 'Backend',
                items: [
                    'Python',
                    'FastAPI',
                ],
            },
            {
                group: 'Database',
                items: [
                    'MySQL',
                ],
            },
            {
                group: 'Machine learning / image processing',
                items: [
                    'TensorFlow / Keras',
                    'CNN (MobileNetV2 base)',
                    'NumPy',
                    'Pillow',
                    'Grad-CAM',
                ],
            },
        ],

        githubUrl: 'https://github.com/IshwariUgale-hub/CropCare-AI',
    },

];
