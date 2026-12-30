import { createFormaUI } from './ui.js';
import { initInteractions } from './interactions.js';

document.addEventListener('DOMContentLoaded', () => {
  const ui = createFormaUI();
  ui.init();
  initInteractions(ui);
});
