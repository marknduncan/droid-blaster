import Phaser from 'phaser';
import { PixelMenu } from './PixelMenu';
import { SOURCES, type StoryPage, wrapStory } from './story';
import { PixelLabel } from './Trixels/label';
import { COLOR } from './Trixels/palette';

/** A reader for one voice at a time. No timers: the player sets the pace. */
export class StoryView {
  private readonly plate: Phaser.GameObjects.Graphics;
  private readonly portrait: Phaser.GameObjects.Image;
  private readonly title: PixelLabel;
  private readonly count: PixelLabel;
  private readonly speaker: PixelLabel;
  private readonly rows: PixelLabel[];
  private readonly menu: PixelMenu;
  private readonly back: PixelLabel;
  private readonly backHit: Phaser.GameObjects.Zone;
  private layout = { width: 1200, height: 600 };

  constructor(private readonly scene: Phaser.Scene, private readonly previous: () => void) {
    this.plate = scene.add.graphics().setScrollFactor(0).setDepth(200);
    this.title = new PixelLabel(scene, 112, 97, ' ', 4);
    this.count = new PixelLabel(scene, 1088, 114, ' ', 2, COLOR.gold);
    this.count.image.setOrigin(1, 0.5);
    this.speaker = new PixelLabel(scene, 0, 203, ' ', 2, COLOR.gold);
    this.rows = Array.from({ length: 5 }, (_, i) => new PixelLabel(scene, 0, 249 + i * 33, ' ', 3));
    this.portrait = scene.add.image(220, 286, 'portrait-ren').setScrollFactor(0).setDepth(202);
    this.menu = new PixelMenu(scene, 810, 459, [], 2, 45);
    this.back = new PixelLabel(scene, 112, 459, '< BACK', 2);
    this.back.image.setOrigin(0, 0.5);
    this.backHit = scene.add.zone(182, 459, 175, 45).setScrollFactor(0).setDepth(201);
    this.backHit.setInteractive().on('pointerup', previous);
    this.relayout();
    this.hide();
  }

  relayout() {
    const { width, height } = this.scene.scale;
    this.layout = { width, height };
    const padX = Math.round(width * 0.093);
    const padY = Math.round(height * 0.107);
    const innerW = width - padX * 2;
    const innerH = height - padY * 2;
    this.plate.clear();
    this.plate.fillStyle(0x100c18).fillRect(0, 0, width, height);
    this.plate.fillStyle(0x1e1b2b).fillRect(padX, padY, innerW, innerH);
    const ruleY1 = Math.round(height * 0.252);
    const ruleY2 = Math.round(height * 0.703);
    const ruleX = Math.round(width * 0.093);
    const ruleW = Math.round(width * 0.813);
    this.plate.fillStyle(0x302c40).fillRect(ruleX, ruleY1, ruleW, 3).fillRect(ruleX, ruleY2, ruleW, 3);
    this.plate.fillStyle(0xdca840).fillRect(ruleX, ruleY1, 40, 3);
    this.title.image.setPosition(ruleX, Math.round(height * 0.162));
    this.count.image.setPosition(width - ruleX, Math.round(height * 0.19));
    this.portrait.setPosition(Math.round(width * 0.183), Math.round(height * 0.477));
    this.menu.setPosition(Math.round(width * 0.675), Math.round(height * 0.765));
    this.back.image.setPosition(ruleX, Math.round(height * 0.765));
    this.backHit.setPosition(ruleX + 70, Math.round(height * 0.765));
  }

  show(title: string, pages: StoryPage[], index: number, done: string, advance: () => void, archive?: () => void) {
    const page = pages[index];
    const source = SOURCES[page.source];
    this.relayout();
    this.plate.setVisible(true);
    this.title.setText(title);
    this.title.setVisible(true);
    this.count.setText(`${index + 1} OF ${pages.length}`);
    this.count.setVisible(true);
    this.portrait.setVisible(source.portrait !== null);
    if (source.portrait) {
      this.portrait.setTexture(`portrait-${source.portrait}`);
      const face = Math.min(this.layout.width, this.layout.height) * 0.148;
      this.portrait.setScale(Math.min(face / this.portrait.width, face / this.portrait.height));
    }

    const x = source.portrait ? Math.round(this.layout.width * 0.292) : Math.round(this.layout.width * 0.093);
    this.speaker.image.x = x;
    this.speaker.image.y = Math.round(this.layout.height * 0.338);
    this.speaker.setText(source.name);
    this.speaker.setVisible(true);
    const lines = wrapStory(page);
    this.rows.forEach((row, i) => {
      row.setVisible(i < lines.length);
      if (i < lines.length) {
        row.image.x = x;
        row.image.y = Math.round(this.layout.height * 0.415) + i * Math.round(this.layout.height * 0.055);
        row.setText(lines[i]);
      }
    });
    const items = [{ id: 'advance', text: () => index + 1 === pages.length ? done : 'NEXT', activate: advance }];
    if (archive) items.push({ id: 'data', text: () => 'DATA', activate: archive });
    this.menu.setItems(items);
    this.menu.setVisible(true);
    this.back.setVisible(index > 0);
    if (index > 0) this.backHit.setInteractive();
    else this.backHit.disableInteractive();
  }

  handleKey(event: KeyboardEvent) {
    if (event.code === 'ArrowLeft') this.previous();
    else this.menu.handleKey(event);
  }

  hide() {
    this.plate.setVisible(false);
    this.portrait.setVisible(false);
    for (const label of [this.title, this.count, this.speaker, this.back, ...this.rows]) label.setVisible(false);
    this.backHit.disableInteractive();
    this.menu.setVisible(false);
  }
}
