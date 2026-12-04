import Phaser from 'phaser';
import { ensureGameSounds, playMusic, preloadGameAudio, unlockAudio } from './audio';
import { captureMenuKeys } from './keys';
import { Enemy, waveRoster } from './Enemy';
import {
  frameForPips,
  HEART_MAX_COUNT,
  HEART_START_COUNT,
  HEART_START_HP,
  heartMaxHp,
  pipsForHeart,
} from './hearts';
import { SkyDressing } from './SkyDressing';
import { LaserGroup, PlayerLaser } from './LaserGroup';
import {
  POWER_UP_DURATION_MS,
  PowerUp,
  PowerUpGroup,
  PowerUpKind,
  TimedPowerUpKind,
} from './PowerUpGroup';
import { ensureTrixelTextures } from './Trixels/bake';
import { PixelMenu } from './PixelMenu';
import { spinView } from './spinView';
import { nextFacing, prevFacing } from './Trixels/view';
import { currentFacing, setCurrentFacing } from './viewState';
import {
  enemyBounds,
  fromField,
  HEADING_FOR,
  headingAngle,
  headingLabel,
  headingVec,
  remapPoint,
  rotateVel,
  shipHome,
  wallRect,
} from './layout';
import { applySound, cycleVolume, loadSettings, saveSettings, volumeLabel } from './settings';
import { PixelLabel } from './Trixels/label';
import { COLOR, hex, SKY_HEX } from './Trixels/palette';
import { TurretLaser, TurretLaserGroup } from './TurretLaserGroup';

type Mode = 'play' | 'wave' | 'over';

const MOVE_SPEED = 420;
const FIRE_COOLDOWN_MS = 280;
const RAPID_COOLDOWN_MS = 90;
const SHOT_SPEED = 640;

export class PlayScene extends Phaser.Scene {
  private mode: Mode = 'play';
  private score = 0;
  private level = 1;
  private hp = HEART_START_HP;
  private heartCount = HEART_START_COUNT;
  private nextFireAt = 0;
  private invulnerableUntil = 0;
  private buffUntil: Record<TimedPowerUpKind, number> = { rapid: 0, shield: 0, spread: 0 };

  private farTile!: Phaser.GameObjects.TileSprite;
  private spaceTile!: Phaser.GameObjects.TileSprite;
  private sky!: SkyDressing;
  private ship!: Phaser.Physics.Arcade.Image;
  private thruster!: Phaser.GameObjects.Sprite;
  private wall!: Phaser.GameObjects.Rectangle;
  private enemies!: Phaser.Physics.Arcade.Group;
  private lasers!: LaserGroup;
  private turretLasers!: TurretLaserGroup;
  private powerUps!: PowerUpGroup;
  private hearts: Phaser.GameObjects.Sprite[] = [];
  private scoreText!: PixelLabel;
  private levelText!: PixelLabel;
  private buffText!: PixelLabel;
  private banner!: PixelLabel;
  private shieldGfx!: Phaser.GameObjects.Graphics;
  private overlay!: Phaser.GameObjects.Rectangle;
  private overTitle!: PixelLabel;
  private overScore!: PixelLabel;
  private overHint!: PixelLabel;
  private cursorKeys!: Phaser.Types.Input.Keyboard.CursorKeys;
  private enterKey!: Phaser.Input.Keyboard.Key;
  private overReadyAt = 0;
  private acceptRestartKey = false;
  private waveEvent?: Phaser.Time.TimerEvent;
  private laserSound!: Phaser.Sound.BaseSound;
  private explodeSound!: Phaser.Sound.BaseSound;
  private hitSound!: Phaser.Sound.BaseSound;
  private overlayKind: 'none' | 'pause' | 'settings' = 'none';
  private pauseDim!: Phaser.GameObjects.Rectangle;
  private pauseTitle!: PixelLabel;
  private pauseMenu!: PixelMenu;
  private settingsMenu!: PixelMenu;
  private pauseHud!: PixelLabel;
  private facingHud!: PixelLabel;
  private turning = false;
  viewFacing = currentFacing();

  constructor() {
    super('play');
  }

  preload() {
    preloadGameAudio(this);
  }

