import Phaser from 'phaser';
import { ensureGameSounds, playMusic, preloadGameAudio, unlockAudio } from './audio';
import { CREDITS_LINES, GAME_TITLE, HOW_TO_LINES } from './brand';
import { captureMenuKeys } from './keys';
import { PixelMenu } from './PixelMenu';
import { applySound, cycleVolume, loadSettings, saveSettings, volumeLabel } from './settings';
import { SkyDressing } from './SkyDressing';
import { ensureTrixelTextures } from './Trixels/bake';
import { PixelLabel } from './Trixels/label';
import { SKY_HEX } from './Trixels/palette';
import { spinView } from './spinView';
import { currentHeading, toggleHeading } from './viewState';
import { headingAngle, headingVec } from './layout';

export class TitleScene extends Phaser.Scene {
  private farTile!: Phaser.GameObjects.TileSprite;
  private spaceTile!: Phaser.GameObjects.TileSprite;
  private sky!: SkyDressing;
  private ship!: Phaser.GameObjects.Image;
  private thruster!: Phaser.GameObjects.Sprite;
  private mainMenu!: PixelMenu;
  private settingsMenu!: PixelMenu;
  private screen: 'main' | 'settings' | 'howto' | 'credits' = 'main';
  private howToLabels: PixelLabel[] = [];
  private creditLabels: PixelLabel[] = [];
  private howToMenu!: PixelMenu;
  private creditsMenu!: PixelMenu;
  private overlayTitle!: PixelLabel;
  private gameTitle!: PixelLabel;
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

    this.gameTitle = new PixelLabel(this, width / 2, 118, GAME_TITLE, 5);
    this.gameTitle.image.setOrigin(0.5, 0);
    this.overlayTitle = new PixelLabel(this, width / 2, 118, 'HOW TO', 4);
    this.overlayTitle.image.setOrigin(0.5, 0);
    this.overlayTitle.setVisible(false);

    this.mainMenu = new PixelMenu(this, width / 2 - 70, 292, [
      { id: 'play', text: () => 'PLAY', activate: () => this.startPlay() },
      { id: 'howto', text: () => 'HOW TO', activate: () => this.showHowTo() },
      { id: 'credits', text: () => 'CREDITS', activate: () => this.showCredits() },
      { id: 'settings', text: () => 'SETTINGS', activate: () => this.showSettings() },
    ]);
    this.settingsMenu = new PixelMenu(this, width / 2 - 110, 300, this.settingsItems());
    this.settingsMenu.setVisible(false);
    HOW_TO_LINES.forEach((line, index) => {
      const label = new PixelLabel(this, width / 2, 200 + index * 40, line, 2);
      label.image.setOrigin(0.5);
      label.setVisible(false);
      this.howToLabels.push(label);
    });
    CREDITS_LINES.forEach((line, index) => {
      const label = new PixelLabel(this, width / 2, 220 + index * 40, line, 2);
      label.image.setOrigin(0.5);
      label.setVisible(false);
      this.creditLabels.push(label);
    });
    this.howToMenu = new PixelMenu(this, width / 2 - 40, height - 88, [
      { id: 'back', text: () => 'BACK', activate: () => this.showMain() },
    ]);
    this.howToMenu.setVisible(false);
    this.creditsMenu = new PixelMenu(this, width / 2 - 40, height - 88, [
      { id: 'back', text: () => 'BACK', activate: () => this.showMain() },
    ]);
    this.creditsMenu.setVisible(false);

    captureMenuKeys(this);
    this.input.keyboard?.on('keydown', this.onKey, this);
    this.input.once('pointerdown', () => {
      unlockAudio(this);
      playMusic(this);
    });
    this.input.keyboard?.once('keydown', () => {
      unlockAudio(this);
      playMusic(this);
    });
    playMusic(this);
  }

  update() {
    const forward = headingVec(currentHeading());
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
    if (event.code === 'Escape' && this.screen !== 'main') {
      this.showMain();
      return;
    }
    if (this.screen === 'main' && !this.turning && (event.code === 'KeyA' || event.key === 'a' || event.key === 'A')) {
      this.turnView();
      return;
    }
    const menu =
      this.screen === 'main'
        ? this.mainMenu
        : this.screen === 'settings'
          ? this.settingsMenu
          : this.screen === 'credits'
            ? this.creditsMenu
            : this.howToMenu;
    menu.handleKey(event);
  }

  private turnView() {
    if (this.turning || this.screen !== 'main') {
      return;
    }
    this.turning = true;
    this.bobTween?.pause();
    spinView(
      this,
      this.worldSpinTargets(),
      () => {
        toggleHeading();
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
    const angle = headingAngle(currentHeading());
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
    this.hidePages();
    this.gameTitle.setVisible(true);
    this.settingsMenu.setItems(this.settingsItems());
    this.settingsMenu.setVisible(true);
  }

  showHowTo() {
    this.showPage('howto', 'HOW TO', this.howToLabels, this.howToMenu);
  }

  showCredits() {
    this.showPage('credits', 'CREDITS', this.creditLabels, this.creditsMenu);
  }

  private showPage(
    screen: 'howto' | 'credits',
    title: string,
    lines: PixelLabel[],
    menu: PixelMenu,
  ) {
    this.screen = screen;
    this.mainMenu.setVisible(false);
    this.settingsMenu.setVisible(false);
    this.hidePages();
    this.ship.setVisible(false);
    this.thruster.setVisible(false);
    this.gameTitle.setVisible(false);
    this.overlayTitle.setText(title);
    this.overlayTitle.setVisible(true);
    lines.forEach((label) => label.setVisible(true));
    menu.setVisible(true);
  }

  private hidePages() {
    this.overlayTitle.setVisible(false);
    this.howToLabels.forEach((label) => label.setVisible(false));
    this.creditLabels.forEach((label) => label.setVisible(false));
    this.howToMenu.setVisible(false);
    this.creditsMenu.setVisible(false);
  }

  private showMain() {
    this.screen = 'main';
    this.settingsMenu.setVisible(false);
    this.hidePages();
    this.gameTitle.setVisible(true);
    this.ship.setVisible(true);
    this.thruster.setVisible(true);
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
