/** Vocoder (Tone) : 12 bandes. La voix passe dans des filtres ; leur niveau ouvre les mêmes bandes d'un synthé en dents de scie. */
import * as Tone from 'tone';
import { vocoderBands } from './vocoderMath.js';

export function createVocoder() {
  const input = new Tone.Gain();
  const output = new Tone.Gain();
  const mix = new Tone.CrossFade(1); // a = voix seule, b = voix vocodée
  const carrier = new Tone.PolySynth(Tone.Synth, { maxPolyphony: 8, oscillator: { type: 'sawtooth' }, envelope: { attack: 0.02, decay: 0, sustain: 1, release: 0.15 } });
  const wet = new Tone.Gain(3.5); // les suiveurs donnent un niveau faible : on remonte
  const nodes = [input, output, mix, carrier, wet];
  vocoderBands().forEach((f) => {
    const mod = new Tone.Filter({ type: 'bandpass', frequency: f, Q: 5 });
    const follow = new Tone.Follower(0.04);
    const car = new Tone.Filter({ type: 'bandpass', frequency: f, Q: 5 });
    const vca = new Tone.Gain(0);
    input.connect(mod); mod.connect(follow); follow.connect(vca.gain);
    carrier.connect(car); car.connect(vca); vca.connect(wet);
    nodes.push(mod, follow, car, vca);
  });
  input.connect(mix.a); wet.connect(mix.b); mix.connect(output);
  return {
    isVocoder: true, input, output, nodes,
    disconnect: () => output.disconnect(),
    dispose: () => nodes.forEach((n) => n.dispose()),
    set wet(v) { mix.fade.value = v; },
    /** La porteuse joue une note de la piste choisie. */
    play(pitch, dur, time) { carrier.triggerAttackRelease(Tone.Frequency(pitch, 'midi').toFrequency(), Math.max(0.05, dur), time, 0.6); },
  };
}
