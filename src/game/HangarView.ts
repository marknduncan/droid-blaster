import Phaser from 'phaser';
import { HULL_IDS, HullId, hullSpec, Loadout } from './loadout';
import { MenuItem, PixelMenu } from './PixelMenu';
import { PixelLabel } from './Trixels/label';
import { COLOR } from './Trixels/palette';

export const HANGAR_TABS = ['fly', 'hull', 'gear', 'wing'] as const;
export type HangarTab = (typeof HANGAR_TABS)[number];

const TAB_LABEL: Record<HangarTab, string> = {
  fly: 'FLY',
  hull: 'HULL',
  gear: 'GEAR',
  wing: 'WING',
};

const TAB_FRAC = [0.183, 0.35, 0.517, 0.683];

export type HangarPreview = {
  hull: HullId;
  wings: boolean[];
};

type HangarSource = {
  itemsFor: (tab: HangarTab) => MenuItem[];
  gold: () => number;
  preview: (tab: HangarTab, itemId: string) => HangarPreview;
  blurb: (tab: HangarTab, itemId: string) => string;
};

export class HangarView {
  tab: HangarTab = 'fly';
  private readonly gold: PixelLabel;
  private readonly hint: PixelLabel;
  private readonly blurb: PixelLabel;
  private readonly bay: PixelLabel;
  private readonly tabLabels: PixelLabel[] = [];
  private readonly tabHits: Phaser.GameObjects.Zone[] = [];
  private readonly menu: PixelMenu;
  private readonly previewShip: Phaser.GameObjects.Image;
  private readonly previewThruster: Phaser.GameObjects.Sprite;
  private readonly previewWings: Phaser.GameObjects.Sprite[];
  private visible = false;

  constructor(private readonly scene: Phaser.Scene, private readonly source: HangarSource) {
    const { width, height } = scene.scale;
    this.gold = new PixelLabel(scene, width / 2, Math.round(height * 0.18), 'GOLD 0', 2, COLOR.gold);
    this.gold.image.setOrigin(0.5).setDepth(202);
    this.hint = new PixelLabel(scene, width / 2, Math.round(height * 0.753), 'USE LEFT AND RIGHT TO SWITCH BETWEEN BAYS.', 2);
    this.hint.image.setOrigin(0.5).setDepth(202);
    this.blurb = new PixelLabel(scene, Math.round(width * 0.133), Math.round(height * 0.687), 'LAUNCH THIS WORLD.', 2);
    this.blurb.image.setOrigin(0, 0.5).setDepth(202);
    this.bay = new PixelLabel(scene, Math.round(width * 0.8), Math.round(height * 0.417), 'KEEL', 2, COLOR.gold);
    this.bay.image.setOrigin(0.5).setDepth(202);

    HANGAR_TABS.forEach((tab, index) => {
      const x = Math.round(width * TAB_FRAC[index]);
      const y = Math.round(height * 0.28);
      const label = new PixelLabel(scene, x, y, TAB_LABEL[tab], 3);
      label.image.setOrigin(0.5).setDepth(202);
      this.tabLabels.push(label);
      const hit = scene.add.zone(x, y, Math.round(width * 0.133), 40).setDepth(203);
      hit.setInteractive();
      hit.on('pointerup', () => {
        if (!this.visible) {
          return;
        }
        this.setTab(tab);
      });
      this.tabHits.push(hit);
    });

    this.menu = new PixelMenu(scene, Math.round(width * 0.133), Math.round(height * 0.367), source.itemsFor('fly'), 2, 32);
    this.previewShip = scene.add.image(Math.round(width * 0.8), Math.round(height * 0.567), 'ship-keel').setDepth(204).setScrollFactor(0);
    this.previewThruster = scene.add.sprite(Math.round(width * 0.733), Math.round(height * 0.567), 'thrusters').setDepth(203).setScrollFactor(0);
    this.previewWings = [0, 1].map((slot) => {
      const side = slot === 0 ? -56 : 56;
      return scene.add.sprite(Math.round(width * 0.8), Math.round(height * 0.567) + side, 'wing').setDepth(204).setScrollFactor(0).setVisible(false);
    });
    this.relayout();
    this.setVisible(false);
  }

  relayout(): void {
    const { width, height } = this.scene.scale;
    this.gold.image.setPosition(width / 2, Math.round(height * 0.18));
    this.hint.image.setPosition(width / 2, Math.round(height * 0.753));
    this.blurb.image.setPosition(Math.round(width * 0.133), Math.round(height * 0.687));
    this.bay.image.setPosition(Math.round(width * 0.8), Math.round(height * 0.417));
    this.menu.setPosition(Math.round(width * 0.133), Math.round(height * 0.367));
    const previewX = Math.round(width * 0.8);
    const previewY = Math.round(height * 0.567);
    this.previewShip.setPosition(previewX, previewY);
    this.previewWings.forEach((wing, slot) => {
      const side = slot === 0 ? -56 : 56;
      wing.setPosition(previewX, previewY + side);
    });
    HANGAR_TABS.forEach((_, index) => {
      const x = Math.round(width * TAB_FRAC[index]);
      const y = Math.round(height * 0.28);
      this.tabLabels[index].image.setPosition(x, y);
      this.tabHits[index].setPosition(x, y).setSize(Math.round(width * 0.133), 40);
    });
    if (this.visible) {
      this.syncPreview();
    }
  }

