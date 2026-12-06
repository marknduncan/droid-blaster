import Phaser from 'phaser';
import { ensureGameSounds, playMusic, preloadGameAudio, unlockAudio } from './audio';
import { COPYRIGHT_LINE, CREDITS_LINES, GAME_TITLE, HOW_TO_TITLE } from './brand';
import { DEBUG_BUILD } from './debug';
import { SECTORS } from './campaign';
import { HowToView } from './HowToView';
import { captureMenuKeys } from './keys';
import { PixelMenu } from './PixelMenu';
import {
  formatHighScoreLine,
  HIGH_SCORE_SLOTS,
  loadHighScores,
  refreshHighScores,
} from './highScores';
import { applySound, cycleVolume, loadSettings, saveSettings, volumeLabel } from './settings';
import { SkyDressing } from './SkyDressing';
import { SpaceDust } from './SpaceDust';
import { StarField } from './StarField';
import { ensureTrixelTextures } from './Trixels/bake';
import { PixelLabel } from './Trixels/label';
import { SKY_HEX } from './Trixels/palette';
import { gameSizeForViewport, headingFromOrientation, onOrientationChange, wantsTouchControls } from './device';
import { spinView } from './spinView';
import { currentHeading, PlayHeading, setHeading } from './viewState';
import { headingAngle, headingVec } from './layout';

export class TitleScene extends Phaser.Scene {
  private farTile!: Phaser.GameObjects.TileSprite;
  private stars!: StarField;
  private sky!: SkyDressing;
  private dust!: SpaceDust;
  private ship!: Phaser.GameObjects.Image;
  private thruster!: Phaser.GameObjects.Sprite;
  private mainMenu!: PixelMenu;
  private settingsMenu!: PixelMenu;
  private screen: 'main' | 'settings' | 'howto' | 'credits' | 'scores' | 'debug' = 'main';
  private debugMenu!: PixelMenu;
  private howTo!: HowToView;
  private creditLabels: PixelLabel[] = [];
  private scoreLabels: PixelLabel[] = [];
  private howToMenu!: PixelMenu;
  private creditsMenu!: PixelMenu;
  private scoresMenu!: PixelMenu;
  private overlayTitle!: PixelLabel;
  private gameTitle!: PixelLabel;
  private copyright!: PixelLabel;
  private turning = false;
  private bobTween?: Phaser.Tweens.Tween;
  private unbindOrientation: (() => void) | null = null;

  constructor() {
    super('title');
  }

  preload() {
    preloadGameAudio(this);
  }

