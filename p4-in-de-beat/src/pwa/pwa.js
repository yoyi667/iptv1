/** Appli installable et hors ligne : état d'installation et mises à jour (vite-plugin-pwa). */
import { create } from 'zustand';

const isIos = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const isStandalone = () => window.matchMedia?.('(display-mode: standalone)').matches || navigator.standalone === true;

export const usePwa = create(() => ({ prompt: null, installed: false, ios: false, offlineReady: false, needRefresh: false, update: null }));

/** À appeler une fois, au tout début : l'invitation à installer peut arriver avant l'affichage. */
export function startPwa() {
  if (import.meta.env.MODE === 'site') return; // version « site web » : ni installation ni hors ligne
  usePwa.setState({ installed: isStandalone(), ios: isIos() && !isStandalone() });
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); usePwa.setState({ prompt: e }); });
  window.addEventListener('appinstalled', () => usePwa.setState({ prompt: null, installed: true }));
  if (import.meta.env.PROD) {
    import('virtual:pwa-register').then(({ registerSW }) => {
      const update = registerSW({
        immediate: true,
        onOfflineReady: () => usePwa.setState({ offlineReady: true }),
        onNeedRefresh: () => usePwa.setState({ needRefresh: true }),
      });
      usePwa.setState({ update });
    });
  }
}

/** Android / ordinateur : ouvre la fenêtre d'installation du navigateur. */
export async function install() {
  const { prompt } = usePwa.getState();
  if (!prompt) return;
  prompt.prompt();
  await prompt.userChoice.catch(() => null);
  usePwa.setState({ prompt: null });
}
