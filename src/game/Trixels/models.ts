import { COLOR, ID } from './palette';
import { blit, fillRect, rasterize, TrixelSprite } from './rasterizer';
import { TrixelFacing } from './view';
import { TrixelVolume } from './volume';
import { mulberry32 } from './random';

const FIELD_WIDTH = 1600;
const FIELD_HEIGHT = 600;

export function buildShip(): TrixelVolume {
    const v = new TrixelVolume(20, 10, 6);
    v.fill(2, 3, 1, 14, 4, 4, ID.hull);
    v.fill(16, 4, 2, 3, 2, 2, ID.hull);
    v.fill(0, 3, 1, 3, 4, 4, ID.metal);
    v.fill(7, 7, 2, 6, 2, 2, ID.glass);
    return v;
}

export function buildThruster(frame: number): TrixelVolume {
    const v = new TrixelVolume(8, 4, 4);
    const length = [3, 5, 6, 4][frame] ?? 3;
    v.fill(6, 0, 0, 2, 4, 4, ID.metal);
    for (let step = 0; step < length; step++) {
        const color = step < 2 ? ID.cream : ID.gold;
        v.fill(5 - step, 1, 1, 1, 2, 2, color);
    }
    return v;
}

export function buildTurret(frame: number): TrixelVolume {
    const v = new TrixelVolume(12, 8, 6);
    v.fill(3, 1, 1, 6, 2, 4, ID.metal);
    v.fill(3, 3, 1, 6, 3, 4, ID.gold);
    v.fill(0, 4, 2, frame === 2 ? 4 : 3, 1, 2, ID.metal);
    v.fill(5, 6, 2, 2, 1, 2, frame === 1 ? ID.cream : ID.gold);
    return v;
}

export function buildScout(frame: number): TrixelVolume {
    const v = new TrixelVolume(10, 6, 4);
    v.fill(7, 1, 1, 3, 4, 2, ID.metal);
    v.fill(1, 1, 1, 6, 4, 2, ID.gold);
    v.fill(0, 2, 1, 2, 2, 2, ID.gold);
    if (frame === 1) {
        v.set(0, 2, 1, ID.cream);
        v.set(0, 3, 1, ID.cream);
    }
    return v;
}

export function buildRaider(frame: number): TrixelVolume {
    const v = new TrixelVolume(18, 8, 5);
    v.fill(14, 2, 1, 4, 4, 3, ID.metal);
    v.fill(2, 2, 1, 12, 4, 3, ID.gold);
    v.fill(0, 3, 2, 3, 2, 2, ID.gold);
    v.fill(6, 6, 2, 4, 1, 1, ID.cream);
    if (frame === 1) {
        v.fill(0, 3, 2, 2, 2, 2, ID.cream);
    }
    return v;
}

export function buildTank(frame: number): TrixelVolume {
    const v = new TrixelVolume(14, 11, 7);
    v.fill(3, 1, 1, 10, 8, 5, ID.metal);
    v.fill(4, 9, 2, 8, 2, 3, ID.gold);
    v.fill(0, 4, 2, frame === 1 ? 5 : 4, 3, 3, ID.gold);
    if (frame === 1) {
        v.fill(0, 5, 3, 2, 1, 1, ID.cream);
    }
    return v;
}

export function buildLaser(frame: number, enemy: boolean): TrixelVolume {
    const v = new TrixelVolume(10, 3, 3);
    const shell = enemy ? ID.gold : ID.glass;
    v.fill(1, 1, 1, 8, 1, 1, shell);
    if (frame % 2 === 0) {
        v.fill(enemy ? 1 : 6, 1, 1, 3, 1, 1, ID.cream);
    }
    return v;
}

