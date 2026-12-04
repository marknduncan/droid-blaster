#!/usr/bin/env python3
"""Generate looping chiptune beds for each campaign sector."""

from __future__ import annotations

import math
import struct
import subprocess
import tempfile
import wave
from pathlib import Path

RATE = 44100
MASTER = 0.22


def midi(n: float) -> float:
    return 440.0 * (2.0 ** ((n - 69.0) / 12.0))


def square(t: float, freq: float, duty: float = 0.5) -> float:
    if freq <= 0:
        return 0.0
    phase = (t * freq) % 1.0
    return 1.0 if phase < duty else -1.0


def triangle(t: float, freq: float) -> float:
    if freq <= 0:
        return 0.0
    phase = (t * freq) % 1.0
    return 4.0 * abs(phase - 0.5) - 1.0


def noise(t: float) -> float:
    x = math.sin(t * 43758.5453) * 12345.6789
    return (x - math.floor(x)) * 2.0 - 1.0


def env(pos: float, length: float, attack: float = 0.01, release: float = 0.04) -> float:
    if length <= 0:
        return 0.0
    if pos < 0 or pos > length:
        return 0.0
    a = min(1.0, pos / attack) if attack else 1.0
    r = min(1.0, (length - pos) / release) if release else 1.0
    return max(0.0, min(a, r))


def render(seconds: float, voices: list[tuple[float, float, str, float, float]]) -> list[float]:
    """voices: (start, dur, kind, freq, gain) kind in square/tri/hat."""
    n = int(round(seconds * RATE))
    samples = [0.0] * n
    for start, dur, kind, freq, gain in voices:
        begin = int(start * RATE)
        length = max(1, int(dur * RATE))
        for i in range(length):
            index = begin + i
            if index >= n:
                break
            t = index / RATE
            local = i / RATE
            amp = env(local, dur) * gain
            if kind == "hat":
                wave_v = noise(t * 80.0) * (1.0 - local / dur)
            elif kind == "tri":
                wave_v = triangle(t, freq)
            else:
                duty = 0.28 if kind == "pulse" else 0.5
                wave_v = square(t, freq, duty)
            samples[index] += wave_v * amp
    peak = max(1e-6, max(abs(s) for s in samples))
    scale = MASTER / peak
    return [s * scale for s in samples]


def pattern(bpm: float, bars: int, steps_per_bar: int = 16) -> tuple[float, float, int]:
    beat = 60.0 / bpm
    step = beat * 4.0 / steps_per_bar
    total = bars * 4.0 * beat
    return total, step, bars * steps_per_bar


