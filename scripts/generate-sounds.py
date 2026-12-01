#!/usr/bin/env python3
"""Génère les petits sons du compagnon par synthèse (aucun fichier sous licence).

Usage : python3 scripts/generate-sounds.py   → écrit assets/sounds/*.wav
Mono, 22 050 Hz, 16 bits. Bibliothèque standard uniquement.
"""
import math
import os
import random
import struct
import wave

RATE = 22050
OUT = os.path.join(os.path.dirname(__file__), '..', 'assets', 'sounds')
random.seed(42)  # sons identiques à chaque génération


def write(name, samples, volume=0.8):
    peak = max(1e-9, max(abs(s) for s in samples))
    data = b''.join(struct.pack('<h', int(max(-1, min(1, s / peak * volume)) * 32767)) for s in samples)
    with wave.open(os.path.join(OUT, f'{name}.wav'), 'wb') as f:
        f.setnchannels(1)
        f.setsampwidth(2)
        f.setframerate(RATE)
        f.writeframes(data)


def env(i, n, attack=0.02, release=0.08):
    """Enveloppe douce (montée / descente en secondes)."""
    a, r = int(attack * RATE), int(release * RATE)
    if i < a:
        return i / max(1, a)
    if i > n - r:
        return max(0.0, (n - i) / max(1, r))
    return 1.0


def tone(freq_fn, duration, harmonics=(1.0, 0.3, 0.1), attack=0.01, release=0.06, vibrato=0.0):
    n = int(duration * RATE)
    out, phase = [], 0.0
    for i in range(n):
        t = i / RATE
        f = freq_fn(t / duration) * (1 + vibrato * math.sin(2 * math.pi * 7 * t))
        phase += 2 * math.pi * f / RATE
        s = sum(a * math.sin(phase * (k + 1)) for k, a in enumerate(harmonics))
        out.append(s * env(i, n, attack, release))
    return out


def silence(duration):
    return [0.0] * int(duration * RATE)


def noise(duration, smooth=0.0):
    """Bruit (smooth proche de 1 = plus sourd)."""
    out, last = [], 0.0
    for _ in range(int(duration * RATE)):
        last = last * smooth + random.uniform(-1, 1) * (1 - smooth)
        out.append(last)
    return out


def purr():
    # Ronron en boucle : bruit sourd pulsé à 24 Hz, souffle inspiration/expiration.
    duration = 1.6
    base = noise(duration, smooth=0.93)
    out = []
    for i, s in enumerate(base):
        t = i / RATE
        pulse = 0.55 + 0.45 * math.sin(2 * math.pi * 24 * t)
        breath = 0.6 + 0.4 * math.sin(2 * math.pi * t / duration - math.pi / 2) ** 2
        out.append(s * pulse * breath)
    write('purr', out, volume=0.55)


def chirp(name, base, up=1.35):
    # « Voix » mignonne : deux petites notes qui montent, avec vibrato.
    a = tone(lambda p: base * (1 + 0.25 * p), 0.12, vibrato=0.02)
    b = tone(lambda p: base * up * (1 + 0.15 * math.sin(math.pi * p)), 0.16, vibrato=0.03)
    write(name, a + silence(0.03) + b, volume=0.6)


def blub():
    # Axolotl : bulles qui remontent.
    bubble = lambda: tone(lambda p: 250 + 900 * p**2, 0.07, harmonics=(1.0,), release=0.03)
    write('voice-axolotl', bubble() + silence(0.05) + bubble() + silence(0.04) + bubble(), volume=0.6)


def grunt(name, base, length=0.28, wobble=0.0):
    # Voix grave (ours, tigre, cochon…) : une note qui descend, riche en harmoniques.
    g = tone(lambda p: base * (1.15 - 0.3 * p) * (1 + wobble * math.sin(2 * math.pi * 30 * p)), length,
             harmonics=(1.0, 0.6, 0.4, 0.25, 0.15), attack=0.02, release=0.1)
    write(name, g, volume=0.65)


def bleat(name, base):
    # Bêlement : note tremblée (vibrato fort) en deux temps.
    a = tone(lambda p: base, 0.14, harmonics=(1.0, 0.5, 0.3), vibrato=0.06)
    b = tone(lambda p: base * (1.05 - 0.1 * p), 0.3, harmonics=(1.0, 0.5, 0.3), vibrato=0.08)
    write(name, a + silence(0.02) + b, volume=0.6)