  create() {
    const { width, height } = this.scale;
    // Phaser reuses this scene instance after PLAY → TITLE; class fields are not reset.
    this.creditLabels = [];
    this.scoreLabels = [];
    this.screen = 'main';
    this.turning = false;
    this.bobTween = undefined;
    this.unbindOrientation?.();
    this.unbindOrientation = null;
    if (wantsTouchControls()) {
      setHeading(headingFromOrientation());
    }
    ensureTrixelTextures(this, 'east');
    ensureGameSounds(this);
    this.cameras.main.setBackgroundColor(SKY_HEX);
    this.farTile = this.add.tileSprite(width / 2, height / 2, width, height, 'space').setOrigin(0.5, 0.5).setDepth(0);
    this.stars = new StarField(this);
    this.dust = new SpaceDust(this);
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
    this.copyright = new PixelLabel(this, width / 2, height - 48, COPYRIGHT_LINE, 2);
    this.copyright.image.setOrigin(0.5, 1).setDepth(210);
    this.overlayTitle = new PixelLabel(this, width / 2, 56, HOW_TO_TITLE, 4);
    this.overlayTitle.image.setOrigin(0.5, 0);
    this.overlayTitle.setVisible(false);

    this.mainMenu = new PixelMenu(this, width / 2 - 90, 292, []);
    this.settingsMenu = new PixelMenu(this, width / 2 - 110, 300, this.settingsItems());
    this.settingsMenu.setVisible(false);
    this.howTo = new HowToView(this);
    CREDITS_LINES.forEach((line, index) => {
      const label = new PixelLabel(this, width / 2, 220 + index * 40, line, 2);
      label.image.setOrigin(0.5);
      label.setVisible(false);
      this.creditLabels.push(label);
    });
    for (let index = 0; index < HIGH_SCORE_SLOTS; index++) {
      const label = new PixelLabel(this, width / 2, 168 + index * 36, ' ', 2);
      label.image.setOrigin(0.5, 0);
      label.setVisible(false);
      this.scoreLabels.push(label);
    }
    this.howToMenu = new PixelMenu(this, width / 2 - 40, height - 88, [
      { id: 'back', text: () => 'BACK', activate: () => this.showMain() },
    ]);
    this.howToMenu.setVisible(false);
    this.creditsMenu = new PixelMenu(this, width / 2 - 40, height - 88, [
      { id: 'back', text: () => 'BACK', activate: () => this.showMain() },
    ]);
    this.creditsMenu.setVisible(false);
    this.scoresMenu = new PixelMenu(this, width / 2 - 40, height - 88, [
      { id: 'back', text: () => 'BACK', activate: () => this.showMain() },
    ]);
    this.scoresMenu.setVisible(false);
    this.debugMenu = new PixelMenu(this, width / 2 - 110, 250, []);
    this.debugMenu.setVisible(false);

    this.mainMenu.setItems(this.mainItems());
    void refreshHighScores();
    captureMenuKeys(this);
    this.input.keyboard?.on('keydown', this.onKey, this);
    if (wantsTouchControls()) {
      this.unbindOrientation = onOrientationChange(() => {
        const desired = headingFromOrientation();
        const nextSize = gameSizeForViewport();
        if (nextSize.width !== this.scale.width || nextSize.height !== this.scale.height) {
          setHeading(desired);
          this.unbindOrientation?.();
          this.unbindOrientation = null;
          this.scale.resize(nextSize.width, nextSize.height);
          this.scene.restart();
          return;
        }
        this.turnView(desired);
      });
      this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
        this.unbindOrientation?.();
        this.unbindOrientation = null;
      });
    }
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
    this.stars.scroll(forward.x, forward.y);
    this.dust.scroll(forward.x, forward.y);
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
            : this.screen === 'scores'
              ? this.scoresMenu
              : this.screen === 'debug'
                ? this.debugMenu
                : this.howToMenu;
    menu.handleKey(event);
  }

  private turnView(to?: PlayHeading) {
    if (this.turning || this.screen !== 'main') {
      return;
    }
    const from = currentHeading();
    const next: PlayHeading = to ?? (from === 'right' ? 'up' : 'right');
    if (next === from) {
      return;
    }
    this.turning = true;
    this.bobTween?.pause();
    spinView(
      this,
      this.worldSpinTargets(),
      () => {
        setHeading(next);
        this.faceShip();
        this.stars.remap(from, next);
        this.dust.remap(from, next);
      },
      () => {
        this.worldSpinTargets().forEach((target) => target.setScale(1, 1));
        this.turning = false;
        this.bobTween?.resume();
      },
    );
  }

  private worldSpinTargets() {
    return [this.farTile, this.dust.far, this.stars.gfx, this.dust.near, this.ship, this.thruster] as Array<
      Phaser.GameObjects.GameObject & Phaser.GameObjects.Components.Transform
    >;
  }

  private faceShip() {
    const angle = headingAngle(currentHeading());
    this.ship.setAngle(angle);
    this.thruster.setAngle(angle);
  }

  private startPlay(sector = 1, unlockCubes = false) {
    if (this.turning) {
      return;
    }
    unlockAudio(this);
    this.scene.start('play', { sector, unlockCubes });
  }

  private mainItems() {
    const items = [
      { id: 'play', text: () => 'PLAY', activate: () => this.startPlay() },
      { id: 'howto', text: () => HOW_TO_TITLE, activate: () => this.showHowTo() },
      { id: 'scores', text: () => 'HIGH SCORES', activate: () => this.showScores() },
      { id: 'settings', text: () => 'SETTINGS', activate: () => this.showSettings() },
    ];
    if (DEBUG_BUILD) {
      items.push({ id: 'debug', text: () => 'DEBUG', activate: () => this.showDebug() });
    }
    items.push({ id: 'credits', text: () => 'CREDITS', activate: () => this.showCredits() });
    return items;
  }

  private showDebug() {
    this.screen = 'debug';
    this.mainMenu.setVisible(false);
    this.settingsMenu.setVisible(false);
    this.hidePages();
    this.ship.setVisible(false);
    this.thruster.setVisible(false);
    this.gameTitle.setVisible(false);
    this.overlayTitle.setText('DEBUG');
    this.overlayTitle.setVisible(true);
    this.debugMenu.setItems([
      ...SECTORS.map((sector) => ({
        id: `sector-${sector.id}`,
        text: () => sector.name,
        activate: () => this.startPlay(sector.id, true),
      })),
      { id: 'back', text: () => 'BACK', activate: () => this.showMain() },
    ]);
    this.debugMenu.setVisible(true);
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
    this.openPage('howto', HOW_TO_TITLE);
    this.howTo.setVisible(true);
    this.howToMenu.setVisible(true);
  }

  showCredits() {
    this.openPage('credits', 'CREDITS');
    this.creditLabels.forEach((label) => label.setVisible(true));
    this.creditsMenu.setVisible(true);
  }

  showScores() {
    this.openPage('scores', 'HIGH SCORES');
    this.paintScoreBoard(loadHighScores());
    this.scoresMenu.setVisible(true);
    void refreshHighScores().then((board) => {
      if (this.screen === 'scores') {
        this.paintScoreBoard(board);
      }
    });
  }

  private paintScoreBoard(board: ReturnType<typeof loadHighScores>) {
    this.scoreLabels.forEach((label, index) => {
      const entry = board[index];
      label.setText(entry ? formatHighScoreLine(index + 1, entry) : `${String(index + 1).padStart(2, ' ')}. ---       0`);
      label.setVisible(true);
    });
  }

  private openPage(screen: 'howto' | 'credits' | 'scores', title: string) {
    this.screen = screen;
    this.mainMenu.setVisible(false);
    this.settingsMenu.setVisible(false);
    this.hidePages();
    this.ship.setVisible(false);
    this.thruster.setVisible(false);
    this.gameTitle.setVisible(false);
    this.overlayTitle.setText(title);
    this.overlayTitle.setVisible(true);
  }

  private hidePages() {
    this.overlayTitle.setVisible(false);
    this.howTo.setVisible(false);
    this.creditLabels.forEach((label) => label.setVisible(false));
    this.scoreLabels.forEach((label) => label.setVisible(false));
    this.howToMenu.setVisible(false);
    this.creditsMenu.setVisible(false);
    this.scoresMenu.setVisible(false);
    this.debugMenu?.setVisible(false);
  }

  private showMain() {
    this.screen = 'main';
    this.settingsMenu.setVisible(false);
    this.hidePages();
    this.gameTitle.setVisible(true);
    this.copyright.setVisible(true);
    this.ship.setVisible(true);
    this.thruster.setVisible(true);
    this.mainMenu.setItems(this.mainItems());
    this.mainMenu.setVisible(true);
    if (wantsTouchControls()) {
      this.turnView(headingFromOrientation());
    }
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
