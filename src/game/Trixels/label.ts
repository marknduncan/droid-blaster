import Phaser from 'phaser';
import { layoutText } from './font';
import { spriteToCanvas } from './bake';
import { COLOR, RGB } from './palette';

/** HUD text drawn with the same chunky pixels as the trixels. */
export class PixelLabel {
    readonly image: Phaser.GameObjects.Image;
    private readonly scale: number;
    private readonly color: RGB;

    constructor(scene: Phaser.Scene, x: number, y: number, text: string, scale = 2, color: RGB = COLOR.cream) {
        this.scale = scale;
        this.color = color;
        const key = this.keyFor(text);
        this.paint(scene, text, key);
        this.image = scene.add.image(x, y, key).setOrigin(0, 0).setDepth(200).setScrollFactor(0);
    }

    setText(text: string): void {
        const key = this.keyFor(text);
        this.paint(this.image.scene, text, key);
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

    private paint(scene: Phaser.Scene, text: string, key: string): void {
        if (scene.textures.exists(key)) {
            return;
        }
        const texture = scene.textures.addCanvas(key, spriteToCanvas(layoutText(text, this.scale, this.color)));
        texture?.setFilter(Phaser.Textures.FilterMode.NEAREST);
    }
}
