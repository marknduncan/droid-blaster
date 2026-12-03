import Phaser from 'phaser';
import VirtualJoystick from 'phaser3-rex-plugins/plugins/virtualjoystick.js';
import { LaserGroup, PlayerLaser } from './LaserGroup';
import { POWER_UP_DURATION_MS, PowerUp, PowerUpGroup, PowerUpKind } from './PowerUpGroup';
import { TurretLaser, TurretLaserGroup } from './TurretLaserGroup';

interface DirectionKeys {
  up: { isDown: boolean };
  down: { isDown: boolean };
  left: { isDown: boolean };
  right: { isDown: boolean };
}

interface JoystickHandle {
  createCursorKeys(): DirectionKeys;
  pointer: Phaser.Input.Pointer | null;
  base: Phaser.GameObjects.Image;
  thumb: Phaser.GameObjects.Image;
}

type Mode = 'play' | 'wave' | 'over';

const HEART_FRAMES: Record<number, number> = { 4: 0, 3: 1, 2: 2, 1: 3 };
const MOVE_SPEED = 420;
const FIRE_COOLDOWN_MS = 280;
const RAPID_COOLDOWN_MS = 90;
const SHOT_SPEED = 640;

export class PlayScene extends Phaser.Scene {
  private mode: Mode = 'play';
  private score = 0;
  private level = 1;
  private heartHp = [4, 4, 4, 4];
  private nextFireAt = 0;
  private invulnerableUntil = 0;
  private fireButtonHeld = false;
  private buffUntil: Record<PowerUpKind, number> = { rapid: 0, shield: 0, spread: 0 };

  private spaceTile!: Phaser.GameObjects.TileSprite;
  private ship!: Phaser.Physics.Arcade.Image;
  private thruster!: Phaser.GameObjects.Sprite;
  private wall!: Phaser.GameObjects.Rectangle;
  private turretGroup!: Phaser.Physics.Arcade.Group;
  private lasers!: LaserGroup;
  private turretLasers!: TurretLaserGroup;
  private powerUps!: PowerUpGroup;
  private hearts: Phaser.GameObjects.Sprite[] = [];
  private scoreText!: Phaser.GameObjects.Text;
  private levelText!: Phaser.GameObjects.Text;
  private buffText!: Phaser.GameObjects.Text;
  private banner!: Phaser.GameObjects.Text;
  private shieldGfx!: Phaser.GameObjects.Graphics;
  private overlay!: Phaser.GameObjects.Rectangle;
  private overTitle!: Phaser.GameObjects.Text;
  private overScore!: Phaser.GameObjects.Text;
  private overHint!: Phaser.GameObjects.Text;
  private joystick!: JoystickHandle;
  private fireButton!: Phaser.GameObjects.Arc;
  private fireLabel!: Phaser.GameObjects.Text;
  private cursorKeys!: Phaser.Types.Input.Keyboard.CursorKeys;
  private enterKey!: Phaser.Input.Keyboard.Key;
  private joyKeys!: DirectionKeys;
  private overReadyAt = 0;
  private acceptRestartKey = false;
  private waveEvent?: Phaser.Time.TimerEvent;
  private music!: Phaser.Sound.BaseSound;
  private laserSound!: Phaser.Sound.BaseSound;
  private explodeSound!: Phaser.Sound.BaseSound;
  private hitSound!: Phaser.Sound.BaseSound;

  constructor() {
    super('play');
  }

  preload() {
    this.load.image('space', 'assets/space.png');
    this.load.image('ship', 'assets/ship.png');
    this.load.image('base', 'assets/base.png');
    this.load.image('thumb', 'assets/thumb.png');
    this.load.audio('overview', ['assets/Space-Heroes.ogg', 'assets/Space-Heroes.m4a']);
    this.load.audio('laser', 'assets/laser5.wav');
    this.load.audio('explode', 'assets/explode.mp3');
    this.load.audio('shiphit', 'assets/shiphit.wav');
    this.load.spritesheet('thrusters', 'assets/thrusters.png', { frameWidth: 15, frameHeight: 15 });
    this.load.spritesheet('projectiles', 'assets/projectiles.png', { frameWidth: 32, frameHeight: 32 });
    this.load.spritesheet('fturret', 'assets/flying-turret-spritesheet.png', { frameWidth: 49, frameHeight: 45 });
    this.load.spritesheet('explosion', 'assets/explosion.png', { frameWidth: 45, frameHeight: 45 });
    this.load.spritesheet('hearts', 'assets/hearts.png', { frameWidth: 17, frameHeight: 17 });
  }

