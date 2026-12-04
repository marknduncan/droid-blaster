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

  constructor(scene: Phaser.Scene, private readonly previous: () => void) {
    this.plate = scene.add.graphics().setScrollFactor(0).setDepth(200);
    this.plate.fillStyle(0x100c18).fillRect(0, 0, 1200, 600);
    this.plate.fillStyle(0x1e1b2b).fillRect(74, 64, 1052, 474);
    this.plate.fillStyle(0x302c40).fillRect(112, 151, 976, 3).fillRect(112, 422, 976, 3);
    this.plate.fillStyle(0xdca840).fillRect(112, 151, 40, 3);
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
    this.hide();
  }

  show(title: string, pages: StoryPage[], index: number, done: string, advance: () => void, archive?: () => void) {
    const page = pages[index];
    const source = SOURCES[page.source];
    this.plate.setVisible(true);
    this.title.setText(title);
    this.title.setVisible(true);
    this.count.setText(`${index + 1} OF ${pages.length}`);
    this.count.setVisible(true);
    this.portrait.setVisible(source.portrait !== null);
    if (source.portrait) {
      this.portrait.setTexture(`portrait-${source.portrait}`);
      this.portrait.setScale(Math.min(178 / this.portrait.width, 178 / this.portrait.height));
    }

    const x = source.portrait ? 350 : 112;
    this.speaker.image.x = x;
    this.speaker.setText(source.name);
    this.speaker.setVisible(true);
    const lines = wrapStory(page);
    this.rows.forEach((row, i) => {
      row.setVisible(i < lines.length);
      if (i < lines.length) {
        row.image.x = x;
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
