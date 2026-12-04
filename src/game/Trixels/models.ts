import { COLOR, ID, mix } from './palette';
import { fillRect, TrixelSprite } from './rasterizer';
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
    v.fill(3, 3, 1, 6, 3, 4, ID.cream);
    v.fill(0, 4, 2, frame === 2 ? 4 : 3, 1, 2, ID.metal);
    v.fill(5, 6, 2, 2, 1, 2, frame === 1 ? ID.gold : ID.cream);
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
    v.fill(2, 2, 1, 12, 4, 3, ID.glass);
    v.fill(0, 3, 2, 3, 2, 2, ID.glass);
    v.fill(6, 6, 2, 4, 1, 1, ID.cream);
    if (frame === 1) {
        v.fill(0, 3, 2, 2, 2, 2, ID.cream);
    }
    return v;
}

export function buildTank(frame: number): TrixelVolume {
    const v = new TrixelVolume(14, 11, 7);
    v.fill(3, 1, 1, 10, 8, 5, ID.metal);
    v.fill(4, 9, 2, 8, 2, 3, ID.hull);
    v.fill(0, 4, 2, frame === 1 ? 5 : 4, 3, 3, ID.hull);
    if (frame === 1) {
        v.fill(0, 5, 3, 2, 1, 1, ID.cream);
    }
    return v;
}

export function buildWarden(frame: number): TrixelVolume {
    const v = new TrixelVolume(18, 12, 8);
    v.fill(4, 2, 1, 10, 4, 6, ID.metal);
    v.fill(5, 6, 1, 8, 4, 6, ID.cream);
    v.fill(0, 5, 3, frame === 1 ? 6 : 5, 2, 3, ID.gold);
    v.fill(8, 10, 3, 3, 1, 3, ID.hull);
    return v;
}

export function buildSmelter(frame: number): TrixelVolume {
    const v = new TrixelVolume(20, 14, 8);
    v.fill(4, 2, 1, 14, 10, 6, ID.metal);
    v.fill(6, 10, 2, 10, 3, 4, ID.gold);
    v.fill(0, 5, 2, frame === 1 ? 6 : 5, 4, 4, ID.hull);
    v.fill(8, 4, 6, 5, 3, 2, frame === 1 ? ID.cream : ID.gold);
    return v;
}

export function buildMirror(frame: number): TrixelVolume {
    const v = new TrixelVolume(16, 16, 6);
    v.fill(6, 2, 1, 4, 12, 4, ID.glass);
    v.fill(2, 6, 1, 12, 4, 4, ID.glass);
    v.fill(5, 5, 2, 6, 6, 3, ID.metal);
    v.fill(0, 7, 2, frame === 1 ? 4 : 3, 2, 2, ID.cream);
    return v;
}

export function buildCore(frame: number): TrixelVolume {
    const v = new TrixelVolume(22, 16, 8);
    v.fill(4, 3, 1, 14, 10, 6, ID.metal);
    v.fill(6, 5, 2, 10, 6, 4, ID.hull);
    v.fill(8, 7, 4, 6, 3, 3, ID.glass);
    v.fill(0, 6, 3, frame === 1 ? 6 : 5, 4, 3, ID.gold);
    v.set(10, 8, 7, frame === 1 ? ID.cream : ID.gold);
    return v;
}

