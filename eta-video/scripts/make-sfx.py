"""Synthétise les bruitages de la vidéo dans public/sfx/ (WAV 48 kHz mono).

Sons doux, adaptés au ton premium et calme :
  pop1..pop3 : bulle ronde (chute de hauteur rapide), 3 hauteurs pour varier
  tick       : clic net et court (toggles, coches)
  tap        : appui sur le bouton (pop grave + clic)
  whoosh     : souffle filtré pour les transitions de scène
  shimmer    : petit scintillement pour les mots clés

Relancer :  python3 scripts/make-sfx.py
"""
import os
import wave

import numpy as np

SR = 48000
OUT = os.path.join(os.path.dirname(__file__), "..", "public", "sfx")
rng = np.random.default_rng(7)


def t(dur):
    return np.arange(int(SR * dur)) / SR


def env(x, attack, decay):
    a = np.clip(x / attack, 0, 1)
    return a * np.exp(-x / decay)


def sweep(f0, f1, dur, k=40.0):
    x = t(dur)
    f = f1 + (f0 - f1) * np.exp(-x * k)  # chute exponentielle de hauteur
    return x, np.sin(2 * np.pi * np.cumsum(f) / SR)


def pop(f0, f1, dur=0.16):
    x, s = sweep(f0, f1, dur, 38)
    s = s * env(x, 0.002, 0.035)
    s += 0.25 * np.sin(2 * np.pi * f1 * 2 * x) * env(x, 0.001, 0.015)  # harmonique
    return s


def tick():
    x = t(0.06)
    s = np.sin(2 * np.pi * 2400 * x) * env(x, 0.0005, 0.008)
    s += 0.4 * rng.standard_normal(len(x)) * env(x, 0.0003, 0.003)
    return s


def tap():
    a = pop(420, 160, 0.22) * 1.0
    b = np.zeros_like(a)
    b[: len(tick())] = tick() * 0.6
    return a + b


def lowpass(s, cutoff):
    # filtre passe-bas 1 pôle à fréquence de coupure variable (tableau)
    y = np.zeros_like(s)
    acc = 0.0
    for i, v in enumerate(s):
        alpha = 1 - np.exp(-2 * np.pi * cutoff[i] / SR)
        acc += alpha * (v - acc)
        y[i] = acc
    return y


def whoosh(dur=0.6):
    x = t(dur)
    n = rng.standard_normal(len(x))
    shape = np.sin(np.pi * np.clip(x / dur, 0, 1)) ** 2
    cutoff = 300 + 2500 * shape
    s = lowpass(n, cutoff) * shape
    return s


def shimmer():
    x = t(0.35)
    s = np.zeros_like(x)
    for f, d in [(1760, 0.0), (2637, 0.04), (3520, 0.08)]:
        xs = np.clip(x - d, 0, None)
        s += np.sin(2 * np.pi * f * xs) * env(xs, 0.003, 0.08) * (x >= d)
    return s


def save(name, s, peak):
    s = s / (np.max(np.abs(s)) + 1e-9) * peak
    fade = min(len(s), int(SR * 0.005))
    s[-fade:] *= np.linspace(1, 0, fade)
    data = (s * 32767).astype(np.int16)
    with wave.open(os.path.join(OUT, f"{name}.wav"), "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(data.tobytes())


os.makedirs(OUT, exist_ok=True)
save("pop1", pop(900, 380), 0.8)
save("pop2", pop(1100, 460), 0.8)
save("pop3", pop(760, 320), 0.8)
save("tick", tick(), 0.6)
save("tap", tap(), 0.85)
save("whoosh", whoosh(), 0.6)
save("shimmer", shimmer(), 0.5)
print("ok ->", os.path.abspath(OUT))
