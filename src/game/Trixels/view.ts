import { TrixelVolume } from './volume';

/**
 * The four orthographic faces around the vertical axis.
 * East is the side-scroller: the nose points to the right of the screen.
 * A clockwise turn visits them in this order, the same way FEZ turns a room.
 */
export const TRIXEL_FACINGS = ['east', 'south', 'west', 'north'] as const;

export type TrixelFacing = typeof TRIXEL_FACINGS[number];

export function nextFacing(facing: TrixelFacing): TrixelFacing {
    const index = TRIXEL_FACINGS.indexOf(facing);
    return TRIXEL_FACINGS[(index + 1) % TRIXEL_FACINGS.length];
}

export function prevFacing(facing: TrixelFacing): TrixelFacing {
    const index = TRIXEL_FACINGS.indexOf(facing);
    return TRIXEL_FACINGS[(index + TRIXEL_FACINGS.length - 1) % TRIXEL_FACINGS.length];
}

export function viewExtents(volume: TrixelVolume, facing: TrixelFacing): { uMax: number; vMax: number; dMax: number } {
    if (facing === 'east' || facing === 'west') {
        return { uMax: volume.sizeX, vMax: volume.sizeY, dMax: volume.sizeZ };
    }
    return { uMax: volume.sizeZ, vMax: volume.sizeY, dMax: volume.sizeX };
}

/** Map a view-space cell back to volume coordinates. u is screen-right, v is up, d is toward the camera. */
export function viewCell(
    sizeX: number,
    sizeZ: number,
    facing: TrixelFacing,
    u: number,
    v: number,
    d: number,
): { x: number; y: number; z: number } {
    switch (facing) {
        case 'east':
            return { x: u, y: v, z: d };
        case 'south':
            return { x: d, y: v, z: sizeZ - 1 - u };
        case 'west':
            return { x: sizeX - 1 - u, y: v, z: sizeZ - 1 - d };
        case 'north':
            return { x: sizeX - 1 - d, y: v, z: u };
    }
}