export function buildLaser(frame: number, shell: 'player' | 'gold' | 'hull' | 'ion'): TrixelVolume {
    const heavy = shell === 'hull' || shell === 'ion';
    const v = new TrixelVolume(heavy ? 12 : 10, heavy ? 4 : 3, heavy ? 4 : 3);
    const paint = shell === 'gold' ? ID.gold : shell === 'hull' ? ID.hull : ID.glass;
    v.fill(1, 1, 1, heavy ? 10 : 8, heavy ? 2 : 1, heavy ? 2 : 1, paint);
    if (frame % 2 === 0) {
        v.fill(shell === 'player' ? 6 : 1, 1, 1, 3, heavy ? 2 : 1, 1, ID.cream);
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

export function buildHeart(flash = false): TrixelVolume {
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
    if (flash) {
        v.set(2, 5, 1, ID.cream);
        v.set(1, 4, 1, ID.cream);
    }
    return v;
}

/** Gold chevrons pointing starboard: faster fire. */
export function buildRapidPickup(frame: number): TrixelVolume {
    const v = new TrixelVolume(9, 7, 3);
    for (const ox of [0, 3, 6]) {
        paintChevron(v, ox, 1, ID.gold);
    }
    const tip = frame === 1 ? ID.cream : ID.gold;
    v.set(8, 3, 2, tip);
    v.set(5, 3, 2, tip);
    v.set(2, 3, 2, tip);
    return v;
}

/** Glass ring with a cream glint: absorb shots. */
export function buildShieldPickup(frame: number): TrixelVolume {
    const v = new TrixelVolume(8, 8, 3);
    fillRing(v, 3.5, 3.5, 0, 3.7, 2.4, ID.metal);
    fillRing(v, 3.5, 3.5, 1, 3.6, 2.1, ID.glass);
    v.set(2, 5, 2, ID.cream);
    v.set(3, 5, 2, frame === 1 ? ID.cream : ID.glass);
    return v;
}

/** Cream data cube with a glass core. Drifts along the shot axis until you fly into it. */
export function buildDataCube(frame: number): TrixelVolume {
    const v = new TrixelVolume(7, 7, 7);
    v.fill(1, 1, 1, 5, 5, 5, ID.cream);
    v.fill(2, 2, 2, 3, 3, 3, frame === 1 ? ID.glass : ID.gold);
    v.fill(0, 1, 1, 1, 5, 5, ID.metal);
    v.fill(6, 1, 1, 1, 5, 5, ID.metal);
    v.fill(1, 0, 1, 5, 1, 5, ID.metal);
    v.fill(1, 6, 1, 5, 1, 5, ID.metal);
    v.set(3, 3, 6, ID.cream);
    return v;
}

/** Gold nugget that drifts back along the shot axis. */
export function buildGoldPickup(frame: number): TrixelVolume {
    const v = new TrixelVolume(5, 5, 3);
    v.fill(1, 1, 0, 3, 3, 1, ID.metal);
    v.fill(1, 1, 1, 3, 3, 1, ID.gold);
    v.set(0, 2, 1, ID.gold);
    v.set(4, 2, 1, ID.gold);
    v.set(2, 0, 1, ID.gold);
    v.set(2, 4, 1, ID.gold);
    v.set(1, 3, 2, ID.cream);
    v.set(2, 3, 2, frame === 1 ? ID.cream : ID.gold);
    return v;
}

/** Hull trident pointing starboard: triple shot. */
export function buildSpreadPickup(frame: number): TrixelVolume {
    const v = new TrixelVolume(8, 9, 3);
    v.fill(0, 3, 1, 3, 3, 2, ID.metal);
    v.fill(2, 3, 1, 6, 3, 1, ID.hull);
    v.set(2, 6, 1, ID.hull);
    v.set(3, 7, 1, ID.hull);
    v.fill(4, 7, 1, 4, 2, 1, ID.hull);
    v.set(2, 2, 1, ID.hull);
    v.set(3, 1, 1, ID.hull);
    v.fill(4, 0, 1, 4, 2, 1, ID.hull);
    const tip = frame === 1 ? ID.cream : ID.hull;
    v.set(7, 8, 2, tip);
    v.set(7, 4, 2, tip);
    v.set(7, 0, 2, tip);
    return v;
}

function paintChevron(volume: TrixelVolume, ox: number, z: number, color: number): void {
    volume.set(ox, 5, z, color);
    volume.set(ox, 1, z, color);
    volume.set(ox + 1, 5, z, color);
    volume.set(ox + 1, 4, z, color);
    volume.set(ox + 1, 2, z, color);
    volume.set(ox + 1, 1, z, color);
    volume.set(ox + 2, 4, z, color);
    volume.set(ox + 2, 3, z, color);
    volume.set(ox + 2, 2, z, color);
}

function fillRing(
    volume: TrixelVolume,
    cx: number,
    cy: number,
    z: number,
    outer: number,
    inner: number,
    color: number,
): void {
    const outer2 = outer * outer;
    const inner2 = inner * inner;
    for (let y = 0; y < volume.sizeY; y += 1) {
        for (let x = 0; x < volume.sizeX; x += 1) {
            const dx = x - cx;
            const dy = y - cy;
            const d2 = dx * dx + dy * dy;
            if (d2 <= outer2 && d2 >= inner2) {
                volume.set(x, y, z, color);
            }
        }
    }
}

export type FieldTheme = 'keel' | 'foundry' | 'glass' | 'core';

export function buildFarField(theme: FieldTheme = 'keel'): TrixelSprite {
    const field = emptyField();
    fillRect(field.pixels, field.width, field.height, 0, 0, field.width, field.height, COLOR.sky);
    paintWorld(field, theme);
    return field;
}

/** Planets, haze, and distant land. Mixed toward sky so they stay behind the fight. */
function paintWorld(field: TrixelSprite, theme: FieldTheme): void {
    paintHaze(field, theme);
    paintLandmasses(field, theme);
    if (theme === 'foundry') {
        paintDisc(field, 520, 420, 150, mix(COLOR.hull, COLOR.sky, 0.55));
        paintDisc(field, 440, 360, 150, mix(COLOR.gold, COLOR.sky, 0.72));
        paintDisc(field, 1100, 160, 48, mix(COLOR.gold, COLOR.sky, 0.5));
        paintStacks(field, 700, 500, mix(COLOR.metal, COLOR.sky, 0.62));
        return;
    }
    if (theme === 'glass') {
        paintDisc(field, 380, 400, 110, mix(COLOR.glass, COLOR.sky, 0.45));
        paintDisc(field, 320, 350, 110, mix(COLOR.ink, COLOR.sky, 0.35));
        paintDisc(field, 980, 180, 90, mix(COLOR.glass, COLOR.sky, 0.58));
        paintDisc(field, 1020, 150, 70, COLOR.sky);
        paintEllipse(field, 1240, 430, 70, 28, mix(COLOR.glass, COLOR.sky, 0.78));
        paintEllipse(field, 1320, 460, 54, 22, mix(COLOR.ink, COLOR.sky, 0.55));
        return;
    }
    if (theme === 'core') {
        paintDisc(field, 800, 300, 90, mix(COLOR.hull, COLOR.sky, 0.4));
        paintDisc(field, 760, 270, 70, mix(COLOR.ink, COLOR.sky, 0.2));
        paintDisc(field, 220, 420, 160, mix(COLOR.metal, COLOR.sky, 0.5));
        paintEllipse(field, 980, 500, 180, 22, mix(COLOR.metal, COLOR.sky, 0.62));
        paintEllipse(field, 1040, 478, 120, 16, mix(COLOR.hull, COLOR.sky, 0.78));
        return;
    }
    const planet = mix(COLOR.glass, COLOR.sky, 0.62);
    const shade = mix(COLOR.ink, COLOR.sky, 0.28);
    paintDisc(field, 430, 392, 130, planet);
    paintDisc(field, 360, 342, 130, shade);
    paintRing(field, 430, 392, 168, 158, mix(COLOR.metal, COLOR.sky, 0.74));
    const moon = mix(COLOR.cream, COLOR.sky, 0.68);
    paintDisc(field, 1180, 128, 70, moon);
    paintDisc(field, 1224, 112, 58, COLOR.sky);
}

function paintHaze(field: TrixelSprite, theme: FieldTheme): void {
    const rand = mulberry32(theme === 'foundry' ? 19 : theme === 'glass' ? 41 : theme === 'core' ? 67 : 7);
    const wash =
        theme === 'foundry' ? COLOR.hull : theme === 'glass' ? COLOR.glass : theme === 'core' ? COLOR.hull : COLOR.glass;
    const corners = [
        [180, 90],
        [1420, 80],
        [240, 470],
        [1360, 470],
    ] as const;
    corners.forEach(([x, y], index) => {
        const radius = Math.min(70 + Math.floor(rand() * 50), x - 2, y - 2, FIELD_WIDTH - x - 2, FIELD_HEIGHT - y - 2);
        paintDisc(field, x, y, radius, mix(wash, COLOR.sky, 0.93 + rand() * 0.04));
        if (index === 0) {
            paintDisc(field, x + 60, y + 30, 40, mix(COLOR.metal, COLOR.sky, 0.94));
        }
    });
}

function paintLandmasses(field: TrixelSprite, theme: FieldTheme): void {
    const rand = mulberry32(theme === 'foundry' ? 23 : theme === 'glass' ? 53 : theme === 'core' ? 79 : 13);
    const rock = mix(COLOR.metal, COLOR.sky, 0.68);
    const shade = mix(COLOR.ink, COLOR.sky, 0.5);
    for (let i = 0; i < 14; i += 1) {
        const x = Math.floor(rand() * FIELD_WIDTH);
        const rx = 36 + Math.floor(rand() * 90);
        const ry = 16 + Math.floor(rand() * 28);
        const y = clamp(Math.floor(FIELD_HEIGHT * (0.52 + rand() * 0.28)), ry + 2, FIELD_HEIGHT - ry - 2);
        paintWrappedEllipse(field, x, y, rx, ry, i % 2 === 0 ? rock : shade);
    }
    const beltY = theme === 'core' ? 240 : theme === 'foundry' ? 210 : 190;
    for (let i = 0; i < 10; i += 1) {
        const x = Math.floor(rand() * FIELD_WIDTH);
        const y = beltY + Math.floor((rand() - 0.5) * 50);
        paintWrappedDisc(field, x, y, 16 + Math.floor(rand() * 22), mix(COLOR.metal, COLOR.sky, 0.78));
    }
}

function paintStacks(field: TrixelSprite, cx: number, cy: number, color: ReturnType<typeof mix>): void {
    paintEllipse(field, cx - 40, cy - 30, 12, 48, color);
    paintEllipse(field, cx - 8, cy - 44, 14, 62, color);
    paintEllipse(field, cx + 28, cy - 22, 11, 40, color);
}

function paintWrappedDisc(field: TrixelSprite, cx: number, cy: number, radius: number, color: ReturnType<typeof mix>): void {
    for (const ox of [-FIELD_WIDTH, 0, FIELD_WIDTH]) {
        paintDisc(field, cx + ox, cy, radius, color);
    }
}

function paintWrappedEllipse(
    field: TrixelSprite,
    cx: number,
    cy: number,
    rx: number,
    ry: number,
    color: ReturnType<typeof mix>,
): void {
    for (const ox of [-FIELD_WIDTH, 0, FIELD_WIDTH]) {
        paintEllipse(field, cx + ox, cy, rx, ry, color);
    }
}

function paintRing(
    field: TrixelSprite,
    cx: number,
    cy: number,
    outer: number,
    inner: number,
    color: ReturnType<typeof mix>,
): void {
    const outer2 = outer * outer;
    const inner2 = inner * inner;
    const minX = Math.max(0, Math.floor(cx - outer));
    const maxX = Math.min(field.width - 1, Math.ceil(cx + outer));
    const minY = Math.max(0, Math.floor(cy - outer));
    const maxY = Math.min(field.height - 1, Math.ceil(cy + outer));
    for (let y = minY; y <= maxY; y += 1) {
        for (let x = minX; x <= maxX; x += 1) {
            const dx = x - cx;
            const dy = y - cy;
            const d2 = dx * dx + dy * dy;
            if (d2 <= outer2 && d2 >= inner2) {
                fillRect(field.pixels, field.width, field.height, x, y, 1, 1, color);
            }
        }
    }
}

function paintEllipse(
    field: TrixelSprite,
    cx: number,
    cy: number,
    rx: number,
    ry: number,
    color: ReturnType<typeof mix>,
): void {
    const minX = Math.max(0, Math.floor(cx - rx));
    const maxX = Math.min(field.width - 1, Math.ceil(cx + rx));
    const minY = Math.max(0, Math.floor(cy - ry));
    const maxY = Math.min(field.height - 1, Math.ceil(cy + ry));
    const rx2 = rx * rx || 1;
    const ry2 = ry * ry || 1;
    for (let y = minY; y <= maxY; y += 1) {
        for (let x = minX; x <= maxX; x += 1) {
            const dx = x - cx;
            const dy = y - cy;
            if (dx * dx / rx2 + dy * dy / ry2 <= 1) {
                fillRect(field.pixels, field.width, field.height, x, y, 1, 1, color);
            }
        }
    }
}

function paintDisc(field: TrixelSprite, cx: number, cy: number, radius: number, color: ReturnType<typeof mix>): void {
    const r2 = radius * radius;
    const minX = Math.max(0, Math.floor(cx - radius));
    const maxX = Math.min(field.width - 1, Math.ceil(cx + radius));
    const minY = Math.max(0, Math.floor(cy - radius));
    const maxY = Math.min(field.height - 1, Math.ceil(cy + radius));
    for (let y = minY; y <= maxY; y += 1) {
        for (let x = minX; x <= maxX; x += 1) {
            const dx = x - cx;
            const dy = y - cy;
            if (dx * dx + dy * dy <= r2) {
                fillRect(field.pixels, field.width, field.height, x, y, 1, 1, color);
            }
        }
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
