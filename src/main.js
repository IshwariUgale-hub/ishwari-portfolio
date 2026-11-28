/* main.js — the entry point. Vite starts here. */

// 1) Styles. Order matters: later files can override earlier ones.
import './styles/reset.css';
import './styles/variables.css';
import './styles/global.css';
import './styles/layout.css';
import './styles/components.css';
import './styles/responsive.css';

// 2) Behaviour
import { initNavigation } from './js/navigation.js';
import { initProjects } from './js/projects.js';
import { initContact } from './js/contact.js';

initNavigation();
initProjects();
initContact();