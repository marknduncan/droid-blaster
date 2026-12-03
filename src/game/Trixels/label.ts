import Phaser from 'phaser';
import { layoutText } from './font';
import { spriteToCanvas } from './bake';

/** HUD text drawn with the same chunky pixels as the trixels. */
export class PixelLabel {
    readonly image: Phaser.GameObjects.Image;
    private readonly scale: number;

    constructor(scene: Phaser.Scene, x: number, y: number, text: string, scale = 2) {
        this.scale = scale;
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
        return `px:${this.scale}:${text}`;
    }

    private paint(scene: Phaser.Scene, text: string, key: string): void {
        if (scene.textures.exists(key)) {
            return;
        }
        const texture = scene.textures.addCanvas(key, spriteToCanvas(layoutText(text, this.scale)));
        texture?.setFilter(Phaser.Textures.FilterMode.NEAREST);
    }
}
