import { COLOR, ID, RGB } from './palette';
import { mulberry32 } from './random';
import { blit, FACE, fillRect, rasterize, TrixelSprite } from './rasterizer';
import { TrixelFacing } from './view';
import { TrixelVolume } from './volume';

const FIELD_WIDTH = 1600;
const FIELD_HEIGHT = 600;

export function buildShip(): TrixelVolume {
    const v = new TrixelVolume(22, 12, 6);
    v.fill(2, 4, 1, 14, 3, 4, ID.hull);
    v.fill(6, 7, 2, 8, 1, 2, ID.hull);
    v.fill(4, 3, 2, 10, 1, 2, ID.hullDeep);
    v.fill(16, 5, 1, 3, 2, 4, ID.hull);
    v.fill(19, 5, 2, 2, 1, 2, ID.hullDeep);
    v.set(21, 5, 2, ID.cream);
    v.set(21, 5, 3, ID.cream);
    v.fill(0, 4, 1, 3, 3, 4, ID.metal);
    v.set(0, 5, 2, ID.ink);
    v.set(0, 5, 3, ID.ink);
    v.set(1, 5, 2, ID.flameGold);
    v.set(1, 5, 3, ID.flameGold);
    v.fill(5, 4, 0, 8, 1, 6, ID.hull);
    v.fill(6, 3, 0, 6, 1, 6, ID.hullDeep);
    v.fill(1, 2, 2, 3, 2, 2, ID.hullDeep);
    v.fill(8, 8, 2, 6, 2, 2, ID.glass);
    v.fill(9, 10, 2, 4, 1, 2, ID.glassLite);
    v.set(9, 10, 2, ID.cream);
    v.fill(3, 5, 1, 12, 1, 1, ID.gold);
    v.fill(3, 5, 4, 12, 1, 1, ID.gold);
    v.set(7, 4, 4, ID.hullDeep);
    v.set(7, 6, 4, ID.hullDeep);
    v.set(12, 4, 4, ID.hullDeep);
    v.set(12, 6, 4, ID.hullDeep);
    v.set(7, 4, 1, ID.hullDeep);
    v.set(12, 6, 1, ID.hullDeep);
    v.set(15, 6, 4, ID.cream);
    v.set(15, 6, 1, ID.cream);
    v.fill(2, 6, 2, 2, 1, 2, ID.metalLite);
    return v;
}

export function buildThruster(frame: number): TrixelVolume {
    const v = new TrixelVolume(10, 6, 4);
    const length = [4, 6, 8, 5][frame] ?? 4;
    v.fill(8, 1, 0, 2, 4, 4, ID.metal);
    v.set(8, 2, 1, ID.ink);
    v.set(8, 3, 1, ID.ink);
    v.set(8, 2, 2, ID.ink);
    v.set(8, 3, 2, ID.ink);
    for (let step = 0; step < length; step++) {
        const color = step === 0 ? ID.flameWhite : step < 3 ? ID.flameGold : step < 5 ? ID.flameOrange : ID.flameRed;
        v.fill(7 - step, step === 0 ? 2 : 2, 1, 1, step === 0 ? 2 : 1, 2, color);
    }
    return v;
}

export function buildTurret(frame: number): TrixelVolume {
    const v = new TrixelVolume(14, 10, 8);
    const body = frame === 2 ? ID.turretDeep : ID.turret;
    v.fill(3, 2, 1, 8, 2, 6, ID.turretBlue);
    v.fill(4, 1, 2, 6, 1, 4, ID.metal);
    v.fill(4, 4, 2, 6, 3, 4, body);
    v.fill(5, 7, 3, 4, 1, 2, body);
    const beacon = frame === 1 ? ID.gold : frame === 2 ? ID.metalLite : ID.beacon;
    v.fill(6, 8, 3, 2, 1, 2, beacon);
    v.fill(0, 4, 3, frame === 2 ? 4 : 3, 1, 2, ID.metal);
    v.set(0, 4, 3, frame === 1 ? ID.gold : ID.beacon);
    v.fill(6, 5, 6, 2, 1, 1, ID.glassLite);
    v.fill(6, 5, 1, 2, 1, 1, ID.glassLite);
    return v;
}

