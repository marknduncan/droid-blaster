export type RGB = readonly [number, number, number];

/** Mix target for cube tops. Warm, not pure white, so highlights stay in the same paint. */
export const LIGHT: RGB = [255, 244, 220];

/** Mix target for cube sides. Plum, so shadows stay warm instead of turning grey. */
export const SHADOW: RGB = [28, 16, 40];

export const COLOR = {
    hull: [214, 69, 69],
    hullDeep: [158, 42, 58],
    glass: [61, 94, 214],
    glassLite: [150, 186, 255],
    gold: [240, 193, 77],
    metal: [58, 49, 88],
    metalLite: [132, 122, 168],
    cream: [244, 230, 196],
    ink: [18, 10, 28],
    flameWhite: [255, 246, 232],
    flameGold: [255, 196, 90],
    flameOrange: [255, 122, 48],
    flameRed: [214, 48, 72],
    turret: [240, 140, 58],
    turretDeep: [186, 78, 32],
    turretBlue: [58, 82, 208],
    beacon: [255, 68, 96],
    stone: [122, 91, 88],
    stoneDeep: [72, 52, 68],
    stoneLite: [176, 138, 116],
    star: [246, 231, 193],
    starDim: [168, 148, 176],
    starTeal: [126, 208, 200],
    sky0: [20, 12, 32],
    sky1: [36, 22, 58],
    sky2: [58, 36, 84],
    sky3: [168, 96, 104],
    sky4: [92, 48, 72],
    sky5: [48, 26, 52],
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

export const SKY_HEX = hex(COLOR.sky0);
