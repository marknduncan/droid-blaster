import Phaser from 'phaser';
import {
    buildExplosion,
    buildCore,
    buildFarField,
    buildDataCube,
    buildGoldPickup,
    buildHeart,
    buildLaser,
    buildMirror,
    buildRaider,
    buildRapidPickup,
    buildScout,
    buildShieldPickup,
    buildShip,
    buildKeelShip,
    buildRakeShip,
    buildBulkShip,
    buildGlassShip,
    buildWing,
    buildSmelter,
    buildSpreadPickup,
    buildTank,
    buildWarden,
    buildThruster,
    buildTurret,
} from './models';
import { COLOR, mix } from './palette';
import { buildPortrait, PORTRAIT_IDS } from './portraits';
import { rasterize, TrixelSprite } from './rasterizer';
import { TrixelFacing } from './view';

const HUD_KEYS = ['hearts'] as const;

const TEXTURE_KEYS = [
    'ship',
    'ship-keel',
    'ship-rake',
    'ship-bulk',
    'ship-glass',
    'wing',
    'thrusters',
    'fturret',
    'enemy-scout',
    'enemy-raider',
    'enemy-tank',
    'enemy-warden',
    'enemy-smelter',
    'enemy-mirror',
    'enemy-core',
    'rapid',
    'shield',
    'spread',
    'heart',
    'gold',
    'cube',
    'laser',
    'turretLaser',
    'turretLaserHot',
    'turretLaserIon',
    'explosion',
    'hearts',
    'space',
    'space-foundry',
    'space-glass',
    'space-core',
];

let bakedFacing: TrixelFacing | null = null;

const TRIXEL_ANIMS = [
    { key: 'thrust', texture: 'thrusters', start: 0, end: 3, frameRate: 10, repeat: -1 },
    { key: 'wing', texture: 'wing', start: 0, end: 1, frameRate: 6, repeat: -1 },
    { key: 'laser', texture: 'laser', start: 0, end: 3, frameRate: 8, repeat: -1 },
    { key: 'turretLaser', texture: 'turretLaser', start: 0, end: 3, frameRate: 10, repeat: -1 },
    { key: 'turretLaserHot', texture: 'turretLaserHot', start: 0, end: 3, frameRate: 10, repeat: -1 },
    { key: 'turretLaserIon', texture: 'turretLaserIon', start: 0, end: 3, frameRate: 10, repeat: -1 },
    { key: 'turret', texture: 'fturret', start: 0, end: 2, frameRate: 8, repeat: -1 },
    { key: 'scout', texture: 'enemy-scout', start: 0, end: 1, frameRate: 8, repeat: -1 },
    { key: 'raider', texture: 'enemy-raider', start: 0, end: 1, frameRate: 10, repeat: -1 },
    { key: 'tank', texture: 'enemy-tank', start: 0, end: 1, frameRate: 6, repeat: -1 },
    { key: 'warden', texture: 'enemy-warden', start: 0, end: 1, frameRate: 5, repeat: -1 },
    { key: 'smelter', texture: 'enemy-smelter', start: 0, end: 1, frameRate: 5, repeat: -1 },
    { key: 'mirror', texture: 'enemy-mirror', start: 0, end: 1, frameRate: 8, repeat: -1 },
    { key: 'core', texture: 'enemy-core', start: 0, end: 1, frameRate: 6, repeat: -1 },
    { key: 'rapid', texture: 'rapid', start: 0, end: 1, frameRate: 6, repeat: -1 },
    { key: 'shield', texture: 'shield', start: 0, end: 1, frameRate: 5, repeat: -1 },
    { key: 'spread', texture: 'spread', start: 0, end: 1, frameRate: 6, repeat: -1 },
    { key: 'heart', texture: 'heart', start: 0, end: 1, frameRate: 6, repeat: -1 },
    { key: 'gold', texture: 'gold', start: 0, end: 1, frameRate: 6, repeat: -1 },
    { key: 'cube', texture: 'cube', start: 0, end: 1, frameRate: 5, repeat: -1 },
    { key: 'explode', texture: 'explosion', start: 0, end: 7, frameRate: 16, repeat: 0 },
] as const;

