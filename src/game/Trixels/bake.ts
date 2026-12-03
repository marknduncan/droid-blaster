import Phaser from 'phaser';
import {
    buildExplosion,
    buildFarField,
    buildLaser,
    buildNearField,
    buildRaider,
    buildRapidPickup,
    buildScout,
    buildShieldPickup,
    buildShip,
    buildSpreadPickup,
    buildTank,
    buildThruster,
    buildTurret,
} from './models';
import { COLOR, ID, mix, PALETTE } from './palette';
import { rasterize, TrixelSprite } from './rasterizer';
import { TrixelFacing } from './view';

const TEXTURE_KEYS = [
    'ship',
    'thrusters',
    'fturret',
    'enemy-scout',
    'enemy-raider',
    'enemy-tank',
    'rapid',
    'shield',
    'spread',
    'heart',
    'laser',
    'turretLaser',
    'explosion',
    'hearts',
    'space',
    'space-near',
];

let bakedFacing: TrixelFacing | null = null;

/** Build the trixel textures for one facing. Later, a turn of the view rebakes from the same volumes. */
export function ensureTrixelTextures(scene: Phaser.Scene, facing: TrixelFacing): void {
    if (bakedFacing === facing && scene.textures.exists('ship')) {
        return;
    }
    for (const key of TEXTURE_KEYS) {
        if (scene.textures.exists(key)) {
            scene.textures.remove(key);
        }
    }
    addImage(scene, 'ship', rasterize(buildShip(), facing));
    addSheet(scene, 'thrusters', [0, 1, 2, 3].map((frame) => rasterize(buildThruster(frame), facing)));
    addSheet(scene, 'fturret', [0, 1, 2].map((frame) => rasterize(buildTurret(frame), facing)));
    addSheet(scene, 'enemy-scout', [0, 1].map((frame) => rasterize(buildScout(frame), facing)));
    addSheet(scene, 'enemy-raider', [0, 1].map((frame) => rasterize(buildRaider(frame), facing)));
    addSheet(scene, 'enemy-tank', [0, 1].map((frame) => rasterize(buildTank(frame), facing)));
    addSheet(scene, 'rapid', [0, 1].map((frame) => rasterize(buildRapidPickup(frame), facing)));
    addSheet(scene, 'shield', [0, 1].map((frame) => rasterize(buildShieldPickup(frame), facing)));
    addSheet(scene, 'spread', [0, 1].map((frame) => rasterize(buildSpreadPickup(frame), facing)));
    addSheet(scene, 'heart', [0, 1].map((frame) => paintHudHeart(frame === 1)));
    addSheet(scene, 'laser', [0, 1, 2, 3].map((frame) => rasterize(buildLaser(frame, false), facing)));
    addSheet(scene, 'turretLaser', [0, 1, 2, 3].map((frame) => rasterize(buildLaser(frame, true), facing)));
    addSheet(scene, 'explosion', [0, 1, 2, 3, 4, 5, 6, 7].map((frame) => rasterize(buildExplosion(frame), facing)));
    addSheet(scene, 'hearts', heartFrames());
    addImage(scene, 'space', buildFarField(facing));
    addImage(scene, 'space-near', buildNearField(facing));
    bakedFacing = facing;
}

export function spriteToCanvas(sprite: TrixelSprite): HTMLCanvasElement {
    const canvas = document.createElement('canvas');
    canvas.width = sprite.width;
    canvas.height = sprite.height;
    const context = canvas.getContext('2d');
    if (!context) {
        throw new Error('Could not create a trixel canvas.');
    }
    context.putImageData(toImageData(sprite), 0, 0);
    return canvas;
}

function toImageData(sprite: TrixelSprite): ImageData {
    return new ImageData(sprite.pixels as unknown as ImageDataArray, sprite.width, sprite.height);
}

/**
 * Classic 15×13 HUD heart. Cubes put a flat east wall on the right lobe, so a
 * full heart already looked like a missing quarter. HUD labels are 2D pixels;
 * hearts match that, then Zelda-clip from the right.
 */
const HUD_HEART = [
    ' #####   ##### ',
    '####### #######',
    '###############',
    '###############',
    '###############',
    '###############',
    ' ############# ',
    '  ###########  ',
    '   #########   ',
    '    #######    ',
    '     #####     ',
    '      ###      ',
    '       #       ',
];