  create() {
    const { width, height } = this.scale;

    this.spaceTile = this.add.tileSprite(0, 0, width, height, 'space').setOrigin(0, 0).setDepth(0);
    this.paintPowerUpTextures();
    this.createAnimations();
    this.createAudio();

    this.wall = this.add.rectangle(width * 0.38, height / 2, 28, height, 0x000000, 0);
    this.physics.add.existing(this.wall, true);

    this.ship = this.physics.add.image(150, height / 2, 'ship');
    this.ship.setCollideWorldBounds(true);
    this.ship.setDepth(6);
    const shipBody = this.ship.body as Phaser.Physics.Arcade.Body;
    shipBody.setSize(this.ship.width * 0.7, this.ship.height * 0.55, true);
    this.thruster = this.add.sprite(this.ship.x - 36, this.ship.y, 'thrusters').setDepth(5);
    this.shieldGfx = this.add.graphics().setDepth(7);

    this.lasers = new LaserGroup(this);
    this.turretLasers = new TurretLaserGroup(this);
    this.powerUps = new PowerUpGroup(this);
    this.turretGroup = this.physics.add.group();

    this.physics.add.collider(this.ship, this.wall);
    this.physics.add.collider(this.turretGroup, this.wall, (object1, object2) => {
      this.bounceTurret(object1 as Phaser.GameObjects.GameObject, object2 as Phaser.GameObjects.GameObject);
    });
    this.physics.add.overlap(this.lasers, this.turretGroup, (object1, object2) => {
      const laser = this.fromGroup(this.lasers, object1, object2) as PlayerLaser | null;
      const turret = this.fromGroup(this.turretGroup, object1, object2) as Phaser.Physics.Arcade.Sprite | null;
      if (laser && turret) {
        this.hitTurret(laser, turret);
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
    this.createTouchControls();
    this.createGameOver();
    this.cursorKeys = this.input.keyboard!.createCursorKeys();
    this.enterKey = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.ENTER);

    this.time.addEvent({ delay: 1100, loop: true, callback: this.fireTurrets, callbackScope: this });
    this.input.on('pointerup', this.restartFromGameOver, this);

    this.startRun();
  }

  update() {
    this.spaceTile.tilePositionX += 6;
    this.thruster.setPosition(this.ship.x - 36, this.ship.y);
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
    }
  }

  private startRun() {
    this.mode = 'play';
    this.score = 0;
    this.level = 1;
    this.heartHp = [4, 4, 4, 4];
    this.buffUntil = { rapid: 0, shield: 0, spread: 0 };
    this.nextFireAt = 0;
    this.invulnerableUntil = 0;
    this.fireButtonHeld = false;
    this.acceptRestartKey = false;
    this.waveEvent?.remove(false);
    this.setTouchControlsVisible(true);
    this.scoreText.setText('0');
    this.levelText.setText('1');
    this.syncHearts();
    this.hideGameOver();
    this.banner.setVisible(false);
    this.ship.setPosition(150, this.scale.height / 2);
    this.ship.setVisible(true);
    this.thruster.setVisible(true);
    this.ship.setVelocity(0, 0);
    this.clearActors();
    this.spawnWave();
    this.playMusic();
  }

  private spawnWave() {
    const count = Math.min(16, this.level * 2);
    const { width, height } = this.scale;
    for (let i = 0; i < count; i += 1) {
      const turret = this.turretGroup.create(
        Phaser.Math.Between(width * 0.55, width - 50),
        Phaser.Math.Between(-height * 0.4, -30),
        'fturret',
      ) as Phaser.Physics.Arcade.Sprite;
      turret.setDepth(3);
      turret.play('turret');
      const body = turret.body as Phaser.Physics.Arcade.Body;
      body.setSize(28, 28);
      body.setBounce(1, 1);
      body.setCollideWorldBounds(true);
      body.setVelocity(Phaser.Math.Between(-360, -140), Phaser.Math.Between(-260, 260));
    }
  }

  private clearActors() {
    this.turretGroup.clear(true, true);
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
    const up = this.cursorKeys.up.isDown || this.joyKeys.up.isDown;
    const down = this.cursorKeys.down.isDown || this.joyKeys.down.isDown;
    const left = this.cursorKeys.left.isDown || this.joyKeys.left.isDown;
    const right = this.cursorKeys.right.isDown || this.joyKeys.right.isDown;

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
    const keyboard = this.cursorKeys.space.isDown || this.enterKey.isDown;
    if (keyboard || this.fireButtonHeld) {
      return true;
    }
    const joyPointer = this.joystick.pointer;
    const joyId = joyPointer?.isDown ? joyPointer.id : null;
    return this.input.manager.pointers.some((pointer) => pointer.isDown && pointer.id !== joyId);
  }

  private shoot() {
    const x = this.ship.x + 28;
    const y = this.ship.y;
    this.lasers.fire(x, y, SHOT_SPEED, 0);
    if (this.hasBuff('spread')) {
      this.lasers.fire(x, y, SHOT_SPEED * 0.92, -170);
      this.lasers.fire(x, y, SHOT_SPEED * 0.92, 170);
    }
    this.laserSound.play();
  }

  private fireTurrets() {
    if (this.mode !== 'play') {
      return;
    }
    this.turretGroup.getChildren().forEach((child) => {
      const turret = child as Phaser.Physics.Arcade.Sprite;
      if (!turret.active) {
        return;
      }
      this.turretLasers.fire(turret.x - 24, turret.y);
    });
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

  private bounceTurret(object1: Phaser.GameObjects.GameObject, object2: Phaser.GameObjects.GameObject) {
    const turret = object1 === this.wall ? object2 : object1;
    const body = (turret as Phaser.Physics.Arcade.Sprite).body;
    if (!(body instanceof Phaser.Physics.Arcade.Body)) {
      return;
    }
    const speed = Math.max(180, Math.abs(body.velocity.x));
    if (body.touching.left || body.blocked.left) {
      body.setVelocityX(speed);
    } else if (body.touching.right || body.blocked.right) {
      body.setVelocityX(-speed);
    }
  }

  private hitTurret(laser: PlayerLaser, turret: Phaser.Physics.Arcade.Sprite) {
    if (!this.lasers.contains(laser) || !laser.active || !turret.active) {
      return;
    }
    const x = turret.x;
    const y = turret.y;
    laser.disableBody(true, true);
    turret.destroy();
    this.explodeAt(x, y);
    this.score += 100;
    this.scoreText.setText(String(this.score));
    this.powerUps.tryDrop(x, y);
    if (this.turretGroup.countActive(true) === 0) {
      this.beginNextWave();
    }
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
    this.hitSound.play();
    this.cameras.main.shake(140, 0.007);
    this.invulnerableUntil = this.time.now + 450;
    this.applyDamage();
  }

  private applyDamage() {
    for (let i = this.heartHp.length - 1; i >= 0; i -= 1) {
      if (this.heartHp[i] <= 0) {
        continue;
      }
      this.heartHp[i] -= 1;
      this.syncHearts();
      if (this.heartHp.every((hp) => hp === 0)) {
        this.endRun();
      }
      return;
    }
  }

  private collectPowerUp(pickup: PowerUp) {
    if (!pickup.active || this.mode === 'over') {
      return;
    }
    const kind = pickup.kind;
    pickup.disableBody(true, true);
    this.buffUntil[kind] = this.time.now + POWER_UP_DURATION_MS[kind];
    this.toast(this.ship.x, this.ship.y - 36, this.buffLabel(kind), this.buffColor(kind));
    this.updateBuffText();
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
      this.spawnWave();
      this.mode = 'play';
    });
  }

