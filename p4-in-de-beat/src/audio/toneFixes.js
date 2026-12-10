import * as Tone from 'tone';

/* Fuite de Tone.js 15 : à chaque note, un oscillateur neuf est branché sur les signaux
   « fréquence » et « désaccord » de l'instrument, mais n'en est jamais débranché.
   Les oscillateurs usés restaient donc en mémoire (≈ 65 par seconde dans le studio).
   Ici, on débranche l'oscillateur quand il a fini de sonner. */
const proto = Tone.Oscillator.prototype;
if (!proto.__p4Released) {
  const start = proto._start;
  proto._start = function (time) {
    start.call(this, time);
    const osc = this._oscillator;
    const { frequency, detune } = this;
    const ended = osc.onended;
    osc.onended = (node) => {
      try { frequency.disconnect(osc.frequency); detune.disconnect(osc.detune); } catch { /* instrument déjà fermé */ }
      ended(node);
    };
  };
  proto.__p4Released = true;
}