export function buildLaser(frame: number, enemy: boolean): TrixelVolume {
    const v = new TrixelVolume(12, 3, 3);
    const shell = enemy ? ID.beacon : ID.glassLite;
    const core = frame % 2 === 0 ? ID.cream : enemy ? ID.flameGold : ID.gold;
    if (enemy) {
        v.fill(2, 1, 1, 9, 1, 1, shell);
        v.fill(2, 1, 1, 3, 1, 1, core);
        if (frame % 2 === 0) {
            v.set(1, 1, 1, ID.cream);
        }
    } else {
        v.fill(1, 1, 1, 9, 1, 1, shell);
        v.fill(6, 1, 1, 3, 1, 1, core);
        if (frame % 2 === 0) {
            v.set(10, 1, 1, ID.cream);
        }
    }
    if (frame === 1 || frame === 3) {
        const x = enemy ? 3 : 8;
        v.set(x, 0, 1, shell);
        v.set(x, 2, 1, shell);
    }
    return v;
}

export function buildExplosion(frame: number): TrixelVolume {
    const size = 16;
    const depth = 6;
    const v = new TrixelVolume(size, size, depth);
    const rand = mulberry32(7);
    const radius = 0.8 + frame * 0.95;
    for (let n = 0; n < 16; n++) {
        const angle = rand() * Math.PI * 2;
        const spread = 0.55 + rand() * 0.7;
        const x = clamp(Math.round(7.5 + Math.cos(angle) * radius * spread), 0, size - 1);
        const y = clamp(Math.round(7.5 + Math.sin(angle) * radius * spread), 0, size - 1);
        const z = clamp(Math.round(2.5 + (rand() - 0.5) * radius), 0, depth - 1);
        const color = frame < 2 ? ID.flameWhite : frame < 4 ? ID.flameGold : frame < 6 ? ID.flameOrange : ID.flameRed;
        v.set(x, y, z, color);
    }
    if (frame === 0) {
        v.fill(6, 6, 2, 3, 3, 2, ID.cream);
    }
    return v;
}

const HEART_ROWS = [0b01100110, 0b11111111, 0b11111111, 0b11111111, 0b01111110, 0b00111100, 0b00011000];

export function buildHeart(damage: number): TrixelVolume {
    const width = 8;
    const v = new TrixelVolume(width, HEART_ROWS.length, 2);
    const keepUntil = [width, 6, 4, 2][damage] ?? width;
    for (let row = 0; row < HEART_ROWS.length; row++) {
        for (let col = 0; col < width; col++) {
            const bit = (HEART_ROWS[row] >> (width - 1 - col)) & 1;
            if (!bit || col >= keepUntil) {
                continue;
            }
            const y = HEART_ROWS.length - 1 - row;
            v.set(col, y, 0, ID.beacon);
            v.set(col, y, 1, damage === 0 ? ID.beacon : ID.hullDeep);
        }
    }
    if (damage === 0) {
        v.set(1, 5, 1, ID.cream);
    }
    return v;
}

export function buildPad(): TrixelVolume {
    const size = 14;
    const v = new TrixelVolume(size, size, 2);
    for (let i = 0; i < size; i++) {
        v.set(i, 0, 0, ID.metal);
        v.set(i, size - 1, 0, ID.metal);
        v.set(0, i, 0, ID.metal);
        v.set(size - 1, i, 0, ID.metal);
        v.set(i, 1, 0, ID.metalLite);
        v.set(i, size - 2, 0, ID.metalLite);
        v.set(1, i, 0, ID.metalLite);
        v.set(size - 2, i, 0, ID.metalLite);
    }
    v.fill(2, 2, 0, 2, 2, 2, ID.glass);
    v.fill(size - 4, 2, 0, 2, 2, 2, ID.glass);
    v.fill(2, size - 4, 0, 2, 2, 2, ID.glass);
    v.fill(size - 4, size - 4, 0, 2, 2, 2, ID.glass);
    return v;
}

export function buildThumb(): TrixelVolume {
    const v = new TrixelVolume(5, 5, 3);
    v.fill(0, 0, 0, 5, 5, 2, ID.glass);
    v.fill(1, 1, 1, 3, 3, 2, ID.glassLite);
    v.set(2, 2, 2, ID.cream);
    return v;
}

