/* main.js — the entry point. Vite starts here. */

// 1) Styles. Order matters: later files can override earlier ones.
import './styles/reset.css';
import './styles/variables.css';
import './styles/global.css';
import './styles/layout.css';
import './styles/components.css';
import './styles/tear.css';
import './styles/desk.css';
import './styles/journey.css';
import './styles/skills.css';
import './styles/work.css';
import './styles/mockups.css';
import './styles/case-study.css';
import './styles/contact.css';
import './styles/responsive.css';
import './styles/scrapbook.css';
import './styles/playful-details.css';
import './js/magic-atmosphere.js';
import './js/magic-atmosphere.js';


// 2) Behaviour
import { initCollage } from './js/collage.js';
import { initNavigation } from './js/navigation.js';
import { initProjects } from './js/projects.js';
import { initContact } from './js/contact.js';
import { initHero } from './js/hero.js';
import { initPortrait } from './js/portrait.js';
import { initAboutField } from './js/about-field.js';
import { initNameGradient } from './js/name-gradient.js';
import { initAnimations } from './js/animations.js';
import { initCursor } from './js/cursor.js';
import { initIntro } from './js/intro.js';
import { initDesk } from './js/desk.js';
import { initInkJourney } from './js/ink-journey.js';
import { initSkills } from './js/skills.js';
import { initWorkScene } from './js/work-scene.js';
import { initContactScene } from './js/contact-scene.js';
import { initProjectPages } from './js/project-pages.js';
import { initAmbientMusic } from './js/ambient-music.js';



initNavigation();
initProjects();
initContact();
initHero();
initPortrait();
initAboutField();
initNameGradient();
initAnimations();
initIntro();
initDesk();
initInkJourney();
initSkills();
initWorkScene();
initProjectPages();
initContactScene();
initCursor();
initCollage();
initAmbientMusic();