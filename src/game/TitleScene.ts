import Phaser from 'phaser';
import { ensureGameSounds, playMusic, preloadGameAudio, unlockAudio } from './audio';
import { GAME_HINT, GAME_TITLE } from './brand';
import { captureMenuKeys } from './keys';
import { PixelMenu } from './PixelMenu';
import { applySound, cycleVolume, loadSettings, saveSettings, volumeLabel } from './settings';
import { SkyDressing } from './SkyDressing';
import { ensureTrixelTextures } from './Trixels/bake';
import { PixelLabel } from './Trixels/label';
import { SKY_HEX } from './Trixels/palette';
import { spinView } from './spinView';
import { nextFacing, prevFacing } from './Trixels/view';
import { currentFacing, setCurrentFacing } from './viewState';
import { HEADING_FOR, headingAngle, headingVec } from './layout';

export class TitleScene extends Phaser.Scene {
  private farTile!: Phaser.GameObjects.TileSprite;
  private spaceTile!: Phaser.GameObjects.TileSprite;
  private sky!: SkyDressing;
  private ship!: Phaser.GameObjects.Image;
  private thruster!: Phaser.GameObjects.Sprite;
  private mainMenu!: PixelMenu;
  private settingsMenu!: PixelMenu;
  private screen: 'main' | 'settings' = 'main';
  private turning = false;
  private bobTween?: Phaser.Tweens.Tween;

  constructor() {
    super('title');
  }

  preload() {
    preloadGameAudio(this);
  }

  create() {
    const { width, height } = this.scale;
    ensureTrixelTextures(this, 'east');
    ensureGameSounds(this);
    this.cameras.main.setBackgroundColor(SKY_HEX);
    this.farTile = this.add.tileSprite(width / 2, height / 2, width, height, 'space').setOrigin(0.5, 0.5).setDepth(0);
    this.spaceTile = this.add.tileSprite(width / 2, height / 2, width, height, 'space-near').setOrigin(0.5, 0.5).setDepth(1);
    this.sky = new SkyDressing(this);
    this.ensureThrust();

    this.ship = this.add.image(210, height / 2, 'ship').setDepth(6);
    this.thruster = this.add.sprite(this.ship.x, this.ship.y, 'thrusters').setDepth(5);
    this.faceShip();
    this.thruster.play('thrust', true);
    this.bobTween = this.tweens.add({
      targets: this.ship,
      y: this.ship.y + 12,
      duration: 1600,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.inOut',
    });

    const title = new PixelLabel(this, width / 2, 118, GAME_TITLE, 5);
    title.image.setOrigin(0.5, 0);
    const hint = new PixelLabel(this, width / 2, height - 64, GAME_HINT, 2);
    hint.image.setOrigin(0.5, 0);

    this.mainMenu = new PixelMenu(this, width / 2 - 70, 310, [
      { id: 'play', text: () => 'PLAY', activate: () => this.startPlay() },
      { id: 'settings', text: () => 'SETTINGS', activate: () => this.showSettings() },
    ]);
    this.settingsMenu = new PixelMenu(this, width / 2 - 110, 300, this.settingsItems());
    this.settingsMenu.setVisible(false);

    captureMenuKeys(this);
    this.input.keyboard?.on('keydown', this.onKey, this);
    this.input.once('pointerdown', () => unlockAudio(this));
    this.input.keyboard?.once('keydown', () => unlockAudio(this));
    playMusic(this);
  }

  update() {
    const forward = headingVec(HEADING_FOR[currentFacing()]);
    const dist = Math.round((this.ship.width + this.thruster.width) / 2 - 16);
    this.thruster.setPosition(this.ship.x - forward.x * dist, this.ship.y - forward.y * dist);
    if (this.turning) {
      return;
    }
    this.farTile.tilePositionX += forward.x;
    this.farTile.tilePositionY += forward.y;
    this.spaceTile.tilePositionX += forward.x * 5;
    this.spaceTile.tilePositionY += forward.y * 5;
    this.sky.update(this.time.now, this.game.loop.delta);
  }

  private onKey(event: KeyboardEvent) {
    unlockAudio(this);
    if (event.code === 'Escape' && this.screen === 'settings') {
      this.showMain();
      return;
    }
    if (this.screen === 'main' && !this.turning) {
      if (event.code === 'KeyA' || event.key === 'a' || event.key === 'A') {
        this.turnView(-1);
        return;
      }
      if (event.code === 'KeyD' || event.key === 'd' || event.key === 'D') {
        this.turnView(1);
        return;
      }
    }
    const menu = this.screen === 'main' ? this.mainMenu : this.settingsMenu;
    menu.handleKey(event);
  }

  private turnView(direction: -1 | 1) {
    if (this.turning || this.screen !== 'main') {
      return;
    }
    this.turning = true;
    this.bobTween?.pause();
    const next = direction > 0 ? nextFacing(currentFacing()) : prevFacing(currentFacing());
    spinView(
      this,
      this.worldSpinTargets(),
      () => {
        setCurrentFacing(next);
        this.faceShip();
      },
      () => {
        this.worldSpinTargets().forEach((target) => target.setScale(1, 1));
        this.turning = false;
        this.bobTween?.resume();
      },
    );
  }

  private worldSpinTargets() {
    return [this.farTile, this.spaceTile, this.ship, this.thruster] as Array<
      Phaser.GameObjects.GameObject & Phaser.GameObjects.Components.Transform
    >;
  }

  private faceShip() {
    const angle = headingAngle(HEADING_FOR[currentFacing()]);
    this.ship.setAngle(angle);
    this.thruster.setAngle(angle);
  }

  private startPlay() {
    if (this.turning) {
      return;
    }
    unlockAudio(this);
    this.scene.start('play');
  }

  private showSettings() {
    this.screen = 'settings';
    this.mainMenu.setVisible(false);
    this.settingsMenu.setItems(this.settingsItems());
    this.settingsMenu.setVisible(true);
  }

  private showMain() {
    this.screen = 'main';
    this.settingsMenu.setVisible(false);
    this.mainMenu.setVisible(true);
  }

  private settingsItems() {
    return [
      {
        id: 'music',
        text: () => `MUSIC  ${volumeLabel(loadSettings().music)}`,
        activate: () => this.nudge('music', 1),
        adjust: (direction: -1 | 1) => this.nudge('music', direction),
      },
      {
        id: 'sfx',
        text: () => `SOUND  ${volumeLabel(loadSettings().sfx)}`,
        activate: () => this.nudge('sfx', 1),
        adjust: (direction: -1 | 1) => this.nudge('sfx', direction),
      },
      { id: 'back', text: () => 'BACK', activate: () => this.showMain() },
    ];
  }

  private nudge(bus: 'music' | 'sfx', direction: -1 | 1) {
    const current = loadSettings();
    const next = saveSettings({
      ...current,
      [bus]: cycleVolume(current[bus], direction),
    });
    applySound(this.sound);
    if (bus === 'sfx' && next.sfx > 0) {
      this.sound.get('laser')?.play();
    }
  }

  private ensureThrust() {
    if (this.anims.exists('thrust')) {
      return;
    }
    this.anims.create({
      key: 'thrust',
      frames: this.anims.generateFrameNumbers('thrusters', { start: 0, end: 3 }),
      frameRate: 10,
      repeat: -1,
    });
  }
}
