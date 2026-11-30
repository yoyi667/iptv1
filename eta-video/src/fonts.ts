import '@fontsource/inter/500.css';
import '@fontsource/inter/600.css';
import '@fontsource/inter/700.css';
import '@fontsource/inter/800.css';
import {continueRender, delayRender} from 'remotion';

// Attend que Inter soit réellement chargée avant de rendre la première frame
const handle = delayRender('Chargement de la police Inter');
Promise.all(
  ['500', '600', '700', '800'].map((w) => document.fonts.load(`${w} 64px Inter`)),
)
  .then(() => continueRender(handle))
  .catch(() => continueRender(handle));