/** Build the trixel textures for one facing. A view turn never rotates HUD art. */
export function ensureTrixelTextures(scene: Phaser.Scene, facing: TrixelFacing): void {
    // Not world texture keys: keep these images (and their live HUD bindings)
    // intact across turns. Check this manager even if the facing is unchanged.
    for (const id of PORTRAIT_IDS) {
        const key = `portrait-${id}`;
        if (!scene.textures.exists(key)) {
            addImage(scene, key, buildPortrait(id));
        }
    }
    if (bakedFacing === facing && scene.textures.exists('ship')) {
        return;
    }
    dropTrixelAnims(scene);
    const keepHud = scene.textures.exists('hearts');
    for (const key of TEXTURE_KEYS) {
        if (keepHud && (HUD_KEYS as readonly string[]).includes(key)) {
            continue;
        }
        if (scene.textures.exists(key)) {
            scene.textures.remove(key);
        }
    }
    addImage(scene, 'ship', rasterize(buildShip(), facing));
    addImage(scene, 'ship-keel', rasterize(buildKeelShip(), facing));
    addImage(scene, 'ship-rake', rasterize(buildRakeShip(), facing));
    addImage(scene, 'ship-bulk', rasterize(buildBulkShip(), facing));
    addImage(scene, 'ship-glass', rasterize(buildGlassShip(), facing));
    addSheet(scene, 'wing', [0, 1].map((frame) => rasterize(buildWing(frame), facing)));
    addSheet(scene, 'thrusters', [0, 1, 2, 3].map((frame) => rasterize(buildThruster(frame), facing)));
    addSheet(scene, 'fturret', [0, 1, 2].map((frame) => rasterize(buildTurret(frame), facing)));
    addSheet(scene, 'enemy-scout', [0, 1].map((frame) => rasterize(buildScout(frame), facing)));
    addSheet(scene, 'enemy-raider', [0, 1].map((frame) => rasterize(buildRaider(frame), facing)));
    addSheet(scene, 'enemy-tank', [0, 1].map((frame) => rasterize(buildTank(frame), facing)));
    addSheet(scene, 'enemy-warden', [0, 1].map((frame) => rasterize(buildWarden(frame), facing)));
    addSheet(scene, 'enemy-smelter', [0, 1].map((frame) => rasterize(buildSmelter(frame), facing)));
    addSheet(scene, 'enemy-mirror', [0, 1].map((frame) => rasterize(buildMirror(frame), facing)));
    addSheet(scene, 'enemy-core', [0, 1].map((frame) => rasterize(buildCore(frame), facing)));
    addSheet(scene, 'rapid', [0, 1].map((frame) => rasterize(buildRapidPickup(frame), facing)));
    addSheet(scene, 'shield', [0, 1].map((frame) => rasterize(buildShieldPickup(frame), facing)));
    addSheet(scene, 'spread', [0, 1].map((frame) => rasterize(buildSpreadPickup(frame), facing)));
    addSheet(scene, 'heart', [0, 1].map((frame) => rasterize(buildHeart(frame === 1), facing, { sideLip: false })));
    addSheet(scene, 'gold', [0, 1].map((frame) => rasterize(buildGoldPickup(frame), facing)));
    addSheet(scene, 'cube', [0, 1].map((frame) => rasterize(buildDataCube(frame), facing)));
    addSheet(scene, 'laser', [0, 1, 2, 3].map((frame) => rasterize(buildLaser(frame, 'player'), facing)));
    addSheet(scene, 'turretLaser', [0, 1, 2, 3].map((frame) => rasterize(buildLaser(frame, 'gold'), facing)));
    addSheet(scene, 'turretLaserHot', [0, 1, 2, 3].map((frame) => rasterize(buildLaser(frame, 'hull'), facing)));
    addSheet(scene, 'turretLaserIon', [0, 1, 2, 3].map((frame) => rasterize(buildLaser(frame, 'ion'), facing)));
    addSheet(scene, 'explosion', [0, 1, 2, 3, 4, 5, 6, 7].map((frame) => rasterize(buildExplosion(frame), facing)));
    if (!keepHud) {
        addSheet(scene, 'hearts', heartFrames('east'));
    }
    addImage(scene, 'space', buildFarField('keel'));
    addImage(scene, 'space-foundry', buildFarField('foundry'));
    addImage(scene, 'space-glass', buildFarField('glass'));
    addImage(scene, 'space-core', buildFarField('core'));
    bakedFacing = facing;
    rebuildTrixelAnims(scene);
}