def crunch():
    out = []
    for k in range(3):
        burst = noise(0.06, smooth=0.3)
        out += [s * math.exp(-i / (0.012 * RATE)) for i, s in enumerate(burst)] + silence(0.12)
    write('crunch', out, volume=0.7)


def nope():
    # « mm-mm » : deux notes graves qui descendent.
    a = tone(lambda p: 330, 0.16, harmonics=(1.0, 0.5, 0.2), attack=0.02)
    b = tone(lambda p: 260 - 30 * p, 0.2, harmonics=(1.0, 0.5, 0.2), attack=0.02)
    write('nope', a + silence(0.06) + b, volume=0.5)


def pop():
    write('pop', tone(lambda p: 500 + 1200 * p, 0.05, harmonics=(1.0,), attack=0.002, release=0.03), volume=0.35)


def whoosh():
    base = noise(0.55, smooth=0.6)
    n = len(base)
    write('whoosh', [s * math.sin(math.pi * i / n) ** 2 for i, s in enumerate(base)], volume=0.45)


def plop():
    # Caca : petit « plop » grave qui descend.
    write('plop', tone(lambda p: 220 - 140 * p, 0.18, harmonics=(1.0, 0.4), attack=0.003, release=0.1), volume=0.7)


def swish():
    # Coup de balai : souffle bref.
    base = noise(0.35, smooth=0.75)
    n = len(base)
    write('swish', [s * math.sin(math.pi * i / n) ** 3 for i, s in enumerate(base)], volume=0.5)


def trash():
    # Poubelle : « clong » métallique qui s'éteint.
    n = int(0.5 * RATE)
    out = []
    for i in range(n):
        t = i / RATE
        s = math.sin(2 * math.pi * 640 * t) + 0.6 * math.sin(2 * math.pi * 1270 * t) + 0.3 * math.sin(2 * math.pi * 2110 * t)
        out.append(s * math.exp(-t * 9) * env(i, n, 0.002, 0.05))
    write('trash', out, volume=0.5)


def grr():
    # Grognement : bruit sourd modulé rapidement, qui monte puis retombe.
    base = noise(0.6, smooth=0.9)
    n = len(base)
    out = []
    for i, s in enumerate(base):
        t = i / RATE
        rumble = 0.5 + 0.5 * math.sin(2 * math.pi * 55 * t)
        out.append(s * rumble * math.sin(math.pi * i / n) ** 0.7)
    write('grr', out, volume=0.6)


def snore():
    # Petit ronflement : souffle sourd qui monte et redescend.
    base = noise(1.1, smooth=0.96)
    n = len(base)
    out = []
    for i, s in enumerate(base):
        t = i / RATE
        rumble = 0.6 + 0.4 * math.sin(2 * math.pi * 32 * t)
        out.append(s * rumble * math.sin(math.pi * i / n) ** 2)
    write('snore', out, volume=0.35)


if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    purr()
    chirp('voice-chat', 720)
    chirp('voice-renard', 900, up=1.5)
    chirp('voice-lapin', 1150, up=1.2)
    chirp('voice-panda_roux', 1000, up=1.4)
    chirp('voice-chien', 420, up=1.25)
    blub()
    crunch()
    nope()
    pop()
    whoosh()
    plop()
    swish()
    trash()
    grr()
    snore()
    # nouveaux animaux (après les autres : les sons déjà générés restent identiques)
    grunt('voice-panda', 300, wobble=0.04)
    grunt('voice-koala', 180, length=0.4, wobble=0.12)
    grunt('voice-ours', 150, length=0.45, wobble=0.06)
    chirp('voice-hamster', 1500, up=1.15)
    grunt('voice-cochon', 260, length=0.22, wobble=0.2)
    bleat('voice-mouton', 420)
    chirp('voice-herisson', 1300, up=1.1)
    grunt('voice-tigre', 170, length=0.5, wobble=0.1)
    chirp('voice-souris', 1900, up=1.25)
    grunt('voice-dino', 230, length=0.55, wobble=0.18)
    print('ok :', sorted(os.listdir(OUT)))
