import { ID, LIGHT, mix, PALETTE, RGB, SHADOW } from './palette';
import { TrixelFacing, viewCell, viewExtents } from './view';
import { TrixelVolume } from './volume';

/** Front face of one trixel, in pixels. Every model shares this so the world stays on one cube grid. */
export const FACE = 4;

/**
 * Pixels of the top and side face.
 * The view stays orthographic, like FEZ at rest: depth chooses which cube is in front,
 * and the lip is what makes each cube read as a cube before the view ever turns.
 */
export const LIP = 2;

export interface TrixelSprite {
    width: number;
    height: number;
    pixels: Uint8ClampedArray;
}

export function rasterize(
    volume: TrixelVolume,
    facing: TrixelFacing,
    options?: { sideLip?: boolean },
): TrixelSprite {
    const sideLip = options?.sideLip !== false;
    const { uMax, vMax, dMax } = viewExtents(volume, facing);
    const width = uMax * FACE + (sideLip ? LIP : 0);
    const height = vMax * FACE + LIP;
    const pixels = new Uint8ClampedArray(width * height * 4);

    const at = (u: number, v: number, d: number): number => {
        const cell = viewCell(volume.sizeX, volume.sizeZ, facing, u, v, d);
        return volume.get(cell.x, cell.y, cell.z);
    };

    for (let d = 0; d < dMax; d++) {
        for (let v = 0; v < vMax; v++) {
            for (let u = 0; u < uMax; u++) {
                const colorIndex = at(u, v, d);
                if (!colorIndex) {
                    continue;
                }
                const color = PALETTE[colorIndex] ?? PALETTE[ID.cream];
                const sx = u * FACE;
                const sy = (vMax - 1 - v) * FACE + LIP;
                if (v + 1 >= vMax || !at(u, v + 1, d)) {
                    fillRect(pixels, width, height, sx, sy - LIP, FACE, LIP, mix(color, LIGHT, 0.28));
                }
                if (sideLip && (u + 1 >= uMax || !at(u + 1, v, d))) {
                    fillRect(pixels, width, height, sx + FACE, sy, LIP, FACE, mix(color, SHADOW, 0.28));
                }
                fillFront(pixels, width, height, sx, sy, color);
            }
        }
    }

    return { width, height, pixels };
}

export function fillRect(
    pixels: Uint8ClampedArray,
    width: number,
    height: number,
    x: number,
    y: number,
    rectWidth: number,
    rectHeight: number,
    color: RGB,
): void {
    for (let row = 0; row < rectHeight; row++) {
        for (let col = 0; col < rectWidth; col++) {
            plot(pixels, width, height, x + col, y + row, color);
        }
    }
}

function fillFront(
    pixels: Uint8ClampedArray,
    width: number,
    height: number,
    x: number,
    y: number,
    color: RGB,
): void {
    const seam = mix(color, SHADOW, 0.18);
    for (let row = 0; row < FACE; row++) {
        for (let col = 0; col < FACE; col++) {
            const onSeam = col === 0 || row === FACE - 1;
            plot(pixels, width, height, x + col, y + row, onSeam ? seam : color);
        }
    }
}

function plot(pixels: Uint8ClampedArray, width: number, height: number, x: number, y: number, color: RGB): void {
    if (x < 0 || y < 0 || x >= width || y >= height) {
        return;
    }
    const index = (y * width + x) * 4;
    pixels[index] = color[0];
    pixels[index + 1] = color[1];
    pixels[index + 2] = color[2];
    pixels[index + 3] = 255;
}

export function blit(dest: TrixelSprite, source: TrixelSprite, dx: number, dy: number): void {
    for (let y = 0; y < source.height; y++) {
        for (let x = 0; x < source.width; x++) {
            const sourceIndex = (y * source.width + x) * 4;
            if (source.pixels[sourceIndex + 3] === 0) {
                continue;
            }
            const tx = dx + x;
            const ty = dy + y;
            if (tx < 0 || ty < 0 || tx >= dest.width || ty >= dest.height) {
                continue;
            }
            const destIndex = (ty * dest.width + tx) * 4;
            dest.pixels[destIndex] = source.pixels[sourceIndex];
            dest.pixels[destIndex + 1] = source.pixels[sourceIndex + 1];
            dest.pixels[destIndex + 2] = source.pixels[sourceIndex + 2];
            dest.pixels[destIndex + 3] = 255;
        }
    }
}