export function buildExplosion(frame: number): TrixelVolume {
    const size = 12;
    const v = new TrixelVolume(size, size, 4);
    const rand = mulberry32(7);
    const radius = 0.6 + frame * 0.7;
    const color = frame < 3 ? ID.cream : frame < 6 ? ID.gold : ID.hull;
    for (let n = 0; n < 8; n++) {
        const angle = (n / 8) * Math.PI * 2 + rand() * 0.2;
        const x = clamp(Math.round(5.5 + Math.cos(angle) * radius), 0, size - 1);
        const y = clamp(Math.round(5.5 + Math.sin(angle) * radius), 0, size - 1);
        const z = clamp(Math.round(1.5 + (rand() - 0.5) * 2), 0, 3);
        v.set(x, y, z, color);
    }
    if (frame === 0) {
        v.fill(5, 5, 1, 2, 2, 2, ID.cream);
    }
    return v;
}

const HEART_ROWS = [0b01100110, 0b11111111, 0b11111111, 0b11111111, 0b01111110, 0b00111100, 0b00011000];

export function buildHeart(): TrixelVolume {
    const width = 8;
    const v = new TrixelVolume(width, HEART_ROWS.length, 2);
    for (let row = 0; row < HEART_ROWS.length; row++) {
        for (let col = 0; col < width; col++) {
            const bit = (HEART_ROWS[row] >> (width - 1 - col)) & 1;
            if (!bit) {
                continue;
            }
            const y = HEART_ROWS.length - 1 - row;
            v.set(col, y, 0, ID.hull);
            v.set(col, y, 1, ID.hull);
        }
    }
    v.set(1, 5, 1, ID.cream);
    return v;
}

export function buildMoon(): TrixelVolume {
    const size = 9;
    const v = new TrixelVolume(size, size, 3);
    fillDisk(v, 4, 4, 1, 3.6, ID.metal);
    fillDisk(v, 3, 5, 2, 2.4, ID.cream);
    return v;
}

export function buildPlanet(): TrixelVolume {
    const size = 13;
    const v = new TrixelVolume(size, size, 4);
    fillDisk(v, 6, 6, 1, 5.4, ID.metal);
    fillDisk(v, 4, 7, 2, 3.6, ID.glass);
    return v;
}

export function buildStreak(): TrixelVolume {
    const v = new TrixelVolume(10, 2, 1);
    v.fill(0, 0, 0, 10, 1, 1, ID.cream);
    v.fill(2, 1, 0, 6, 1, 1, ID.cream);
    v.set(9, 0, 0, ID.gold);
    return v;
}

function fillDisk(volume: TrixelVolume, cx: number, cy: number, z: number, radius: number, color: number): void {
    const r2 = radius * radius;
    for (let y = 0; y < volume.sizeY; y += 1) {
        for (let x = 0; x < volume.sizeX; x += 1) {
            const dx = x - cx;
            const dy = y - cy;
            if (dx * dx + dy * dy <= r2) {
                volume.set(x, y, z, color);
            }
        }
    }
}

export function buildFarField(facing: TrixelFacing): TrixelSprite {
    const field = emptyField();
    fillRect(field.pixels, field.width, field.height, 0, 0, field.width, field.height, COLOR.sky);
    scatterStars(field, facing, 28, 3);
    return field;
}

export function buildNearField(facing: TrixelFacing): TrixelSprite {
    const field = emptyField();
    scatterStars(field, facing, 18, 99);
    return field;
}

function scatterStars(field: TrixelSprite, facing: TrixelFacing, count: number, seed: number): void {
    const rand = mulberry32(seed);
    for (let i = 0; i < count; i++) {
        const star = new TrixelVolume(1, 1, 1);
        star.set(0, 0, 0, ID.cream);
        const sprite = rasterize(star, facing);
        const x = Math.floor(rand() * (field.width - sprite.width - 8)) + 4;
        const y = Math.floor(rand() * (field.height - sprite.height - 8)) + 4;
        blit(field, sprite, x, y);
    }
}

function emptyField(): TrixelSprite {
    return {
        width: FIELD_WIDTH,
        height: FIELD_HEIGHT,
        pixels: new Uint8ClampedArray(FIELD_WIDTH * FIELD_HEIGHT * 4),
    };
}

function clamp(value: number, min: number, max: number): number {
    return Math.max(min, Math.min(max, value));
}
