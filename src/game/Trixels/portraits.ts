import { COLOR, mix, type RGB } from './palette';
import { fillRect, type TrixelSprite } from './rasterizer';
import { CAST_PORTRAITS } from './castPortraits';
import { REN_PORTRAIT } from './renPortrait';

/**
 * Comms portraits on a common 96-pixel canvas. Faces share Ren's fidelity;
 * archive seals stay emblematic; unknown remains available if needed.
 */
export const PORTRAIT_IDS = [
    'ren', 'pilot', 'port', 'skipper', 'dispatcher', 'steward',
    'mechanic', 'operator', 'clerk', 'archive', 'sales', 'ren-recording', 'unknown',
] as const;
export type PortraitId = (typeof PORTRAIT_IDS)[number];

const PORTRAIT_SIZE = 96;

type PortraitPlate = { cellSize: number; colors: Record<string, RGB>; rows: readonly string[] | string[] };

const plates: Record<Exclude<PortraitId, 'ren-recording'>, PortraitPlate> = {
    ren: REN_PORTRAIT,
    ...CAST_PORTRAITS,
};

export function buildPortrait(id: PortraitId): TrixelSprite {
    // Past Ren uses the blue recording plate. Present Ren uses full color.
    const plateId = id === 'ren-recording' ? 'ren' : id;
    const { colors, rows, cellSize } = plates[plateId];
    const inks: Record<string, RGB> = { ...colors };
    if (id === 'ren-recording') {
        // The archive monitor reproduces Ren's face in blue phosphor.
        const { ink, glass, cream } = COLOR;
        for (const [mark, [r, g, b]] of Object.entries(colors)) {
            const light = (r * 0.30 + g * 0.59 + b * 0.11) / 255;
            inks[mark] = light < 0.44 ? mix(ink, glass, light / 0.44)
                : mix(glass, cream, (light - 0.44) / 0.56);
        }
    }
    const size = PORTRAIT_SIZE;
    const pixels = new Uint8ClampedArray(size * size * 4);
    rows.forEach((row, y) => {
        [...row].forEach((mark, x) => {
            if (mark !== '.') {
                fillRect(pixels, size, size, x * cellSize, y * cellSize, cellSize, cellSize, inks[mark]);
            }
        });
    });
    return { width: size, height: size, pixels };
}
