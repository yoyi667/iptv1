/** Micro partagé (prises de voix et tag) : ouverture, niveau, retour casque, enregistrement. */
import * as Tone from 'tone';
import { outputFor } from '../audio/output.js';

let mic = null;
let meter = null;
let monitor = null;

export const MIC_ERRORS = {
  NotAllowedError: 'Accès au micro refusé. Autorise-le dans la barre d’adresse (icône cadenas), puis réessaie.',
  NotFoundError: 'Aucun micro trouvé. Branche un micro ou un casque-micro, puis réessaie.',
  NotReadableError: 'Le micro est déjà utilisé par une autre application. Ferme-la, puis réessaie.',
};
export const micErrorText = (e) => MIC_ERRORS[e?.name] ?? 'Le micro ne répond pas. Vérifie qu’il est branché, puis réessaie.';

export const isMicOpen = () => mic?.state === 'started';

/** Ouvre le micro (demande l'autorisation au premier appel). */
export async function openMic() {
  await Tone.start();
  if (isMicOpen()) return mic;
  mic ??= new Tone.UserMedia();
  meter ??= new Tone.Meter({ normalRange: true, smoothing: 0.8 });
  monitor ??= new Tone.Gain(0).connect(outputFor().input);
  await mic.open();
  mic.connect(meter);
  mic.connect(monitor);
  return mic;
}

export function closeMic() {
  if (mic?.state === 'started') mic.close();
  if (monitor) monitor.gain.value = 0;
}

export const micLevel = () => (meter ? Math.min(1, Number(meter.getValue()) * 1.6) : 0);
/** Retour casque : on s'entend chanter. Désactivé par défaut (larsen sans casque). */
export function setMonitor(on) { if (monitor) monitor.gain.rampTo(on ? 1 : 0, 0.05); }

/** Latence estimée entre ce qu'on entend et ce que le micro capte (s). */
export function roundTripLatency() {
  const ctx = Tone.getContext().rawContext;
  const input = mic?.mediaStream?.getAudioTracks?.()[0]?.getSettings?.().latency ?? 0.01;
  return (ctx.outputLatency || 0) + (ctx.baseLatency || 0) + input;
}

/** Démarre un enregistrement du micro. Renvoie `{ startedAt, stop() → Blob }`. */
export async function recordMic() {
  const rec = new Tone.Recorder();
  mic.connect(rec);
  await rec.start();
  const startedAt = Tone.immediate();
  return {
    startedAt,
    async stop() {
      const blob = await rec.stop();
      mic?.disconnect(rec);
      rec.dispose();
      return blob;
    },
  };
}