export function buildFarField(facing: TrixelFacing): TrixelSprite {
    const field = emptyField();
    const bands: Array<{ y: number; h: number; color: RGB }> = [
        { y: 0, h: 220, color: COLOR.sky0 },
        { y: 220, h: 140, color: COLOR.sky1 },
        { y: 360, h: 90, color: COLOR.sky2 },
        { y: 450, h: 28, color: COLOR.sky3 },
        { y: 478, h: 50, color: COLOR.sky4 },
        { y: 528, h: 72, color: COLOR.sky5 },
    ];
    for (const band of bands) {
        fillRect(field.pixels, field.width, field.height, 0, band.y, field.width, band.h, band.color);
    }
    stamp(field, buildAsteroid(0), facing, 90, 150);
    stamp(field, buildAsteroid(1), facing, 430, 90);
    stamp(field, buildAsteroid(2), facing, 760, 190);
    stamp(field, buildAsteroid(0), facing, 1120, 120);
    stamp(field, buildSatellite(), facing, 980, 250);
    stamp(field, buildAsteroid(1), facing, 1320, 210);
    const skyline = mulberry32(21);
    let skyX = 12;
    while (skyX < field.width - 24) {
        if (skyline() < 0.5) {
            skyX += FACE * 5;
            continue;
        }
        const stories = 2 + Math.floor(skyline() * 4);
        const cubesWide = 2 + Math.floor(skyline() * 3);
        const color = skyline() > 0.45 ? COLOR.stoneDeep : COLOR.ink;
        fillRect(field.pixels, field.width, field.height, skyX, 450 - stories * FACE, cubesWide * FACE, stories * FACE, color);
        fillRect(field.pixels, field.width, field.height, skyX + FACE, 450 - (stories - 1) * FACE, 2, 2, COLOR.gold);
        skyX += cubesWide * FACE + FACE * (2 + Math.floor(skyline() * 4));
    }
    return field;
}

export function buildNearField(facing: TrixelFacing): TrixelSprite {
    const field = emptyField();
    const rand = mulberry32(99);
    for (let i = 0; i < 90; i++) {
        const roll = rand();
        const color = roll > 0.9 ? ID.starTeal : roll > 0.75 ? ID.gold : roll > 0.4 ? ID.star : ID.starDim;
        const star = new TrixelVolume(roll > 0.85 ? 2 : 1, roll > 0.93 ? 2 : 1, 1);
        star.fill(0, 0, 0, star.sizeX, star.sizeY, 1, color);
        const sprite = rasterize(star, facing);
        const x = Math.floor(rand() * (field.width - sprite.width - 8)) + 4;
        const y = Math.floor(rand() * (field.height - sprite.height - 8)) + 4;
        blit(field, sprite, x, y);
    }
    stamp(field, buildAsteroid(2), facing, 260, 340);
    stamp(field, buildAsteroid(0), facing, 880, 300);
    stamp(field, buildAsteroid(1), facing, 1420, 360);
    return field;
}

function buildAsteroid(kind: number): TrixelVolume {
    if (kind === 1) {
        const v = new TrixelVolume(6, 5, 5);
        v.fill(1, 1, 1, 4, 3, 3, ID.stoneDeep);
        v.fill(0, 2, 2, 2, 2, 2, ID.stone);
        v.set(3, 3, 4, ID.stoneLite);
        return v;
    }
    if (kind === 2) {
        const v = new TrixelVolume(7, 6, 5);
        v.fill(1, 0, 1, 5, 3, 3, ID.stone);
        v.fill(2, 3, 1, 3, 2, 2, ID.stoneLite);
        v.fill(0, 1, 2, 2, 2, 2, ID.stoneDeep);
        v.set(4, 2, 4, ID.ink);
        return v;
    }
    const v = new TrixelVolume(8, 7, 6);
    v.fill(1, 1, 1, 6, 4, 4, ID.stone);
    v.fill(2, 4, 2, 4, 2, 3, ID.stoneLite);
    v.fill(0, 2, 2, 2, 2, 2, ID.stoneDeep);
    v.set(3, 3, 5, ID.stoneDeep);
    v.set(5, 2, 5, ID.ink);
    return v;
}

function buildSatellite(): TrixelVolume {
    const v = new TrixelVolume(12, 6, 4);
    v.fill(4, 1, 1, 4, 3, 2, ID.metal);
    v.fill(0, 2, 1, 4, 2, 1, ID.glass);
    v.fill(8, 2, 1, 4, 2, 1, ID.glass);
    v.fill(5, 4, 1, 2, 2, 1, ID.metalLite);
    v.set(6, 5, 2, ID.beacon);
    v.fill(5, 0, 1, 2, 1, 2, ID.gold);
    return v;
}

function emptyField(): TrixelSprite {
    return {
        width: FIELD_WIDTH,
        height: FIELD_HEIGHT,
        pixels: new Uint8ClampedArray(FIELD_WIDTH * FIELD_HEIGHT * 4),
    };
}

function stamp(field: TrixelSprite, volume: TrixelVolume, facing: TrixelFacing, x: number, y: number): void {
    blit(field, rasterize(volume, facing), x, y);
}

function clamp(value: number, min: number, max: number): number {
    return Math.max(min, Math.min(max, value));
}
