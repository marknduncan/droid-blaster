import Phaser from 'phaser';
import {
    buildExplosion,
    buildFarField,
    buildHeart,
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
import { COLOR, mix } from './palette';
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
    addSheet(scene, 'laser', [0, 1, 2, 3].map((frame) => rasterize(buildLaser(frame, false), facing)));
    addSheet(scene, 'turretLaser', [0, 1, 2, 3].map((frame) => rasterize(buildLaser(frame, true), facing)));
    addSheet(scene, 'explosion', [0, 1, 2, 3, 4, 5, 6, 7].map((frame) => rasterize(buildExplosion(frame), facing)));
    addSheet(scene, 'hearts', heartFrames(facing));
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

/** Four equal pips of the heart body. Empty pips stay metal so a hit is clearly one quarter. */
function heartFrames(facing: TrixelFacing): TrixelSprite[] {
    const full = rasterize(buildHeart(), facing);
    const range = opaqueXRange(full);
    return [4, 3, 2, 1].map((pips) => drainHeart(full, range, pips / 4));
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
        context.putImageData(toImageData(frame), index * frameWidth, 0);
    });
    const texture = scene.textures.addSpriteSheet(key, canvas as unknown as HTMLImageElement, { frameWidth, frameHeight });
    texture?.setFilter(Phaser.Textures.FilterMode.NEAREST);
}
