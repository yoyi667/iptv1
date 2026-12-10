// Génère les icônes de l'appli installée à partir du logo : npx pwa-assets-generator
import { defineConfig, minimal2023Preset as preset } from '@vite-pwa/assets-generator/config';

const background = '#0d0820';
export default defineConfig({
  headLinkOptions: { preset: '2023' },
  preset: { ...preset, maskable: { ...preset.maskable, resizeOptions: { background } }, apple: { ...preset.apple, resizeOptions: { background } } },
  images: ['public/favicon.svg'],
});
