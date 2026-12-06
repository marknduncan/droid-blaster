import Phaser from 'phaser';
import { layoutText } from './font';
import { spriteToCanvas } from './bake';
import { COLOR, RGB } from './palette';

/** HUD text drawn with the same chunky pixels as the trixels. */
export class PixelLabel {
    readonly image: Phaser.GameObjects.Image;
    private readonly scene: Phaser.Scene;
    private readonly scale: number;
    private readonly color: RGB;

    constructor(scene: Phaser.Scene, x: number, y: number, text: string, scale = 2, color: RGB = COLOR.cream) {
        this.scene = scene;
        this.scale = scale;
        this.color = color;
        const key = this.keyFor(text);
        this.paint(text, key);
        this.image = scene.add.image(x, y, key).setOrigin(0, 0).setDepth(200).setScrollFactor(0);
    }

    setText(text: string): void {
        const key = this.keyFor(text);
        this.paint(text, key);
        this.image.setTexture(key);
    }

    setVisible(visible: boolean): this {
        this.image.setVisible(visible);
        return this;
    }

    private keyFor(text: string): string {
        const paint = this.color.join(',');
        return `px:${this.scale}:${paint}:${text}`;
    }

    private paint(text: string, key: string): void {
        if (this.scene.textures.exists(key)) {
            return;
        }
        const texture = this.scene.textures.addCanvas(key, spriteToCanvas(layoutText(text, this.scale, this.color)));
        texture?.setFilter(Phaser.Textures.FilterMode.NEAREST);
    }
}