function dropTrixelAnims(scene: Phaser.Scene): void {
    for (const def of TRIXEL_ANIMS) {
        if (scene.anims.exists(def.key)) {
            scene.anims.remove(def.key);
        }
    }
}

export function rebuildTrixelAnims(scene: Phaser.Scene): void {
    dropTrixelAnims(scene);
    for (const def of TRIXEL_ANIMS) {
        if (!scene.textures.exists(def.texture)) {
            continue;
        }
        scene.anims.create({
            key: def.key,
            frames: scene.anims.generateFrameNumbers(def.texture, { start: def.start, end: def.end }),
            frameRate: def.frameRate,
            repeat: def.repeat,
        });
    }
}

export function rebindTrixelSprite(gameObject: Phaser.GameObjects.GameObject): void {
    const sprite = gameObject as Phaser.GameObjects.Sprite;
    const key = sprite.texture?.key;
    if (!key || !(TEXTURE_KEYS as readonly string[]).includes(key) || (HUD_KEYS as readonly string[]).includes(key)) {
        return;
    }
    if (typeof sprite.setTexture !== 'function') {
        return;
    }
    const anim = sprite.anims?.currentAnim?.key;
    sprite.setTexture(key);
    if (anim && sprite.scene.anims.exists(anim) && typeof sprite.play === 'function') {
        sprite.play(anim, true);
    }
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

type HeartQuarter = 'TR' | 'BR' | 'TL' | 'BL';

/** First hit knocks out top-right, then bottom-right, top-left, bottom-left. */
const GONE_QUARTERS: Record<number, HeartQuarter[]> = {
    4: [],
    3: ['TR'],
    2: ['TR', 'BR'],
    1: ['TR', 'BR', 'TL'],
    0: ['TR', 'BR', 'TL', 'BL'],
};

function heartFrames(facing: TrixelFacing): TrixelSprite[] {
    const full = rasterize(buildHeart(), facing, { sideLip: false });
    const bounds = opaqueBounds(full);
    return [4, 3, 2, 1, 0].map((pips) => paintHeartPips(full, bounds, pips));
}

function opaqueBounds(sprite: TrixelSprite): { minX: number; maxX: number; minY: number; maxY: number } {
    let minX = sprite.width;
    let maxX = 0;
    let minY = sprite.height;
    let maxY = 0;
    for (let y = 0; y < sprite.height; y += 1) {
        for (let x = 0; x < sprite.width; x += 1) {
            if (sprite.pixels[(y * sprite.width + x) * 4 + 3] === 0) {
                continue;
            }
            if (x < minX) {
                minX = x;
            }
            if (x > maxX) {
                maxX = x;
            }
            if (y < minY) {
                minY = y;
            }
            if (y > maxY) {
                maxY = y;
            }
        }
    }
    return { minX, maxX, minY, maxY };
}

function quarterAt(
    x: number,
    y: number,
    bounds: { minX: number; maxX: number; minY: number; maxY: number },
): HeartQuarter {
    const midX = bounds.minX + Math.floor((bounds.maxX - bounds.minX + 1) / 2);
    const midY = bounds.minY + Math.floor((bounds.maxY - bounds.minY + 1) / 2);
    const right = x >= midX;
    const bottom = y >= midY;
    if (right && !bottom) {
        return 'TR';
    }
    if (right && bottom) {
        return 'BR';
    }
    if (!right && !bottom) {
        return 'TL';
    }
    return 'BL';
}

function paintHeartPips(
    full: TrixelSprite,
    bounds: { minX: number; maxX: number; minY: number; maxY: number },
    pips: number,
): TrixelSprite {
    const gone = new Set(GONE_QUARTERS[pips] ?? GONE_QUARTERS[0]);
    if (gone.size === 0) {
        return full;
    }
    const pixels = new Uint8ClampedArray(full.pixels);
    const empty = mix(COLOR.metal, COLOR.cream, 0.28);
    for (let y = 0; y < full.height; y += 1) {
        for (let x = 0; x < full.width; x += 1) {
            const index = (y * full.width + x) * 4;
            if (pixels[index + 3] === 0) {
                continue;
            }
            if (!gone.has(quarterAt(x, y, bounds))) {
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
