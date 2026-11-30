"""Compose et synthétise la musique de fond -> public/musique.mp3

Ambiance « premium & calme » : nappes douces, arpège en écho, basse ronde,
pulsation légère qui s'installe après l'accroche, montée avant l'appel à l'action
et accord final tenu. 96 BPM, 30 s, en ré majeur.

Relancer :  python3 scripts/make-music.py   (nécessite ffmpeg pour l'export mp3)
"""
import os
import subprocess
import wave

import numpy as np

SR = 44100
BPM = 96
BEAT = 60 / BPM
BAR = 4 * BEAT
DUR = 30.0
N = int(SR * DUR)
ROOT = os.path.join(os.path.dirname(__file__), "..")
rng = np.random.default_rng(3)


def hz(midi):
    return 440.0 * 2 ** ((midi - 69) / 12)


# Accords (notes MIDI) : D maj9 – B m7 – G maj7 – A sus/6, 2 mesures chacun
CHORDS = [
    [50, 57, 61, 64, 66],  # Dmaj9  (D A C# E F#)
    [47, 54, 57, 62, 66],  # Bm7    (B F# A D F#)
    [43, 50, 54, 59, 62],  # Gmaj7  (G D F# B D)
    [45, 52, 57, 62, 64],  # Asus   (A E A D E)
]
BASS = [38, 35, 31, 33]


def chord_at(bar):
    return (bar // 2) % len(CHORDS)


def adsr(n, a, r):
    e = np.ones(n)
    na, nr = int(a * SR), int(r * SR)
    e[:na] = np.linspace(0, 1, na)
    e[-nr:] *= np.linspace(1, 0, nr)
    return e


def pad(freq, dur):
    t = np.arange(int(dur * SR)) / SR
    s = np.zeros_like(t)
    for det in (-0.12, 0.0, 0.11):  # léger désaccord -> effet chorus
        f = freq * 2 ** (det / 12)
        s += np.sin(2 * np.pi * f * t) + 0.35 * np.sin(2 * np.pi * 2 * f * t + 0.3) + 0.12 * np.sin(2 * np.pi * 3 * f * t)
    s *= 1 + 0.15 * np.sin(2 * np.pi * 0.25 * t)  # respiration lente
    return s * adsr(len(t), 1.2, 1.4)


def pluck(freq, dur=1.2):
    t = np.arange(int(dur * SR)) / SR
    s = np.sin(2 * np.pi * freq * t) + 0.5 * np.sin(2 * np.pi * 2 * freq * t) * np.exp(-t * 6) + 0.2 * np.sin(2 * np.pi * 3 * freq * t) * np.exp(-t * 10)
    return s * np.exp(-t * 3.2) * np.clip(t / 0.004, 0, 1)


def kick():
    t = np.arange(int(0.35 * SR)) / SR
    f = 45 + 70 * np.exp(-t * 30)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 9)


def shaker():
    t = np.arange(int(0.08 * SR)) / SR
    n = rng.standard_normal(len(t))
    n = np.diff(n, prepend=0)  # passe-haut grossier
    return n * np.exp(-t * 60)


def add(buf, sig, at, gain=1.0):
    i = int(at * SR)
    if i >= len(buf):
        return
    j = min(len(buf), i + len(sig))
    buf[i:j] += sig[: j - i] * gain


def reverb(x, seconds=2.8, mix=0.35):
    ir_t = np.arange(int(seconds * SR)) / SR
    ir = rng.standard_normal(len(ir_t)) * np.exp(-ir_t * 2.6)
    ir[0] = 0
    n = len(x) + len(ir)
    size = 1 << (n - 1).bit_length()
    wet = np.fft.irfft(np.fft.rfft(x, size) * np.fft.rfft(ir, size), size)[: len(x)]
    wet /= np.max(np.abs(wet)) + 1e-9
    return x * (1 - mix) + wet * mix * np.max(np.abs(x))


pads = np.zeros(N)
plucks = np.zeros(N)
bass = np.zeros(N)
drums = np.zeros(N)

n_bars = int(np.ceil(DUR / BAR))
ARP = [0, 2, 3, 4, 3, 2, 1, 2]  # indices dans l'accord, en croches

for bar in range(n_bars):
    t0 = bar * BAR
    c = chord_at(bar)
    last = t0 + 2 * BAR >= DUR - 0.01
    if bar % 2 == 0:
        length = DUR - t0 if last else 2 * BAR + 0.6
        for note in CHORDS[c]:
            add(pads, pad(hz(note), length), t0, 0.12 if note >= 50 else 0.07)
        add(bass, pad(hz(BASS[c]), min(length, 2 * BAR)) * 0.9, t0, 0.18)
    # arpège à partir de la 2e mesure, une octave au-dessus
    if bar >= 1 and t0 < DUR - BAR:
        for k, idx in enumerate(ARP):
            note = CHORDS[c][idx] + 12
            vel = 0.5 + 0.2 * (k % 2 == 0)
            add(plucks, pluck(hz(note)), t0 + k * BEAT / 2, 0.34 * vel)
    # pulsation légère après l'accroche (≈ 5 s), arrêtée avant l'accord final
    if 2 <= bar < n_bars - 1:
        for b in (0, 2):
            add(drums, kick(), t0 + b * BEAT, 0.28)
        for b in range(4):
            add(drums, shaker(), t0 + (b + 0.5) * BEAT, 0.05)

# Écho rythmique sur l'arpège (croche pointée)
d = int(0.75 * BEAT * SR)
echo = plucks.copy()
for k in range(1, 4):
    echo[d * k:] += plucks[: N - d * k] * (0.45 ** k)
plucks = echo

# Montée (souffle filtré) avant l'appel à l'action, ~22 s -> 23 s
riser_len = 2.0
t = np.arange(int(riser_len * SR)) / SR
noise = rng.standard_normal(len(t))
acc, y = 0.0, np.zeros_like(noise)
for i, v in enumerate(noise):
    alpha = 1 - np.exp(-2 * np.pi * (200 + 4000 * (t[i] / riser_len) ** 2) / SR)
    acc += alpha * (v - acc)
    y[i] = acc
add(drums, y * (t / riser_len) ** 2 * 0.25, 21.0)

mix = reverb(pads + plucks, 3.2, 0.4) + bass + drums * 0.8
# Fondus d'entrée/sortie
fade_in = np.clip(np.arange(N) / (1.5 * SR), 0, 1)
fade_out = np.clip((N - np.arange(N)) / (3.0 * SR), 0, 1)
mix *= fade_in * fade_out
# Compression douce + normalisation à -1 dBFS
mix = np.tanh(mix / (np.max(np.abs(mix)) + 1e-9) * 1.4)
mix = mix / np.max(np.abs(mix)) * 0.89

# Légère stéréo : retard de quelques ms sur un canal
delay = int(0.012 * SR)
right = np.concatenate([np.zeros(delay), mix[:-delay]])
stereo = np.stack([mix, right * 0.97 + mix * 0.03], axis=1)

wav_path = os.path.join(ROOT, ".music-tmp.wav")
with wave.open(wav_path, "wb") as w:
    w.setnchannels(2)
    w.setsampwidth(2)
    w.setframerate(SR)
    w.writeframes((stereo * 32767).astype(np.int16).tobytes())
out = os.path.join(ROOT, "public", "musique.mp3")
subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", wav_path, "-b:a", "192k", out], check=True)
os.remove(wav_path)
print("ok ->", os.path.abspath(out))
