export type RGB = readonly [number, number, number];

/** Mix target for cube tops. Stay close to cream so highlights do not invent a new hue. */
export const LIGHT: RGB = [236, 228, 214];

/** Mix target for cube sides. Stay close to ink so shadows stay in the same paint. */
export const SHADOW: RGB = [16, 12, 24];

/** Eight paints. Lighting adds shade; models should not add more hues. */
export const COLOR = {
    hull: [196, 64, 64],
    glass: [72, 112, 196],
    gold: [220, 168, 64],
    cream: [236, 228, 214],
    metal: [48, 44, 64],
    ink: [16, 12, 24],
    sky: [16, 12, 28],
} as const;

export type ColorName = keyof typeof COLOR;

const NAMES = Object.keys(COLOR) as ColorName[];

export const PALETTE: RGB[] = [
    [0, 0, 0],
    ...NAMES.map((name) => {
        const color = COLOR[name];
        return [color[0], color[1], color[2]] as RGB;
    }),
];

const ids = {} as { [K in ColorName]: number };
NAMES.forEach((name, index) => {
    ids[name] = index + 1;
});
export const ID = ids;

export function mix(from: RGB, to: RGB, amount: number): RGB {
    return [
        Math.round(from[0] + (to[0] - from[0]) * amount),
        Math.round(from[1] + (to[1] - from[1]) * amount),
        Math.round(from[2] + (to[2] - from[2]) * amount),
    ];
}

export function hex(color: RGB): string {
    return '#' + color.map((channel) => channel.toString(16).padStart(2, '0')).join('');
}

export const SKY_HEX = hex(COLOR.sky);