  private endRun() {
    if (this.mode === 'over') {
      return;
    }
    this.mode = 'over';
    this.fireButtonHeld = false;
    this.acceptRestartKey = false;
    this.buffUntil = { rapid: 0, shield: 0, spread: 0 };
    this.waveEvent?.remove(false);
    this.setTouchControlsVisible(false);
    this.ship.setVelocity(0, 0);
    this.ship.setVisible(false);
    this.thruster.setVisible(false);
    this.shieldGfx.clear();
    this.banner.setVisible(false);
    this.overlay.setVisible(true);
    this.overTitle.setVisible(true);
    this.overScore.setText(`Score ${this.score}`);
    this.overScore.setVisible(true);
    this.overHint.setVisible(true);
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

  private hasBuff(kind: PowerUpKind) {
    return this.time.now < this.buffUntil[kind];
  }

  private syncHearts() {
    this.hearts.forEach((heart, index) => {
      const hp = this.heartHp[index];
      if (hp <= 0) {
        heart.setVisible(false);
        return;
      }
      heart.setVisible(true);
      heart.setFrame(HEART_FRAMES[hp]);
    });
  }

  private drawShield() {
    this.shieldGfx.clear();
    if (!this.hasBuff('shield') || !this.ship.visible) {
      return;
    }
    this.shieldGfx.lineStyle(3, 0x7ee7ff, 0.95);
    this.shieldGfx.strokeCircle(this.ship.x, this.ship.y, 38);
  }

  private updateBuffText() {
    const parts = (['rapid', 'shield', 'spread'] as PowerUpKind[])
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
    return 'SPREAD';
  }

  private buffColor(kind: PowerUpKind) {
    if (kind === 'rapid') {
      return '#ffd15c';
    }
    if (kind === 'shield') {
      return '#7ee7ff';
    }
    return '#ff7ad9';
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

  private createAnimations() {
    this.anims.create({
      key: 'thrust',
      frames: this.anims.generateFrameNumbers('thrusters', { start: 4, end: 7 }),
      frameRate: 12,
      repeat: -1,
    });
    this.anims.create({
      key: 'laser',
      frames: this.anims.generateFrameNumbers('projectiles', { start: 1, end: 3 }),
      frameRate: 8,
      repeat: -1,
    });
    this.anims.create({
      key: 'turretLaser',
      frames: this.anims.generateFrameNumbers('projectiles', { start: 9, end: 11 }),
      frameRate: 10,
      repeat: -1,
    });
    this.anims.create({
      key: 'turret',
      frames: this.anims.generateFrameNumbers('fturret', { start: 0, end: 2 }),
      frameRate: 10,
      repeat: -1,
    });
    this.anims.create({
      key: 'explode',
      frames: this.anims.generateFrameNumbers('explosion', { start: 0, end: 11 }),
      frameRate: 30,
      repeat: 0,
    });
  }

  private createAudio() {
    this.music = this.sound.add('overview');
    this.laserSound = this.sound.add('laser');
    this.explodeSound = this.sound.add('explode');
    this.hitSound = this.sound.add('shiphit');
    this.input.once('pointerdown', () => this.playMusic());
    this.input.keyboard?.once('keydown', () => this.playMusic());
  }

  private playMusic() {
    if (this.sound.locked || this.music.isPlaying) {
      return;
    }
    this.music.play({ loop: true });
  }

  private createHud() {
    const { width, height } = this.scale;
    const labelStyle = { fontFamily: 'Courier New, monospace', fontSize: '22px', color: '#ffffff' };
    const valueStyle = { fontFamily: 'Courier New, monospace', fontSize: '20px', color: '#d6ecff' };

    for (let i = 0; i < 4; i += 1) {
      const heart = this.add.sprite(36 + i * 42, 36, 'hearts', 0).setScale(2.2).setScrollFactor(0).setDepth(20);
      this.hearts.push(heart);
    }

    this.add.text(36, height - 78, 'Score', labelStyle).setScrollFactor(0).setDepth(20);
    this.scoreText = this.add.text(36, height - 50, '0', valueStyle).setScrollFactor(0).setDepth(20);
    this.add.text(width - 150, height - 78, 'Level', labelStyle).setScrollFactor(0).setDepth(20);
    this.levelText = this.add.text(width - 150, height - 50, '1', valueStyle).setScrollFactor(0).setDepth(20);
    this.buffText = this.add
      .text(width / 2, 28, '', { ...labelStyle, fontSize: '18px', color: '#ffe38a' })
      .setOrigin(0.5, 0)
      .setScrollFactor(0)
      .setDepth(20);
    this.banner = this.add
      .text(width / 2, height / 2 - 40, '', { fontFamily: 'Courier New, monospace', fontSize: '48px', color: '#ffffff' })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(20)
      .setVisible(false);
  }

  private createTouchControls() {
    const { width, height } = this.scale;
    const base = this.add.image(0, 0, 'base').setDisplaySize(130, 130).setDepth(25);
    const thumb = this.add.image(0, 0, 'thumb').setDisplaySize(64, 64).setDepth(26);
    this.joystick = new VirtualJoystick(this, {
      x: 150,
      y: height - 170,
      radius: 80,
      base,
      thumb,
      dir: '8dir',
      forceMin: 16,
      fixed: true,
      enable: true,
    }) as unknown as JoystickHandle;
    this.joyKeys = this.joystick.createCursorKeys();

    this.fireButton = this.add.circle(width - 140, height - 170, 58, 0x1b3a66, 0.85).setStrokeStyle(3, 0x9fd4ff, 0.9).setDepth(25);
    this.fireLabel = this.add
      .text(this.fireButton.x, this.fireButton.y, 'FIRE', { fontFamily: 'Courier New, monospace', fontSize: '20px', color: '#ffffff' })
      .setOrigin(0.5)
      .setDepth(26);
    this.fireButton.setInteractive();
    this.fireButton.on('pointerdown', () => {
      this.fireButtonHeld = true;
    });
    const release = () => {
      this.fireButtonHeld = false;
    };
    this.fireButton.on('pointerup', release);
    this.fireButton.on('pointerout', release);
    this.fireButton.on('pointerupoutside', release);
  }

  private setTouchControlsVisible(visible: boolean) {
    this.joystick.base.setVisible(visible);
    this.joystick.thumb.setVisible(visible);
    this.fireButton.setVisible(visible);
    this.fireLabel.setVisible(visible);
  }

  private createGameOver() {
    const { width, height } = this.scale;
    this.overlay = this.add.rectangle(width / 2, height / 2, width, height, 0x000000, 0.62).setScrollFactor(0).setDepth(30).setVisible(false);
    this.overTitle = this.add
      .text(width / 2, height / 2 - 70, 'GAME OVER', { fontFamily: 'Courier New, monospace', fontSize: '54px', color: '#ffffff' })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(31)
      .setVisible(false);
    this.overScore = this.add
      .text(width / 2, height / 2, '', { fontFamily: 'Courier New, monospace', fontSize: '28px', color: '#d6ecff' })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(31)
      .setVisible(false);
    this.overHint = this.add
      .text(width / 2, height / 2 + 56, 'Tap or press SPACE to play again', {
        fontFamily: 'Courier New, monospace',
        fontSize: '22px',
        color: '#ffffff',
      })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(31)
      .setVisible(false);
  }

  private hideGameOver() {
    this.overlay.setVisible(false);
    this.overTitle.setVisible(false);
    this.overScore.setVisible(false);
    this.overHint.setVisible(false);
  }

  private paintPowerUpTextures() {
    this.paintToken('rapid', 0xf0b429, 'R');
    this.paintToken('shield', 0x2aa8d0, 'S');
    this.paintToken('spread', 0xd24b9a, 'W');
  }

  private paintToken(key: string, color: number, glyph: string) {
    const size = 40;
    const texture = this.make.renderTexture({ width: size, height: size }, false);
    const gfx = this.make.graphics({}, false);
    gfx.fillStyle(color, 1);
    gfx.fillCircle(size / 2, size / 2, 16);
    gfx.lineStyle(2, 0xffffff, 1);
    gfx.strokeCircle(size / 2, size / 2, 16);
    texture.draw(gfx);
    const letter = this.make.text(
      {
        text: glyph,
        style: { fontFamily: 'Courier New, monospace', fontSize: '18px', color: '#ffffff', fontStyle: 'bold' },
      },
      false,
    );
    letter.setOrigin(0.5);
    texture.draw(letter, size / 2, size / 2);
    texture.saveTexture(key);
    gfx.destroy();
    letter.destroy();
    texture.destroy();
  }
}