const HUD_HEART_SCALE = 2;

function paintHudHeart(flash = false): TrixelSprite {
    const cols = HUD_HEART[0].length;
    const rows = HUD_HEART.length;
    const width = cols * HUD_HEART_SCALE;
    const height = rows * HUD_HEART_SCALE;
    const pixels = new Uint8ClampedArray(width * height * 4);
    const hull = PALETTE[ID.hull];
    const cream = PALETTE[ID.cream];
    for (let row = 0; row < rows; row += 1) {
        for (let col = 0; col < cols; col += 1) {
            if (HUD_HEART[row][col] !== '#') {
                continue;
            }
            const highlight = (row === 1 && col === 2) || (flash && row <= 1 && col >= 1 && col <= 3);
            const color = highlight ? cream : hull;
            for (let dy = 0; dy < HUD_HEART_SCALE; dy += 1) {
                for (let dx = 0; dx < HUD_HEART_SCALE; dx += 1) {
                    const index = ((row * HUD_HEART_SCALE + dy) * width + col * HUD_HEART_SCALE + dx) * 4;
                    pixels[index] = color[0];
                    pixels[index + 1] = color[1];
                    pixels[index + 2] = color[2];
                    pixels[index + 3] = 255;
                }
            }
        }
    }
    return { width, height, pixels };
}

/** Zelda-style pips: remaining red on the left, empty metal on the right. Frame 4 is an empty container. */
function heartFrames(): TrixelSprite[] {
    const full = paintHudHeart();
    const range = opaqueXRange(full);
    return [4, 3, 2, 1, 0].map((pips) => drainHeart(full, range, pips / 4));
}

function opaqueXRange(sprite: TrixelSprite): { min: number; max: number } {
    let min = sprite.width;
    let max = 0;
    for (let y = 0; y < sprite.height; y += 1) {
        for (let x = 0; x < sprite.width; x += 1) {
            if (sprite.pixels[(y * sprite.width + x) * 4 + 3] === 0) {
                continue;
            }
            if (x < min) {
                min = x;
            }
            if (x > max) {
                max = x;
            }
        }
    }
    return { min, max };
}

function drainHeart(full: TrixelSprite, range: { min: number; max: number }, keepRatio: number): TrixelSprite {
    const pixels = new Uint8ClampedArray(full.pixels);
    const span = range.max - range.min + 1;
    const keep = range.min + Math.round(span * keepRatio);
    const empty = mix(COLOR.metal, COLOR.cream, 0.28);
    for (let y = 0; y < full.height; y += 1) {
        for (let x = keep; x <= range.max; x += 1) {
            const index = (y * full.width + x) * 4;
            if (pixels[index + 3] === 0) {
                continue;
            }
            pixels[index] = empty[0];
            pixels[index + 1] = empty[1];
            pixels[index + 2] = empty[2];
        }
    }
    return { width: full.width, height: full.height, pixels };
}

function addImage(scene: Phaser.Scene, key: string, sprite: TrixelSprite): void {
    const texture = scene.textures.addCanvas(key, spriteToCanvas(sprite));
    texture?.setFilter(Phaser.Textures.FilterMode.NEAREST);
}

function addSheet(scene: Phaser.Scene, key: string, frames: TrixelSprite[]): void {
    const frameWidth = frames[0].width;
    const frameHeight = frames[0].height;
    const canvas = document.createElement('canvas');
    canvas.width = frameWidth * frames.length;
    canvas.height = frameHeight;
    const context = canvas.getContext('2d');
    if (!context) {
        throw new Error('Could not create a trixel spritesheet.');
    }
    frames.forEach((frame, index) => {
        if (frame.width !== frameWidth || frame.height !== frameHeight) {
            throw new Error(`Trixel frames for ${key} are not the same size.`);
        }
        context.drawImage(spriteToCanvas(frame), index * frameWidth, 0);
    });
    const texture = scene.textures.addCanvas(key, canvas);
    if (!texture) {
        throw new Error(`Could not create trixel sheet ${key}.`);
    }
    for (let index = 0; index < frames.length; index += 1) {
        texture.add(index, 0, index * frameWidth, 0, frameWidth, frameHeight);
    }
    texture.setFilter(Phaser.Textures.FilterMode.NEAREST);
}
