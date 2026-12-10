import { useEffect } from 'react';
import { WifiOff, RefreshCw } from 'lucide-react';
import { usePwa } from './pwa.js';
import './pwa.css';

/** Messages de l'appli hors ligne : « prête sans internet » et « nouvelle version ». */
export default function PwaStatus() {
  const { offlineReady, needRefresh, update } = usePwa();
  useEffect(() => {
    if (!offlineReady) return undefined;
    const t = setTimeout(() => usePwa.setState({ offlineReady: false }), 6000);
    return () => clearTimeout(t);
  }, [offlineReady]);

  if (needRefresh) {
    return (
      <div className="pwa-toast" role="status">
        <RefreshCw size={16} aria-hidden="true" />
        <p>Une nouvelle version de P4 est prête. Ton projet est enregistré.</p>
        <button type="button" className="btn btn--sm btn--primary" onClick={() => update?.(true)}>Mettre à jour</button>
        <button type="button" className="btn btn--sm btn--ghost" onClick={() => usePwa.setState({ needRefresh: false })}>Plus tard</button>
      </div>
    );
  }
  if (!offlineReady) return null;
  return (
    <div className="pwa-toast" role="status">
      <WifiOff size={16} aria-hidden="true" />
      <p>P4 marche maintenant sans internet.</p>
    </div>
  );
}