def title() -> list[float]:
    """Splash menu bed. Brighter and slower than the stage loops."""
    total, step, count = pattern(88, 4)
    bass = [36, 36, 41, 43, 36, 38, 41, 43]
    lead = [60, 64, 67, 72, 71, 67, 64, 62, 60, 64, 67, 69, 67, 64, 62, 60]
    pad = [48, 52, 55, 52]
    voices: list[tuple[float, float, str, float, float]] = []
    for i in range(count):
        t = i * step
        b = bass[(i // 4) % len(bass)]
        voices.append((t, step * 3.8, "tri", midi(b), 0.85))
        n = lead[i % len(lead)]
        voices.append((t, step * 2.2, "pulse", midi(n), 0.5))
        p = pad[(i // 8) % len(pad)]
        voices.append((t, step * 4.0, "tri", midi(p), 0.22))
        if i % 16 == 0:
            voices.append((t, 0.05, "hat", 0, 0.18))
    return render(total, voices)


def keel() -> list[float]:
    total, step, count = pattern(96, 4)
    bass = [45, 45, 48, 45, 41, 41, 43, 45]
    lead = [72, 0, 76, 79, 76, 0, 72, 69, 72, 76, 0, 79, 81, 79, 76, 72]
    voices: list[tuple[float, float, str, float, float]] = []
    for i in range(count):
        t = i * step
        b = bass[(i // 4) % len(bass)]
        voices.append((t, step * 3.6, "tri", midi(b), 0.9))
        n = lead[i % len(lead)]
        if n:
            voices.append((t, step * 1.6, "pulse", midi(n), 0.45))
        if i % 8 == 0:
            voices.append((t, 0.05, "hat", 0, 0.2))
    return render(total, voices)


def foundry() -> list[float]:
    total, step, count = pattern(128, 4)
    bass = [38, 38, 38, 41, 38, 38, 36, 38]
    ost = [50, 53, 50, 55, 50, 53, 48, 50]
    voices: list[tuple[float, float, str, float, float]] = []
    for i in range(count):
        t = i * step
        b = bass[(i // 2) % len(bass)]
        voices.append((t, step * 1.8, "square", midi(b), 1.0))
        o = ost[i % len(ost)]
        voices.append((t, step * 0.7, "pulse", midi(o), 0.35))
        if i % 4 == 0:
            voices.append((t, 0.06, "hat", 0, 0.55))
        if i % 4 == 2:
            voices.append((t, 0.04, "hat", 0, 0.28))
    return render(total, voices)


def glass() -> list[float]:
    total, step, count = pattern(108, 4)
    arp = [64, 71, 76, 83, 76, 71, 64, 59]
    pad = [52, 54, 56, 54]
    voices: list[tuple[float, float, str, float, float]] = []
    for i in range(count):
        t = i * step
        a = arp[i % len(arp)]
        voices.append((t, step * 0.95, "tri", midi(a), 0.55))
        voices.append((t, step * 0.95, "pulse", midi(a + 12), 0.18))
        p = pad[(i // 8) % len(pad)]
        voices.append((t, step * 3.2, "tri", midi(p), 0.28))
        if i % 16 == 8:
            voices.append((t, 0.04, "hat", 0, 0.15))
    return render(total, voices)


def core() -> list[float]:
    total, step, count = pattern(144, 4)
    bass = [28, 28, 31, 28, 27, 28, 31, 34]
    stab = [55, 0, 56, 0, 55, 58, 0, 51]
    voices: list[tuple[float, float, str, float, float]] = []
    for i in range(count):
        t = i * step
        b = bass[(i // 2) % len(bass)]
        voices.append((t, step * 1.9, "square", midi(b), 1.05))
        s = stab[i % len(stab)]
        if s:
            voices.append((t, step * 0.55, "pulse", midi(s), 0.5))
        if i % 2 == 0:
            voices.append((t, 0.035, "hat", 0, 0.42))
        if i % 8 == 4:
            voices.append((t, 0.08, "hat", 0, 0.7))
    return render(total, voices)


def write_wav(path: Path, samples: list[float]) -> None:
    with wave.open(str(path), "w") as out:
        out.setnchannels(1)
        out.setsampwidth(2)
        out.setframerate(RATE)
        frames = b"".join(struct.pack("<h", max(-32767, min(32767, int(s * 32767)))) for s in samples)
        out.writeframes(frames)


def encode(wav: Path, dest: Path) -> None:
    if dest.suffix == ".ogg":
        cmd = ["ffmpeg", "-y", "-i", str(wav), "-c:a", "libvorbis", "-q:a", "4", str(dest)]
    else:
        cmd = ["ffmpeg", "-y", "-i", str(wav), "-c:a", "aac", "-b:a", "128k", str(dest)]
    subprocess.run(cmd, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)


def main() -> None:
    root = Path(__file__).resolve().parents[1] / "public" / "assets"
    tracks = {
        "music-title": title,
        "music-keel": keel,
        "music-foundry": foundry,
        "music-glass": glass,
        "music-core": core,
    }
    with tempfile.TemporaryDirectory() as tmp:
        tmp_path = Path(tmp)
        for name, builder in tracks.items():
            wav = tmp_path / f"{name}.wav"
            write_wav(wav, builder())
            encode(wav, root / f"{name}.ogg")
            encode(wav, root / f"{name}.m4a")
            print(name)


if __name__ == "__main__":
    main()