  create() {
    const { width, height } = this.scale;
    ensureTrixelTextures(this, 'east');
    this.cameras.main.setBackgroundColor(SKY_HEX);
    this.physics.world.setBounds(0, 72, width, height - 72 - 72);

    this.farTile = this.add.tileSprite(width / 2, height / 2, width, height, 'space').setOrigin(0.5, 0.5).setDepth(0);
    this.spaceTile = this.add.tileSprite(width / 2, height / 2, width, height, 'space-near').setOrigin(0.5, 0.5).setDepth(1);
    this.sky = new SkyDressing(this);
    this.createAudio();

    this.wall = this.add.rectangle(width * 0.38, height / 2, 28, height, 0x000000, 0);
    this.physics.add.existing(this.wall, true);

    this.ship = this.physics.add.image(150, height / 2, 'ship');
    this.ship.setCollideWorldBounds(true);
    this.ship.setDepth(6);
    const shipBody = this.ship.body as Phaser.Physics.Arcade.Body;
    shipBody.setSize(this.ship.width * 0.7, this.ship.height * 0.55, true);
    this.thruster = this.add.sprite(this.ship.x, this.ship.y, 'thrusters').setDepth(5);
    this.shieldGfx = this.add.graphics().setDepth(7);

    this.lasers = new LaserGroup(this);
    this.turretLasers = new TurretLaserGroup(this);
    this.powerUps = new PowerUpGroup(this);
    this.enemies = this.physics.add.group({
      classType: Enemy,
      maxSize: 20,
      runChildUpdate: false,
    });
    this.enemies.createMultiple({
      classType: Enemy,
      frameQuantity: 20,
      active: false,
      visible: false,
      key: 'fturret',
    });

    this.physics.add.collider(this.ship, this.wall);
    this.physics.add.overlap(this.lasers, this.enemies, (object1, object2) => {
      const laser = this.fromGroup(this.lasers, object1, object2) as PlayerLaser | null;
      const enemy = this.fromGroup(this.enemies, object1, object2) as Enemy | null;
      if (laser && enemy) {
        this.hitEnemy(laser, enemy);
      }
    });
    this.physics.add.overlap(this.enemies, this.ship, (object1, object2) => {
      const enemy = this.fromGroup(this.enemies, object1, object2) as Enemy | null;
      if (enemy) {
        this.ramShip(enemy);
      }
    });
    this.physics.add.overlap(this.turretLasers, this.ship, (object1, object2) => {
      const laser = this.fromGroup(this.turretLasers, object1, object2) as TurretLaser | null;
      if (laser) {
        this.hitShip(laser);
      }
    });
    this.physics.add.overlap(this.powerUps, this.ship, (object1, object2) => {
      const pickup = this.fromGroup(this.powerUps, object1, object2) as PowerUp | null;
      if (pickup) {
        this.collectPowerUp(pickup);
      }
    });

    this.createHud();
    this.createGameOver();
    this.createPause();
    this.cursorKeys = this.input.keyboard!.createCursorKeys();
    this.enterKey = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.ENTER);

    this.input.on('pointerup', this.restartFromGameOver, this);
    captureMenuKeys(this);
    this.input.keyboard?.on('keydown', this.onMenuKey, this);

