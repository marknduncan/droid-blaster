#!/usr/bin/env python3
"""Generate short chiptune pickup blips as WAV."""

from __future__ import annotations

import math
import struct
import wave
from pathlib import Path

RATE = 44100
MASTER = 0.42


def midi(n: float) -> float:
    return 440.0 * (2.0 ** ((n - 69.0) / 12.0))


def square(t: float, freq: float, duty: float = 0.5) -> float:
    if freq <= 0:
        return 0.0
    phase = (t * freq) % 1.0
    return 1.0 if phase < duty else -1.0


def env(pos: float, length: float, attack: float = 0.004, release: float = 0.04) -> float:
    if length <= 0 or pos < 0 or pos > length:
        return 0.0
    a = min(1.0, pos / attack) if attack else 1.0
    r = min(1.0, (length - pos) / release) if release else 1.0
    return max(0.0, min(a, r))


def render(seconds: float, notes: list[tuple[float, float, float, float]]) -> list[float]:
    """notes: (start, dur, midi, gain)."""
    n = int(round(seconds * RATE))
    samples = [0.0] * n
    for start, dur, pitch, gain in notes:
        begin = int(start * RATE)
        length = max(1, int(dur * RATE))
        freq = midi(pitch)
        for i in range(length):
            index = begin + i
            if index >= n:
                break
            t = index / RATE
            local = i / RATE
            samples[index] += square(t, freq, 0.32) * env(local, dur) * gain
    peak = max(1e-6, max(abs(s) for s in samples))
    scale = MASTER / peak
    return [s * scale for s in samples]


def gold() -> list[float]:
    return render(0.22, [(0.0, 0.09, 76, 0.9), (0.07, 0.14, 83, 1.0)])


def power() -> list[float]:
    return render(0.32, [(0.0, 0.08, 64, 0.7), (0.07, 0.09, 68, 0.8), (0.14, 0.16, 76, 1.0)])


def cube() -> list[float]:
    return render(
        0.4,
        [(0.0, 0.1, 67, 0.7), (0.08, 0.1, 71, 0.8), (0.16, 0.1, 74, 0.9), (0.24, 0.16, 79, 1.0)],
    )


def write_wav(path: Path, samples: list[float]) -> None:
    with wave.open(str(path), "w") as out:
        out.setnchannels(1)
        out.setsampwidth(2)
        out.setframerate(RATE)
        frames = b"".join(struct.pack("<h", max(-32767, min(32767, int(s * 32767)))) for s in samples)
        out.writeframes(frames)


def main() -> None:
    root = Path(__file__).resolve().parents[1] / "public" / "assets"
    for name, builder in (("pickup-gold", gold), ("pickup-power", power), ("pickup-cube", cube)):
        write_wav(root / f"{name}.wav", builder())
        print(name)


if __name__ == "__main__":
    main()
