/**
 * A block of trixels. Each cell is a palette index. Zero is empty.
 * x points to the ship's nose, y is up, and z points toward the east camera.
 */
export class TrixelVolume {
    readonly cells: Uint16Array;

    constructor(
        readonly sizeX: number,
        readonly sizeY: number,
        readonly sizeZ: number,
    ) {
        this.cells = new Uint16Array(sizeX * sizeY * sizeZ);
    }

    private index(x: number, y: number, z: number): number {
        return x + this.sizeX * (y + this.sizeY * z);
    }

    contains(x: number, y: number, z: number): boolean {
        return x >= 0 && y >= 0 && z >= 0 && x < this.sizeX && y < this.sizeY && z < this.sizeZ;
    }

    get(x: number, y: number, z: number): number {
        if (!this.contains(x, y, z)) {
            return 0;
        }
        return this.cells[this.index(x, y, z)];
    }

    set(x: number, y: number, z: number, color: number): void {
        if (!this.contains(x, y, z)) {
            return;
        }
        this.cells[this.index(x, y, z)] = color;
    }

    fill(x: number, y: number, z: number, width: number, height: number, depth: number, color: number): void {
        for (let iz = z; iz < z + depth; iz++) {
            for (let iy = y; iy < y + height; iy++) {
                for (let ix = x; ix < x + width; ix++) {
                    this.set(ix, iy, iz, color);
                }
            }
        }
    }
}
