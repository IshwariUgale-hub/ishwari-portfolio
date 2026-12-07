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
            'A smart-farming application designed to help farmers identify crop diseases from leaf photos, with confidence scores, Grad-CAM explanations and a dashboard for detection history.',
        overview:
            'A farmer uploads a photo of a crop leaf and gets an AI-based disease prediction, with a dashboard to keep track of past detections.',
        technologies: ['React', 'Vite', 'Tailwind CSS', 'Python', 'TensorFlow'],
        highlights: [
            'Disease classification from a leaf photo',
            'Grad-CAM to show what the model looked at',
            'Detection history organised by crop',
            'Crop statistics and weather in one dashboard',
        ],
        note: 'In progress. Live predictions, Grad-CAM, the FastAPI backend and MySQL storage are listed as upcoming work in the repository README.',
        status: 'in-progress',
        tone: 'leaf',
        preview: {
            mockup: 'cropcare',
            caption: 'Illustration of the planned screens, not a screenshot.',
        },
        problem: {
            who: 'Farmers, especially those without easy access to an expert.',
            summary:
                'Crop diseases can significantly reduce productivity and quality, and catching them early is what makes prevention possible.',
            points: [
                'Identifying a disease often depends on manual observation.',
                'Expert consultation is not always easily accessible to farmers.',
            ],
            why: 'The earlier a disease is identified, the earlier a farmer can take preventive measures to protect the crop.',
        },
        solution: {
            summary:
                'CropCare-AI lets a farmer upload a leaf image and receive an AI-based disease prediction with a confidence score, then keeps every detection in a centralised dashboard.',
            points: [
                'Upload a leaf photo from a simple, responsive web interface.',
                'A TensorFlow image classifier predicts the disease.',
                'Grad-CAM is designed to highlight the image regions that influenced the prediction.',
                'Past detections, crop statistics and weather information live in the same dashboard.',
            ],
        },
        features: [
            { title: 'Landing, login and signup', text: 'An introduction to the application with login and signup interfaces.' },
            { title: 'Dashboard', text: 'Crop scanning statistics, recent detections and a crop health overview.' },
            { title: 'AI disease detection', text: 'Upload a crop leaf image and receive a disease classification with a confidence score.' },
            { title: 'Grad-CAM visualisation', text: 'Highlights the image regions that influenced the model’s prediction. Real Grad-CAM output is still on the roadmap.' },
            { title: 'Detection history', text: 'Previous detection records, organised by crop.' },
            { title: 'Crop statistics', text: 'Crop-related statistics and insights.' },
            { title: 'Weather information', text: 'Weather-related information for farming activities.' },
            { title: 'Profile and settings', text: 'Personal and farm information, plus application preferences and detection settings.' },
        ],
        flow: {
            title: 'From a leaf photo to a record',
            intro: 'The intended workflow. Dashed steps are planned and not yet connected.',
            steps: [
                { label: 'Upload', text: 'The farmer signs in, opens the dashboard and uploads a photo of a crop leaf.' },
                { label: 'Backend API', text: 'A Python FastAPI backend receives the image and handles authentication.', planned: true },
                { label: 'Preprocess', text: 'The image is loaded and resized for the model. The training script uses 224 × 224 images.' },
                { label: 'Classify', text: 'A trained TensorFlow CNN classifies the disease. The training script uses a MobileNetV2 base.' },
                { label: 'Explain', text: 'Grad-CAM highlights the regions that influenced the prediction, shown with the confidence score.', planned: true },
                { label: 'Store', text: 'The detection record is saved to MySQL so it appears in the farmer’s history.', planned: true },
            ],
        },
        stack: [
            { group: 'Frontend', items: ['React', 'Vite', 'Tailwind CSS', 'Lucide React', 'JavaScript'] },
            { group: 'Backend', items: [{ name: 'Python', planned: true }, { name: 'FastAPI', planned: true }] },
            { group: 'Database', items: [{ name: 'MySQL', planned: true }] },
            { group: 'Machine learning / image processing', items: ['TensorFlow / Keras', 'CNN (MobileNetV2 base)', 'NumPy', 'Pillow', { name: 'Grad-CAM', planned: true }] },
        ],
        githubUrl: 'https://github.com/IshwariUgale-hub/CropCare-AI',
    },
];
