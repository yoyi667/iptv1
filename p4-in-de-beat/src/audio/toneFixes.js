/* Fuite de Tone.js 15 : à chaque note, un oscillateur neuf est branché sur les signaux
   « fréquence » et « désaccord » de l'instrument, mais n'en est jamais débranché.
   Les oscillateurs usés restaient donc en mémoire (≈ 65 par seconde dans le studio).
   Ici, on le débranche quand il a fini de sonner (bug d'origine : la version précédente
   débranchait tout le signal, y compris la note suivante). Testé par e2e/tone-fixes.mjs
   et par l'export « pistes séparées » de e2e/smoke.mjs. */
export function releaseUsedOscillators(Oscillator) {
  const proto = Oscillator.prototype;
  if (proto.__p4Released) return;
  const start = proto._start;
  proto._start = function (time) {
    start.call(this, time);
    // Export (rendu hors-ligne) : Tone simule l'horloge avant de calculer le son, la fin
    // de note arriverait trop tôt. Et ce rendu est jeté après usage : rien à libérer.
    if (this.context.isOffline) return;
    const osc = this._oscillator;
    const { frequency, detune } = this;
    const ended = osc.onended;
    osc.onended = (node) => {
      // .input = le vrai paramètre audio : sans ça, Tone débranche le signal en entier.
      try { frequency.disconnect(osc.frequency.input); detune.disconnect(osc.detune.input); } catch { /* instrument déjà fermé */ }
      ended(node);
    };
  };
  proto.__p4Released = true;
}
