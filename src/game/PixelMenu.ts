import Phaser from 'phaser';
import { PixelLabel } from './Trixels/label';
import { COLOR } from './Trixels/palette';

export type MenuItem = {
  id: string;
  text: () => string;
  activate: () => void;
  adjust?: (direction: -1 | 1) => void;
};

export class PixelMenu {
  private readonly labels: PixelLabel[] = [];
  private readonly hits: Phaser.GameObjects.Zone[] = [];
  private readonly cursor: PixelLabel;
  private index = 0;
  private visible = true;

  constructor(
    private readonly scene: Phaser.Scene,
    private x: number,
    private y: number,
    private items: MenuItem[],
    private readonly scale = 2,
    private readonly row = 36,
  ) {
    this.cursor = new PixelLabel(scene, x - 48, y, '>', scale, COLOR.gold);
    this.cursor.image.setOrigin(1, 0.5);
    this.rebuild();
  }

  setPosition(x: number, y: number): void {
    this.x = x;
    this.y = y;
    this.rebuild();
  }

  setItems(items: MenuItem[], keepIndex = false): void {
    const prev = this.index;
    this.items = items;
    this.index = keepIndex ? Math.min(prev, Math.max(0, items.length - 1)) : 0;
    this.rebuild();
  }

  selectedId(): string {
    return this.items[this.index]?.id ?? '';
  }

  setVisible(visible: boolean): void {
    this.visible = visible;
    this.cursor.setVisible(visible);
    this.labels.forEach((label) => label.setVisible(visible));
    this.hits.forEach((hit) => {
      hit.setVisible(visible);
      hit.setActive(visible);
      if (visible) {
        hit.setInteractive();
      } else {
        hit.disableInteractive();
      }
    });
    if (visible) {
      this.refresh();
    }
  }

  isVisible(): boolean {
    return this.visible;
  }

  handleKey(event: KeyboardEvent): boolean {
    const action = actionFromEvent(event);
    return action ? this.handleAction(action) : false;
  }

  handleAction(action: 'up' | 'down' | 'left' | 'right' | 'ok'): boolean {
    if (!this.visible) {
      return false;
    }
    if (action === 'up') {
      this.move(-1);
      return true;
    }
    if (action === 'down') {
      this.move(1);
      return true;
    }
    if (action === 'left') {
      this.items[this.index]?.adjust?.(-1);
      this.refresh();
      return Boolean(this.items[this.index]?.adjust);
    }
    if (action === 'right') {
      this.items[this.index]?.adjust?.(1);
      this.refresh();
      return Boolean(this.items[this.index]?.adjust);
    }
    this.items[this.index]?.activate();
    this.refresh();
    return true;
  }

  refresh(): void {
    this.items.forEach((item, index) => {
      this.labels[index]?.setText(item.text());
    });
    this.placeCursor();
  }

  private move(delta: number): void {
    const count = this.items.length;
    this.index = (this.index + delta + count) % count;
    this.placeCursor();
  }

  private rebuild(): void {
    this.labels.forEach((label) => label.image.destroy());
    this.hits.forEach((hit) => hit.destroy());
    this.labels.length = 0;
    this.hits.length = 0;
    this.items.forEach((item, index) => {
      const y = this.y + index * this.row;
      const label = new PixelLabel(this.scene, this.x, y, item.text(), this.scale);
      label.image.setOrigin(0, 0.5);
      this.labels.push(label);
      const hit = this.scene.add
        .zone(this.x - 56, y, 420, this.row)
        .setOrigin(0, 0.5)
        .setDepth(201);
      hit.setInteractive();
      hit.on('pointerup', () => {
        if (!this.visible) {
          return;
        }
        this.index = index;
        this.placeCursor();
        item.activate();
        this.refresh();
      });
      this.hits.push(hit);
    });
    this.placeCursor();
    this.setVisible(this.visible);
  }

  private placeCursor(): void {
    const y = this.y + this.index * this.row;
    this.cursor.image.setPosition(this.x - 16, y);
  }
}

function actionFromEvent(event: KeyboardEvent): 'up' | 'down' | 'left' | 'right' | 'ok' | null {
  const code = event.code || event.key;
  if (code === 'ArrowUp' || code === 'Up' || code === 'KeyW' || event.keyCode === 38) {
    return 'up';
  }
  if (code === 'ArrowDown' || code === 'Down' || code === 'KeyS' || event.keyCode === 40) {
    return 'down';
  }
  if (code === 'ArrowLeft' || code === 'Left' || code === 'KeyA' || event.keyCode === 37) {
    return 'left';
  }
  if (code === 'ArrowRight' || code === 'Right' || code === 'KeyD' || event.keyCode === 39) {
    return 'right';
  }
  if (code === 'Enter' || code === 'Space' || code === ' ' || event.keyCode === 13 || event.keyCode === 32) {
    return 'ok';
  }
  return null;
}