    this.startRun();
  }

  update() {
    this.placeThruster();
    if (this.turning || this.overlayKind !== 'none') {
      this.ship.setVelocity(0, 0);
      return;
    }

    const drift = headingVec(this.heading());
    this.farTile.tilePositionX += drift.x;
    this.farTile.tilePositionY += drift.y;
    this.spaceTile.tilePositionX += drift.x * 5;
    this.spaceTile.tilePositionY += drift.y * 5;
    this.sky.update(this.time.now, this.game.loop.delta);
    if (this.ship.visible) {
      this.thruster.play('thrust', true);
    }
    this.drawShield();
    this.updateBuffText();

    if (this.mode === 'over') {
      this.ship.setVelocity(0, 0);
      this.watchRestartKey();
      return;
    }

    this.moveShip();
    if (this.mode === 'play') {
      this.tryFire();
      this.updateEnemies();
    }
  }

  private startRun() {
    this.mode = 'play';
    this.score = 0;
    this.level = 1;
    this.hp = HEART_START_HP;
    this.heartCount = HEART_START_COUNT;
    this.buffUntil = { rapid: 0, shield: 0, spread: 0 };
    this.nextFireAt = 0;
    this.invulnerableUntil = 0;
    this.acceptRestartKey = false;
    this.waveEvent?.remove(false);
    this.scoreText.setText('0');
    this.levelText.setText('1');
    this.syncHearts();
    this.hideGameOver();
    this.closeMenus();
    this.banner.setVisible(false);
    this.powerUps.resetPity();
    this.applyLayout();
    const home = shipHome(this.heading(), this.scale.width, this.scale.height);
    this.ship.setPosition(home.x, home.y);
    this.ship.setVisible(true);
    this.thruster.setVisible(true);
    this.ship.setVelocity(0, 0);
    this.clearActors();
    this.spawnWave();
    playMusic(this);
  }

  private spawnWave() {
    const roster = waveRoster(this.level);
    const { width, height } = this.scale;
    const heading = this.heading();
    const now = this.time.now;
    roster.forEach((kind, index) => {
      const enemy = this.enemies.getFirstDead(false) as Enemy | null;
      if (!enemy) {
        return;
      }
      const lane = (index + 0.5) / roster.length;
      const across = 0.18 + lane * 0.64;
      const home = fromField(0.58 + (index % 4) * 0.08, across, heading, width, height);
      const start = fromField(1.08 + index * 0.025, across, heading, width, height);
      enemy.arm(kind, this.level, start.x, start.y, home.x, home.y, now, heading);
    });
  }

  private playBounds() {
    return enemyBounds(this.heading(), this.scale.width, this.scale.height);
  }

  private updateEnemies() {
    const bounds = this.playBounds();
    const now = this.time.now;
    const delta = this.game.loop.delta;
    this.enemies.getChildren().forEach((child) => {
      const enemy = child as Enemy;
      if (!enemy.active) {
        return;
      }
      enemy.steer(this.ship.x, this.ship.y, now, delta, bounds);
      enemy.tryFire(this.turretLasers, this.ship.x, this.ship.y, now);
    });
  }

  private clearActors() {
    this.silenceGroup(this.enemies);
    this.silenceGroup(this.lasers);
    this.silenceGroup(this.turretLasers);
    this.silenceGroup(this.powerUps);
  }

  private silenceGroup(group: Phaser.Physics.Arcade.Group) {
    group.getChildren().forEach((child) => {
      (child as Phaser.Physics.Arcade.Sprite).disableBody(true, true);
    });
  }

  private moveShip() {
    const up = this.cursorKeys.up.isDown;
    const down = this.cursorKeys.down.isDown;
    const left = this.cursorKeys.left.isDown;
    const right = this.cursorKeys.right.isDown;

    let vx = 0;
    let vy = 0;
    if (left && !right) {
      vx = -1;
    } else if (right && !left) {
      vx = 1;
    }
    if (up && !down) {
      vy = -1;
    } else if (down && !up) {
      vy = 1;
    }
    if (vx !== 0 && vy !== 0) {
      const scale = 1 / Math.SQRT2;
      vx *= scale;
      vy *= scale;
    }
    this.ship.setVelocity(vx * MOVE_SPEED, vy * MOVE_SPEED);
  }

  private tryFire() {
    if (!this.wantsFire() || this.time.now < this.nextFireAt) {
      return;
    }
    const cooldown = this.hasBuff('rapid') ? RAPID_COOLDOWN_MS : FIRE_COOLDOWN_MS;
    this.nextFireAt = this.time.now + cooldown;
    this.shoot();
  }

  private wantsFire() {
    return this.cursorKeys.space.isDown || this.enterKey.isDown;
  }

  private shoot() {
    const forward = headingVec(this.heading());
    const perp = { x: -forward.y, y: forward.x };
    const x = this.ship.x + forward.x * this.ship.width * 0.46;
    const y = this.ship.y + forward.y * this.ship.height * 0.46;
    this.lasers.fire(x, y, forward.x * SHOT_SPEED, forward.y * SHOT_SPEED);
    if (this.hasBuff('spread')) {
      this.lasers.fire(
        x,
        y,
        forward.x * SHOT_SPEED * 0.92 - perp.x * 170,
        forward.y * SHOT_SPEED * 0.92 - perp.y * 170,
      );
      this.lasers.fire(
        x,
        y,
        forward.x * SHOT_SPEED * 0.92 + perp.x * 170,
        forward.y * SHOT_SPEED * 0.92 + perp.y * 170,
      );
    }
    this.laserSound.play();
  }

  private fromGroup(
    group: Phaser.Physics.Arcade.Group,
    object1: unknown,
    object2: unknown,
  ): Phaser.GameObjects.GameObject | null {
    if (object1 instanceof Phaser.GameObjects.GameObject && group.contains(object1)) {
      return object1;
    }
    if (object2 instanceof Phaser.GameObjects.GameObject && group.contains(object2)) {
      return object2;
    }
    return null;
  }

  private hitEnemy(laser: PlayerLaser, enemy: Enemy) {
    if (!this.lasers.contains(laser) || !laser.active || !enemy.active) {
      return;
    }
    laser.disableBody(true, true);
    const x = enemy.x;
    const y = enemy.y;
    const points = enemy.score;
    const dead = enemy.takeHit();
    if (!dead) {
      return;
    }
    this.explodeAt(x, y);
    this.score += points;
    this.scoreText.setText(String(this.score));
    this.powerUps.tryDrop(x, y, {
      level: this.level,
      canGainHeart: this.heartCount < HEART_MAX_COUNT,
      heading: this.heading(),
    });
    if (this.enemies.countActive(true) === 0) {
      this.beginNextWave();
    }
  }

  private ramShip(enemy: Enemy) {
    if (!enemy.active || this.mode === 'over' || !this.ship.visible) {
      return;
    }
    if (this.hasBuff('shield') || this.time.now < this.invulnerableUntil) {
      return;
    }
    this.hurtShip();
  }

  private hitShip(laser: TurretLaser) {
    if (!this.turretLasers.contains(laser) || !laser.active || this.mode === 'over' || !this.ship.visible) {
      return;
    }
    laser.disableBody(true, true);
    this.explodeAt(laser.x, laser.y);
    if (this.hasBuff('shield') || this.time.now < this.invulnerableUntil) {
      this.cameras.main.flash(90, 90, 220, 255, false);
      return;
    }
    this.hurtShip();
  }

  private hurtShip() {
    if (this.time.now < this.invulnerableUntil) {
      return;
    }
    this.invulnerableUntil = this.time.now + 500;
    this.hitSound.play();
    this.cameras.main.shake(140, 0.007);
    this.applyDamage();
  }

  private applyDamage() {
    if (this.hp <= 0) {
      return;
    }
    this.hp -= 1;
    this.syncHearts();
    if (this.hp <= 0) {
      this.endRun();
    }
  }

  private collectPowerUp(pickup: PowerUp) {
    if (!pickup.active || this.mode === 'over') {
      return;
    }
    const kind = pickup.kind;
    pickup.disableBody(true, true);
    if (kind === 'heart') {
      this.addHeartContainer();
      this.toast(this.ship.x, this.ship.y - 36, this.buffLabel(kind), this.buffColor(kind));
      return;
    }
    this.buffUntil[kind] = this.time.now + POWER_UP_DURATION_MS[kind];
    this.toast(this.ship.x, this.ship.y - 36, this.buffLabel(kind), this.buffColor(kind));
    this.updateBuffText();
  }

  private addHeartContainer() {
    if (this.heartCount < HEART_MAX_COUNT) {
      this.heartCount += 1;
    }
    this.hp = heartMaxHp(this.heartCount);
    this.syncHearts();
  }

  private beginNextWave() {
    if (this.mode !== 'play') {
      return;
    }
    this.mode = 'wave';
    this.banner.setText('Wave clear');
    this.banner.setVisible(true);
    this.waveEvent?.remove(false);
    this.waveEvent = this.time.delayedCall(800, () => {
      if (this.mode !== 'wave') {
        return;
      }
      this.banner.setVisible(false);
      this.level += 1;
      this.levelText.setText(String(this.level));
      this.keepPickupsOnField();
      this.spawnWave();
      this.mode = 'play';
    });
  }

  private endRun() {
    if (this.mode === 'over') {
      return;
    }
    this.mode = 'over';
    this.acceptRestartKey = false;
    this.buffUntil = { rapid: 0, shield: 0, spread: 0 };
    this.waveEvent?.remove(false);
    this.ship.setVelocity(0, 0);
    this.ship.setVisible(false);
    this.thruster.setVisible(false);
    this.shieldGfx.clear();
    this.banner.setVisible(false);
    this.overlay.setVisible(true);
    this.overTitle.setVisible(true);
    this.overScore.setText(`SCORE ${this.score}`);
    this.overScore.setVisible(true);
    this.overHint.setVisible(true);
    this.pauseHud.setVisible(false);
    this.facingHud.setVisible(false);
    this.overReadyAt = this.time.now + 450;
  }

  private watchRestartKey() {
    const held = this.cursorKeys.space.isDown || this.enterKey.isDown;
    if (!held && this.time.now >= this.overReadyAt) {
      this.acceptRestartKey = true;
    }
    if (this.acceptRestartKey && held) {
      this.startRun();
    }
  }

  private restartFromGameOver() {
    if (this.mode !== 'over' || this.time.now < this.overReadyAt) {
      return;
    }
    this.startRun();
  }

  private hasBuff(kind: TimedPowerUpKind) {
    return this.time.now < this.buffUntil[kind];
  }

  private syncHearts() {
    this.hearts.forEach((heart, index) => {
      if (index >= this.heartCount) {
        heart.setVisible(false);
        return;
      }
      const pips = pipsForHeart(this.hp, index, this.heartCount);
      heart.setVisible(true);
      heart.setFrame(frameForPips(pips));
    });
  }

  private drawShield() {
    this.shieldGfx.clear();
    if (!this.hasBuff('shield') || !this.ship.visible) {
      return;
    }
    this.shieldGfx.lineStyle(3, Phaser.Display.Color.GetColor(...COLOR.glass), 0.95);
    this.shieldGfx.strokeCircle(this.ship.x, this.ship.y, 38);
  }

  private updateBuffText() {
    const parts = (['rapid', 'shield', 'spread'] as TimedPowerUpKind[])
      .filter((kind) => this.hasBuff(kind))
      .map((kind) => `${this.buffLabel(kind)} ${Math.ceil((this.buffUntil[kind] - this.time.now) / 1000)}s`);
    this.buffText.setText(parts.join('   '));
  }

  private buffLabel(kind: PowerUpKind) {
    if (kind === 'rapid') {
      return 'RAPID';
    }
    if (kind === 'shield') {
      return 'SHIELD';
    }
    if (kind === 'heart') {
      return 'HEART';
    }
    return 'SPREAD';
  }

  private buffColor(kind: PowerUpKind) {
    if (kind === 'rapid') {
      return hex(COLOR.gold);
    }
    if (kind === 'shield') {
      return hex(COLOR.glass);
    }
    return hex(COLOR.hull);
  }

  private toast(x: number, y: number, message: string, color: string) {
    const text = this.add
      .text(x, y, message, { fontFamily: 'Courier New, monospace', fontSize: '20px', color })
      .setOrigin(0.5)
      .setDepth(16);
    this.tweens.add({
      targets: text,
      y: y - 42,
      alpha: 0,
      duration: 700,
      onComplete: () => text.destroy(),
    });
  }

  private explodeAt(x: number, y: number) {
    const boom = this.add.sprite(x, y, 'explosion').setDepth(8);
    boom.play('explode');
    boom.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => boom.destroy());
    this.explodeSound.play();
  }

  private createAudio() {
    ensureGameSounds(this);
    this.laserSound = this.sound.get('laser')!;
    this.explodeSound = this.sound.get('explode')!;
    this.hitSound = this.sound.get('shiphit')!;
    this.input.once('pointerdown', () => {
      unlockAudio(this);
      playMusic(this);
    });
    this.input.keyboard?.once('keydown', () => {
      unlockAudio(this);
      playMusic(this);
    });
  }

  private createPause() {
    const { width, height } = this.scale;
    this.pauseDim = this.add
      .rectangle(width / 2, height / 2, width, height, 0x140c20, 0.84)
      .setScrollFactor(0)
      .setDepth(40)
      .setVisible(false);
    this.pauseTitle = new PixelLabel(this, width / 2, height / 2 - 120, 'PAUSED', 4);
    this.pauseTitle.image.setOrigin(0.5).setDepth(202);
    this.pauseTitle.setVisible(false);
    this.pauseMenu = new PixelMenu(this, width / 2 - 90, height / 2 - 20, [
      { id: 'resume', text: () => 'RESUME', activate: () => this.closeMenus() },
      { id: 'settings', text: () => 'SETTINGS', activate: () => this.openSettings() },
      { id: 'title', text: () => 'TITLE', activate: () => this.quitToTitle() },
    ]);
    this.pauseMenu.setVisible(false);
    this.settingsMenu = new PixelMenu(this, width / 2 - 110, height / 2 - 20, this.settingsItems());
    this.settingsMenu.setVisible(false);
  }

  private onMenuKey(event: KeyboardEvent) {
    if (this.isPauseKey(event)) {
      if (this.overlayKind === 'settings') {
        this.openPause();
        return;
      }
      if (this.overlayKind === 'pause') {
        this.closeMenus();
        return;
      }
      if (this.mode === 'over') {
        this.quitToTitle();
        return;
      }
      this.openPause();
      return;
    }
    if (this.overlayKind === 'pause') {
      this.pauseMenu.handleKey(event);
      return;
    }
    if (this.overlayKind === 'settings') {
      this.settingsMenu.handleKey(event);
      return;
    }
    if (this.overlayKind !== 'none' || this.mode === 'over' || this.turning) {
      return;
    }
    if (this.isTurnKey(event, -1)) {
      this.turnView(-1);
      return;
    }
    if (this.isTurnKey(event, 1)) {
      this.turnView(1);
    }
  }

  private openPause() {
    if (this.mode === 'over') {
      return;
    }
    this.overlayKind = 'pause';
    this.physics.world.pause();
    this.pauseDim.setVisible(true);
    this.pauseTitle.setText('PAUSED');
    this.pauseTitle.setVisible(true);
    this.settingsMenu.setVisible(false);
    this.pauseMenu.setVisible(true);
    this.pauseHud.setVisible(false);
    this.facingHud.setVisible(false);
  }

  private openSettings() {
    this.overlayKind = 'settings';
    this.pauseTitle.setText('SETTINGS');
    this.pauseTitle.setVisible(true);
    this.pauseDim.setVisible(true);
    this.pauseMenu.setVisible(false);
    this.settingsMenu.setItems(this.settingsItems());
    this.settingsMenu.setVisible(true);
    this.pauseHud.setVisible(false);
    this.facingHud.setVisible(false);
  }

  private closeMenus() {
    this.overlayKind = 'none';
    this.pauseDim.setVisible(false);
    this.pauseTitle.setVisible(false);
    this.pauseMenu.setVisible(false);
    this.settingsMenu.setVisible(false);
    this.pauseHud.setVisible(this.mode !== 'over');
    this.facingHud.setVisible(this.mode !== 'over');
    if (!this.turning && this.physics.world.isPaused) {
      this.physics.world.resume();
    }
  }

  private isTurnKey(event: KeyboardEvent, direction: -1 | 1) {
    if (direction < 0) {
      return event.code === 'KeyA' || event.key === 'a' || event.key === 'A';
    }
    return event.code === 'KeyD' || event.key === 'd' || event.key === 'D';
  }

  private turnView(direction: -1 | 1) {
    if (this.turning || this.overlayKind !== 'none' || this.mode === 'over') {
      return;
    }
    this.turning = true;
    this.physics.world.pause();
    this.time.paused = true;
    this.shieldGfx.clear();
    this.enemies.getChildren().forEach((child) => (child as Enemy).hideHealthBar());
    const from = this.heading();
    const next = direction > 0 ? nextFacing(currentFacing()) : prevFacing(currentFacing());
    spinView(
      this,
      this.worldSpinTargets(),
      () => {
        setCurrentFacing(next);
        this.applyLayout(from);
      },
      () => {
        this.worldSpinTargets().forEach((target) => target.setScale(1, 1));
        this.fitShipBody();
        this.turning = false;
        this.time.paused = false;
        if (this.overlayKind === 'none' && this.physics.world.isPaused) {
          this.physics.world.resume();
        }
      },
    );
  }

  private worldSpinTargets() {
    const extras = this.children.list.filter((child) => {
      const sprite = child as Phaser.GameObjects.Sprite;
      return sprite.texture?.key === 'explosion';
    });
    return [
      this.farTile,
      this.spaceTile,
      this.ship,
      this.thruster,
      ...this.enemies.getChildren(),
      ...this.lasers.getChildren(),
      ...this.turretLasers.getChildren(),
      ...this.powerUps.getChildren(),
      ...extras,
    ] as Array<Phaser.GameObjects.GameObject & Phaser.GameObjects.Components.Transform>;
  }

  private heading() {
    return HEADING_FOR[currentFacing()];
  }

  private applyLayout(from?: ReturnType<PlayScene['heading']>) {
    const to = this.heading();
    const { width, height } = this.scale;
    this.physics.world.setBounds(8, 72, width - 16, height - 144);
    this.placeWall();
    if (from && from !== to) {
      this.remapWorld(from, to);
    }
    const angle = headingAngle(to);
    this.ship.setAngle(angle);
    this.thruster.setAngle(angle);
    this.fitShipBody();
    this.syncFacingHud();
  }

  private placeWall() {
    const { width, height } = this.scale;
    const rect = wallRect(this.heading(), width, height);
    this.wall.destroy();
    this.wall = this.add.rectangle(rect.x, rect.y, rect.w, rect.h, 0x000000, 0);
    this.physics.add.existing(this.wall, true);
    this.physics.add.collider(this.ship, this.wall);
  }

  private remapWorld(from: ReturnType<PlayScene['heading']>, to: ReturnType<PlayScene['heading']>) {
    const { width, height } = this.scale;
    const shift = (object: Phaser.GameObjects.GameObject) => {
      const bodyObject = object as Phaser.Physics.Arcade.Sprite;
      const next = remapPoint(bodyObject.x, bodyObject.y, from, to, width, height);
      bodyObject.setPosition(next.x, next.y);
      const body = bodyObject.body as Phaser.Physics.Arcade.Body | null;
      if (body && 'velocity' in body) {
        const vel = rotateVel(body.velocity.x, body.velocity.y, from, to);
        body.setVelocity(vel.x, vel.y);
        bodyObject.setAngle(Phaser.Math.RadToDeg(Math.atan2(vel.y, vel.x)));
      }
    };
    shift(this.ship);
    this.thruster && shift(this.thruster);
    this.enemies.getChildren().forEach((child) => {
      const enemy = child as Enemy;
      const home = remapPoint(enemy.homeX, enemy.homeY, from, to, width, height);
      enemy.homeX = home.x;
      enemy.homeY = home.y;
      shift(enemy);
      enemy.faceHeading(to);
    });
    this.lasers.getChildren().forEach((child) => shift(child as Phaser.GameObjects.GameObject));
    this.turretLasers.getChildren().forEach((child) => shift(child as Phaser.GameObjects.GameObject));
    this.powerUps.getChildren().forEach((child) => shift(child as Phaser.GameObjects.GameObject));
    this.children.list.forEach((child) => {
      const sprite = child as Phaser.GameObjects.Sprite;
      if (sprite.texture?.key === 'explosion') {
        shift(sprite);
      }
    });
  }

  private placeThruster() {
    const forward = headingVec(this.heading());
    const dist = Math.round((this.ship.width + this.thruster.width) / 2 - 16);
    this.thruster.setPosition(this.ship.x - forward.x * dist, this.ship.y - forward.y * dist);
  }

  private keepPickupsOnField() {
    const { width, height } = this.scale;
    this.powerUps.getChildren().forEach((child) => {
      const pickup = child as PowerUp;
      if (!pickup.active) {
        return;
      }
      pickup.x = Phaser.Math.Clamp(pickup.x, 48, width - 48);
      pickup.y = Phaser.Math.Clamp(pickup.y, 96, height - 96);
    });
  }

  private fitShipBody() {
    const body = this.ship.body as Phaser.Physics.Arcade.Body;
    const rotated = Math.abs(Math.round(this.ship.angle / 90)) % 2 === 1;
    if (rotated) {
      body.setSize(this.ship.height * 0.55, this.ship.width * 0.7, true);
    } else {
      body.setSize(this.ship.width * 0.7, this.ship.height * 0.55, true);
    }
  }

  private syncFacingHud() {
    this.viewFacing = currentFacing();
    this.facingHud.setText(headingLabel(this.heading()));
  }

  private isPauseKey(event: KeyboardEvent) {
    return (
      event.code === 'Escape' ||
      event.code === 'KeyP' ||
      event.key === 'Escape' ||
      event.key === 'p' ||
      event.key === 'P' ||
      event.keyCode === 27
    );
  }

  private quitToTitle() {
    this.closeMenus();
    this.scene.start('title');
  }

  private settingsItems() {
    return [
      {
        id: 'music',
        text: () => `MUSIC  ${volumeLabel(loadSettings().music)}`,
        activate: () => this.nudgeVolume('music', 1),
        adjust: (direction: -1 | 1) => this.nudgeVolume('music', direction),
      },
      {
        id: 'sfx',
        text: () => `SOUND  ${volumeLabel(loadSettings().sfx)}`,
        activate: () => this.nudgeVolume('sfx', 1),
        adjust: (direction: -1 | 1) => this.nudgeVolume('sfx', direction),
      },
      { id: 'back', text: () => 'BACK', activate: () => this.openPause() },
    ];
  }

  private nudgeVolume(bus: 'music' | 'sfx', direction: -1 | 1) {
    const current = loadSettings();
    const next = saveSettings({
      ...current,
      [bus]: cycleVolume(current[bus], direction),
    });
    applySound(this.sound);
    if (bus === 'sfx' && next.sfx > 0) {
      this.laserSound.play();
    }
  }

  private createHud() {
    const { width, height } = this.scale;
    const probe = this.add.sprite(0, 0, 'hearts', 0).setVisible(false);
    const heartStep = probe.width + 8;
    probe.destroy();
    for (let i = 0; i < HEART_MAX_COUNT; i += 1) {
      const heart = this.add
        .sprite(28 + i * heartStep, 36, 'hearts', 0)
        .setOrigin(0, 0.5)
        .setScrollFactor(0)
        .setDepth(20)
        .setVisible(i < HEART_START_COUNT);
      this.hearts.push(heart);
    }

    new PixelLabel(this, 36, height - 78, 'SCORE', 2);
    this.scoreText = new PixelLabel(this, 36, height - 50, '0', 2);
    new PixelLabel(this, width - 160, height - 78, 'LEVEL', 2);
    this.levelText = new PixelLabel(this, width - 160, height - 50, '1', 2);
    this.buffText = new PixelLabel(this, width / 2, 22, ' ', 2);
    this.buffText.image.setOrigin(0.5, 0);
    this.pauseHud = new PixelLabel(this, width - 28, 22, 'PAUSE', 2);
    this.pauseHud.image.setOrigin(1, 0).setDepth(21).setInteractive();
    this.pauseHud.image.on('pointerup', () => {
      if (this.mode !== 'over' && this.overlayKind === 'none' && !this.turning) {
        this.openPause();
      }
    });
    this.viewFacing = currentFacing();
    this.facingHud = new PixelLabel(this, width - 28, 48, headingLabel(this.heading()), 2);
    this.facingHud.image.setOrigin(1, 0).setDepth(21);
    this.banner = new PixelLabel(this, width / 2, height / 2 - 40, 'WAVE CLEAR', 3);
    this.banner.image.setOrigin(0.5);
    this.banner.setVisible(false);
  }

  private createGameOver() {
    const { width, height } = this.scale;
    this.overlay = this.add.rectangle(width / 2, height / 2, width, height, 0x140c20, 0.72).setScrollFactor(0).setDepth(30).setVisible(false);
    this.overTitle = new PixelLabel(this, width / 2, height / 2 - 70, 'GAME OVER', 4);
    this.overTitle.image.setOrigin(0.5).setDepth(31);
    this.overTitle.setVisible(false);
    this.overScore = new PixelLabel(this, width / 2, height / 2, 'SCORE 0', 2);
    this.overScore.image.setOrigin(0.5).setDepth(31);
    this.overScore.setVisible(false);
    this.overHint = new PixelLabel(this, width / 2, height / 2 + 56, 'TAP OR PRESS SPACE TO PLAY AGAIN', 2);
    this.overHint.image.setOrigin(0.5).setDepth(31);
    this.overHint.setVisible(false);
  }

  private hideGameOver() {
    this.overlay.setVisible(false);
    this.overTitle.setVisible(false);
    this.overScore.setVisible(false);
    this.overHint.setVisible(false);
  }
}