  setVisible(visible: boolean): void {
    this.visible = visible;
    this.gold.setVisible(visible);
    this.hint.setVisible(visible);
    this.blurb.setVisible(visible);
    this.bay.setVisible(visible);
    this.tabLabels.forEach((label) => label.setVisible(visible));
    this.tabHits.forEach((hit) => {
      hit.setVisible(visible);
      hit.setActive(visible);
      if (visible) {
        hit.setInteractive();
      } else {
        hit.disableInteractive();
      }
    });
    this.menu.setVisible(visible);
    this.previewShip.setVisible(visible);
    this.previewThruster.setVisible(visible);
    if (visible) {
      this.previewThruster.play('thrust', true);
      this.refresh();
    } else {
      this.previewThruster.anims.stop();
      this.hidePreviewWings();
    }
  }

  /** Call from play when the hangar is not open — preview drones must never ride into a wave. */
  ensurePreviewHidden(): void {
    if (this.visible) {
      return;
    }
    this.hidePreviewWings();
  }

  isVisible(): boolean {
    return this.visible;
  }

  setTab(tab: HangarTab): void {
    this.tab = tab;
    this.menu.setItems(this.source.itemsFor(tab));
    this.refresh();
  }

  refresh(): void {
    if (!this.visible) {
      return;
    }
    this.gold.setText(`GOLD ${this.source.gold()}`);
    this.menu.setItems(this.source.itemsFor(this.tab), true);
    this.paintTabs();
    this.syncPreview();
    this.syncBlurb();
  }

  handleKey(event: KeyboardEvent): boolean {
    if (!this.visible) {
      return false;
    }
    const action = actionFromEvent(event);
    if (!action) {
      return false;
    }
    if (action === 'left' || action === 'right') {
      const delta = action === 'right' ? 1 : -1;
      const index = (HANGAR_TABS.indexOf(this.tab) + delta + HANGAR_TABS.length) % HANGAR_TABS.length;
      this.setTab(HANGAR_TABS[index]);
      return true;
    }
    const handled = this.menu.handleAction(action);
    this.syncPreview();
    this.syncBlurb();
    return handled;
  }

  private paintTabs(): void {
    this.tabLabels.forEach((label, index) => {
      const tab = HANGAR_TABS[index];
      const on = tab === this.tab;
      label.image.setAlpha(on ? 1 : 0.45);
    });
  }

  private syncPreview(): void {
    if (!this.visible) {
      this.hidePreviewWings();
      return;
    }
    const preview = this.source.preview(this.tab, this.menu.selectedId());
    const spec = hullSpec(preview.hull);
    this.previewShip.setTexture(spec.texture);
    this.bay.setText(spec.name);
    const nose = Math.round(this.previewShip.width * 0.42);
    this.previewThruster.setPosition(this.previewShip.x - nose - 10, this.previewShip.y);
    this.previewWings.forEach((wing, slot) => {
      const owned = preview.wings[slot] ?? false;
      wing.setPosition(this.previewShip.x - 12, this.previewShip.y + (slot === 0 ? -56 : 56));
      if (owned) {
        wing.setActive(true);
        wing.setVisible(true);
        wing.play('wing', true);
      } else {
        this.parkPreviewWing(wing);
      }
    });
  }

  private hidePreviewWings(): void {
    this.previewWings.forEach((wing) => this.parkPreviewWing(wing));
  }

  private parkPreviewWing(wing: Phaser.GameObjects.Sprite): void {
    wing.anims.stop();
    wing.setVisible(false);
    wing.setActive(false);
    // Park off-camera so a missed hide cannot look like a live flank drone.
    wing.setPosition(-120, -120);
  }

  private syncBlurb(): void {
    this.blurb.setText(this.source.blurb(this.tab, this.menu.selectedId()));
  }
}

export function hangarPreviewFromLoadout(loadout: Loadout, _tab: HangarTab, itemId: string): HangarPreview {
  let hull = loadout.hull;
  if (itemId.startsWith('hull-')) {
    const id = itemId.slice(5) as HullId;
    if ((HULL_IDS as readonly string[]).includes(id)) {
      hull = id;
    }
  }
  // Only fitted wings appear on the preview. Unowned slots stay empty so the
  // hangar never flashes ghost drones that look like live companions.
  const wings = loadout.wings.map((wing) => wing.owned);
  return { hull, wings };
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
