import Phaser from 'phaser';
import { ensureGameSounds, PICKUP_SFX, playSfx, playStageMusic, preloadGameAudio, STAGE_MUSIC, stopMusic, unlockAudio } from './audio';
import { DEBUG_BUILD, DEBUG_GOLD } from './debug';
import { captureMenuKeys } from './keys';
import { cubeById, cubeForWave, cubesThroughSector, DataCubeDef, isLastSector, RETURN_TO_PORT, SECTORS, sectorById, slotsFor } from './campaign';
import { Enemy, IncomingShot, threatRank } from './Enemy';
import { GAME_TITLE, HOW_TO_TITLE } from './brand';
import { HangarTab, HangarView, hangarPreviewFromLoadout } from './HangarView';
import { HowToView } from './HowToView';
import { StoryView } from './StoryView';
import type { StoryPage } from './story';
import {
  frameForPips,
  HEART_MAX_COUNT,
  HEART_PIPS,
  HEART_START_COUNT,
  HEART_START_HP,
  heartMaxHp,
  pipsForHeart,
} from './hearts';
import {
  freshLoadout,
  GUN_COOLDOWN_MS,
  HEART_COST,
  HULLS,
  HullId,
  hullSpec,
  Loadout,
  MAGNET_COST,
  nextGunCost,
  nextWingGunCost,
  ownsHull,
  SHIELD_COST,
  SHIELD_MAX,
  SHIELD_RECHARGE_MS,
  SPREAD_COST,
  WING_SLOT_COST,
} from './loadout';
import { DataCube, CubeGroup } from './CubeGroup';
import { Gold, GoldGroup } from './GoldGroup';
import { SkyDressing } from './SkyDressing';
import { SpaceDust } from './SpaceDust';
import { StarField } from './StarField';
import { LaserGroup, PlayerLaser } from './LaserGroup';
import {
  DropContext,
  POWER_UP_DURATION_MS,
  PowerUp,
  PowerUpGroup,
  PowerUpKind,
  TimedPowerUpKind,
} from './PowerUpGroup';
import { ensureTrixelTextures } from './Trixels/bake';
import { PixelMenu } from './PixelMenu';
import { spinView } from './spinView';
import { currentHeading, PlayHeading, setHeading } from './viewState';
import {
  enemyBounds,
  fromField,
  headingAngle,
  headingVec,
  projectPoint,
  remapPoint,
  rotateVel,
  shipHome,
  wallRect,
} from './layout';
import {
  claimHighScoreSession,
  cycleInitialChar,
  INITIAL_LENGTH,
  qualifiesForHighScore,
  refreshHighScores,
  submitHighScore,
} from './highScores';
import { gameSizeForViewport, headingFromOrientation, onOrientationChange, wantsTouchControls } from './device';
import { applySound, cycleVolume, loadSettings, saveSettings, volumeLabel } from './settings';
import { TouchControls } from './TouchControls';
import { PixelLabel } from './Trixels/label';
import { COLOR, hex, SKY_HEX } from './Trixels/palette';
import { TurretLaser, TurretLaserGroup } from './TurretLaserGroup';
import { WingBay } from './WingBay';

type Mode = 'play' | 'wave' | 'over';

const RAPID_COOLDOWN_MS = 90;
const SHOT_SPEED = 640;

export class PlayScene extends Phaser.Scene {
  private mode: Mode = 'play';
  private score = 0;
  private level = 1;
  private hp = HEART_START_HP;
  heartCount = HEART_START_COUNT;
  private nextFireAt = 0;
  private invulnerableUntil = 0;
  private buffUntil: Record<TimedPowerUpKind, number> = { rapid: 0, shield: 0, spread: 0 };

  private farTile!: Phaser.GameObjects.TileSprite;
  private stars!: StarField;
  private sky!: SkyDressing;
  dust!: SpaceDust;
  private ship!: Phaser.Physics.Arcade.Image;
  wings!: WingBay;
  private thruster!: Phaser.GameObjects.Sprite;
  private wall!: Phaser.GameObjects.Rectangle;
  private enemies!: Phaser.Physics.Arcade.Group;
  lasers!: LaserGroup;
  private turretLasers!: TurretLaserGroup;
  private powerUps!: PowerUpGroup;
  private golds!: GoldGroup;
  private cubes!: CubeGroup;
  private hearts: Phaser.GameObjects.Sprite[] = [];
  private scoreText!: PixelLabel;
  private goldText!: PixelLabel;
  private levelText!: PixelLabel;
  private buffText!: PixelLabel;
  private banner!: PixelLabel;
  private shieldGfx!: Phaser.GameObjects.Graphics;
  private overlay!: Phaser.GameObjects.Rectangle;
  private overTitle!: PixelLabel;
  private overScore!: PixelLabel;
  private overInitialsPrompt!: PixelLabel;
  private overInitialsText!: PixelLabel;
  private overInitialsHint!: PixelLabel;
  private cursorKeys!: Phaser.Types.Input.Keyboard.CursorKeys;
  private overReadyAt = 0;
  private turnHeld = false;
  private acceptRestartKey = false;
  private enteringInitials = false;
  private initialChars: string[] = ['A', 'A', 'A'];
  private initialCursor = 0;
  private waveEvent?: Phaser.Time.TimerEvent;
  private laserSound!: Phaser.Sound.BaseSound;
  private explodeSound!: Phaser.Sound.BaseSound;
  private hitSound!: Phaser.Sound.BaseSound;
  overlayKind: 'none' | 'pause' | 'settings' | 'shop' | 'howto' | 'story' | 'data' = 'none';
  private shopReadyAt = 0;
  private readonly menuEvents = new WeakSet<KeyboardEvent>();
  private storyReadyAt = 0;
  storyPhase: 'brief' | 'win' | 'cube' = 'brief';
  private archiveFrom: 'hangar' | 'win' = 'hangar';
  unreadCubes: string[] = [];
  collectedCubes: string[] = [];
  private pendingCube: DataCubeDef | undefined;
  private readingCube: DataCubeDef | undefined;
  shieldHp = 0;
  private shieldRechargeAt = 0;
  sector = 1;
  private bootSector = 1;
  private bootUnlockCubes = false;
  waveIndex = 0;
  musicKey = 'overview';
  musicPlaying = false;
  lastSfx = '';
  private skyScroll = 1;
  private pauseDim!: Phaser.GameObjects.Rectangle;
  private pauseTitle!: PixelLabel;
  private pauseMenu!: PixelMenu;
  private settingsMenu!: PixelMenu;
  hangar!: HangarView;
  private dataMenu!: PixelMenu;
  private cubeIcons: Phaser.GameObjects.Sprite[] = [];
  private overMenu!: PixelMenu;
  private howTo!: HowToView;
  private howToBack!: PixelMenu;
  private howToFrom: 'over' | 'pause' = 'over';
  private story!: StoryView;
  private storyPages: StoryPage[] = [];
  private storyIndex = 0;
  private storyTitle = '';
  loadout: Loadout = freshLoadout();
  private turning = false;
  private playHeading: PlayHeading = currentHeading();
  viewFacing: 'right' | 'up' = currentHeading();
  private touch: TouchControls | null = null;
  private unbindOrientation: (() => void) | null = null;
  private pendingOrientation: PlayHeading | null = null;

  constructor() {
    super('play');
  }

  init(data?: { sector?: number; unlockCubes?: boolean }) {
    const sector = Number(data?.sector ?? 1);
    this.bootSector = Number.isFinite(sector) ? Math.max(1, Math.min(SECTORS.length, Math.floor(sector))) : 1;
    this.bootUnlockCubes = Boolean(data?.unlockCubes);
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
    this.stars = new StarField(this);
    this.dust = new SpaceDust(this);
    this.sky = new SkyDressing(this);
    this.createAudio();

    this.wall = this.add.rectangle(width * 0.38, height / 2, 28, height, 0x000000, 0);
    this.physics.add.existing(this.wall, true);

    this.ship = this.physics.add.image(150, height / 2, 'ship-keel');
    this.ship.setCollideWorldBounds(true);
    this.ship.setDepth(6);
    const shipBody = this.ship.body as Phaser.Physics.Arcade.Body;
    shipBody.setSize(this.ship.width * 0.7, this.ship.height * 0.55, true);
    this.thruster = this.add.sprite(this.ship.x, this.ship.y, 'thrusters').setDepth(5);
    this.wings = new WingBay(this);
    this.shieldGfx = this.add.graphics().setDepth(7);

    this.lasers = new LaserGroup(this);
    this.turretLasers = new TurretLaserGroup(this);
    this.powerUps = new PowerUpGroup(this);
    this.golds = new GoldGroup(this);
    this.cubes = new CubeGroup(this);
    this.enemies = this.physics.add.group({
      classType: Enemy,
      maxSize: 24,
      runChildUpdate: false,
    });
    this.enemies.createMultiple({
      classType: Enemy,
      frameQuantity: 24,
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
    this.physics.add.overlap(this.golds, this.ship, (object1, object2) => {
      const nugget = this.fromGroup(this.golds, object1, object2) as Gold | null;
      if (nugget) {
        this.collectGold(nugget);
      }
    });
    this.physics.add.overlap(this.cubes, this.ship, (object1, object2) => {
      const cube = this.fromGroup(this.cubes, object1, object2) as DataCube | null;
      if (cube) {
        this.collectCube(cube);
      }
    });

    this.createHud();
    this.createGameOver();
    this.createPause();
    this.cursorKeys = this.input.keyboard!.createCursorKeys();

    captureMenuKeys(this);
    this.touch?.destroy();
    this.touch = null;
    this.unbindOrientation?.();
    this.unbindOrientation = null;
    if (wantsTouchControls()) {
      setHeading(headingFromOrientation());
      this.playHeading = currentHeading();
      this.viewFacing = this.playHeading;
      this.touch = new TouchControls(this, () => this.openPause());
      this.unbindOrientation = onOrientationChange(() => {
        this.syncViewToOrientation();
      });
      this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
        this.unbindOrientation?.();
        this.unbindOrientation = null;
      });
    }
    this.startRun({ sector: this.bootSector, unlockCubes: this.bootUnlockCubes });
    this.input.keyboard?.on('keydown', this.onMenuKey, this);
    this.input.keyboard?.on('keydown-A', this.onTurnKey, this);
    this.input.keyboard?.on('keyup-A', this.onTurnKeyUp, this);
  }

  update() {
    this.placeThruster();
    if (this.overlayKind !== 'shop') {
      this.hangar.ensurePreviewHidden();
    }
    this.touch?.setCombatActive(this.mode === 'play' && this.overlayKind === 'none' && !this.turning);
    if (this.pendingOrientation && !this.turning && this.overlayKind === 'none' && this.mode === 'play') {
      this.pendingOrientation = null;
      this.syncViewToOrientation();
    }
    this.wings.sync(this.loadout, this.heading(), this.ship.x, this.ship.y, this.ship.visible && this.overlayKind === 'none');
    if (this.turning || this.overlayKind !== 'none') {
      this.ship.setVelocity(0, 0);
      return;
    }

    const drift = headingVec(this.heading());
    this.farTile.tilePositionX += drift.x * this.skyScroll;
    this.farTile.tilePositionY += drift.y * this.skyScroll;
    this.stars.scroll(drift.x * this.skyScroll, drift.y * this.skyScroll);
    this.dust.scroll(drift.x * this.skyScroll, drift.y * this.skyScroll);
    this.sky.update(this.time.now, this.game.loop.delta);
    if (this.ship.visible) {
      this.thruster.play('thrust', true);
    }
    this.drawShield();
    this.updateBuffText();

    if (this.mode === 'over') {
      this.ship.setVelocity(0, 0);
      if (!this.enteringInitials) {
        this.watchRestartKey();
      }
      return;
    }

    this.moveShip();
    this.rechargeShield();
    if (this.mode === 'play') {
      this.tryFire();
      this.wings.tryFire(this.loadout, this.heading(), this.time.now, this.lasers);
      this.updateEnemies();
      if (this.loadout.magnet) {
        this.golds.pullToward(this.ship.x, this.ship.y, this.time.now);
      }
    }
  }

  private startRun(options?: { sector?: number; unlockCubes?: boolean }) {
    this.mode = 'play';
    this.score = 0;
    this.sector = Math.max(1, Math.min(SECTORS.length, Math.floor(options?.sector ?? 1)));
    this.level = this.sector;
    this.waveIndex = 0;
    this.hp = HEART_START_HP;
    this.heartCount = HEART_START_COUNT;
    this.buffUntil = { rapid: 0, shield: 0, spread: 0 };
    this.nextFireAt = 0;
    this.invulnerableUntil = 0;
    this.acceptRestartKey = false;
    this.waveEvent?.remove(false);
    this.scoreText.setText('0');
    this.syncStageHud();
    this.syncHearts();
    this.hideGameOver();
    this.closeMenus();
    this.banner.setVisible(false);
    this.powerUps.resetPity();
    this.loadout = freshLoadout();
    this.applyShipArt();
    this.wings.hide();
    this.unreadCubes = [];
    this.collectedCubes = [];
    this.pendingCube = undefined;
    this.readingCube = undefined;
    this.archiveFrom = 'hangar';
    this.shieldHp = 0;
    this.shieldRechargeAt = 0;
    if (options?.unlockCubes) {
      this.grantDebugCubesThrough(this.sector);
    }
    this.syncGoldHud();
    this.playHeading = currentHeading();
    this.viewFacing = this.playHeading;
    this.applyLayout();
    const home = shipHome(this.heading(), this.scale.width, this.scale.height);
    this.ship.setPosition(home.x, home.y);
    this.ship.setVisible(true);
    this.thruster.setVisible(true);
    this.ship.setVelocity(0, 0);
    this.clearActors();
    this.cueMusic();
    this.applySky();
    void claimHighScoreSession();
    this.openStory('brief');
  }

  private grantDebugCubesThrough(sectorId: number) {
    for (const cube of cubesThroughSector(sectorId)) {
      if (!this.collectedCubes.includes(cube.id)) {
        this.collectedCubes.push(cube.id);
      }
      if (!this.unreadCubes.includes(cube.id)) {
        this.unreadCubes.push(cube.id);
      }
    }
  }

  private spawnWave() {
    const sector = sectorById(this.sector);
    const wave = sector.waves[this.waveIndex] ?? sector.waves[0];
    const cube = cubeForWave(this.sector, this.waveIndex);
    this.pendingCube = cube && !this.collectedCubes.includes(cube.id) ? cube : undefined;
    const slots = slotsFor(wave.ships.length, wave.formation);
    const { width, height } = this.scale;
    const heading = this.heading();
    const now = this.time.now;
    this.applySky();
    this.syncStageHud();
    if (wave.formation === 'boss') {
      this.banner.setText(wave.name);
      this.banner.setVisible(true);
      this.time.delayedCall(900, () => this.banner.setVisible(false));
    } else {
      this.banner.setVisible(false);
    }
    wave.ships.forEach((kind, index) => {
      const enemy = this.enemies.getFirstDead(false) as Enemy | null;
      if (!enemy) {
        return;
      }
      const slot = slots[index] ?? { across: 0.5, depth: 0.62 };
      const home = fromField(slot.depth, slot.across, heading, width, height);
      const start = fromField(1.08 + index * 0.03, slot.across, heading, width, height);
      enemy.arm(kind, threatRank(this.sector, this.waveIndex), start.x, start.y, home.x, home.y, now, heading);
    });
  }

  private playBounds() {
    return enemyBounds(this.heading(), this.scale.width, this.scale.height);
  }

  private updateEnemies() {
    const bounds = this.playBounds();
    const now = this.time.now;
    const delta = this.game.loop.delta;
    const shots: IncomingShot[] = [];
    this.lasers.getChildren().forEach((child) => {
      const laser = child as PlayerLaser;
      if (!laser.active) {
        return;
      }
      const body = laser.body as Phaser.Physics.Arcade.Body | null;
      shots.push({
        x: laser.x,
        y: laser.y,
        vx: body?.velocity.x ?? 0,
        vy: body?.velocity.y ?? 0,
      });
    });
    this.enemies.getChildren().forEach((child) => {
      const enemy = child as Enemy;
      if (!enemy.active) {
        return;
      }
      enemy.steer(this.ship.x, this.ship.y, now, delta, bounds, shots);
      enemy.tryFire(this.turretLasers, this.ship.x, this.ship.y, now);
    });
  }

  private clearActors() {
    this.silenceGroup(this.enemies);
    this.silenceGroup(this.lasers);
    this.silenceGroup(this.turretLasers);
    this.silenceGroup(this.powerUps);
    this.silenceGroup(this.golds);
    this.silenceGroup(this.cubes);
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
    if (this.touch && (this.touch.moveX !== 0 || this.touch.moveY !== 0)) {
      vx = this.touch.moveX;
      vy = this.touch.moveY;
    } else if (vx !== 0 && vy !== 0) {
      const scale = 1 / Math.SQRT2;
      vx *= scale;
      vy *= scale;
    }
    const speed = hullSpec(this.loadout.hull).speed;
    this.ship.setVelocity(vx * speed, vy * speed);
  }

  private tryFire() {
    if (!this.wantsFire() || this.time.now < this.nextFireAt) {
      return;
    }
    const spec = hullSpec(this.loadout.hull);
    const cooldown = this.hasBuff('rapid')
      ? RAPID_COOLDOWN_MS
      : Math.round(GUN_COOLDOWN_MS[this.loadout.gun] * spec.fireScale);
    this.nextFireAt = this.time.now + cooldown;
    this.shoot();
  }

  private wantsFire() {
    return this.cursorKeys.space.isDown || Boolean(this.touch?.firing);
  }

  private shoot() {
    const forward = headingVec(this.heading());
    const perp = { x: -forward.y, y: forward.x };
    const x = this.ship.x + forward.x * this.ship.width * 0.46;
    const y = this.ship.y + forward.y * this.ship.height * 0.46;
    this.lasers.fire(x, y, forward.x * SHOT_SPEED, forward.y * SHOT_SPEED);
    if (this.hasBuff('spread') || this.loadout.spread || hullSpec(this.loadout.hull).spread) {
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
    this.bankKill(x, y, points);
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
    this.hurtShip(laser.power);
  }

  hurtShip(pips = 1) {
    if (this.time.now < this.invulnerableUntil) {
      return;
    }
    this.invulnerableUntil = this.time.now + 500;
    this.hitSound.play();
    this.cameras.main.shake(140, 0.007);
    if (this.hasBuff('shield')) {
      this.cameras.main.flash(90, 90, 220, 255, false);
      return;
    }
    let left = Math.max(1, pips);
    let soaked = false;
    while (left > 0 && this.loadout.shield && this.shieldHp > 0) {
      this.shieldHp -= 1;
      this.shieldRechargeAt = this.time.now + SHIELD_RECHARGE_MS;
      left -= 1;
      soaked = true;
    }
    if (soaked) {
      this.cameras.main.flash(90, 90, 220, 255, false);
    }
    while (left > 0 && this.hp > 0) {
      this.applyDamage();
      left -= 1;
    }
  }

  private rechargeShield() {
    if (!this.loadout.shield || this.shieldHp >= SHIELD_MAX || this.mode === 'over') {
      return;
    }
    if (this.time.now < this.shieldRechargeAt) {
      return;
    }
    this.shieldHp += 1;
    this.shieldRechargeAt = this.time.now + SHIELD_RECHARGE_MS;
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

  collectPowerUp(pickup: PowerUp) {
    if (!pickup.active || this.mode === 'over') {
      return;
    }
    const kind = pickup.kind;
    pickup.disableBody(true, true);
    this.lastSfx = PICKUP_SFX.power;
    playSfx(this, PICKUP_SFX.power);
    if (kind === 'heart') {
      this.addHeartContainer();
      this.toast(this.ship.x, this.ship.y - 36, this.buffLabel(kind), this.buffColor(kind));
      return;
    }
    this.buffUntil[kind] = this.time.now + POWER_UP_DURATION_MS[kind];
    this.toast(this.ship.x, this.ship.y - 36, this.buffLabel(kind), this.buffColor(kind));
    this.updateBuffText();
  }

  collectGold(nugget: Gold) {
    if (!nugget.active || this.mode === 'over') {
      return;
    }
    this.loadout.credits += nugget.value;
    nugget.disableBody(true, true);
    this.lastSfx = PICKUP_SFX.gold;
    playSfx(this, PICKUP_SFX.gold);
    this.syncGoldHud();
  }

  collectCube(cube: DataCube) {
    if (!cube.active || this.mode === 'over') {
      return;
    }
    const id = cube.cubeId;
    cube.disableBody(true, true);
    if (!id || this.collectedCubes.includes(id)) {
      return;
    }
    this.collectedCubes.push(id);
    this.unreadCubes.push(id);
    this.lastSfx = PICKUP_SFX.cube;
    playSfx(this, PICKUP_SFX.cube);
    this.toast(this.ship.x, this.ship.y - 36, 'DATA', hex(COLOR.glass));
  }

  defeatEnemy(enemy: Enemy) {
    if (!enemy.active) {
      return;
    }
    const x = enemy.x;
    const y = enemy.y;
    const points = enemy.score;
    enemy.hideHealthBar();
    enemy.disableBody(true, true);
    this.bankKill(x, y, points);
  }

  private bankKill(x: number, y: number, points: number) {
    this.explodeAt(x, y);
    this.score += points;
    this.scoreText.setText(String(this.score));
    this.golds.drop(x, y, points, this.time.now, this.heading());
    if (this.pendingCube) {
      this.cubes.drop(x, y, this.pendingCube.id, this.heading());
      this.pendingCube = undefined;
    }
    this.powerUps.tryDrop(x, y, this.dropContext());
    if (this.enemies.countActive(true) === 0) {
      this.beginNextWave();
    }
  }

  dropContext(): DropContext {
    const spec = hullSpec(this.loadout.hull);
    const kinds: PowerUpKind[] = [];
    if (this.heartCount < HEART_MAX_COUNT) {
      kinds.push('heart');
    }
    if (!this.loadout.spread && !spec.spread && !this.hasBuff('spread')) {
      kinds.push('spread');
    }
    if (!this.loadout.shield && !this.hasBuff('shield')) {
      kinds.push('shield');
    }
    const cooldown = Math.round(GUN_COOLDOWN_MS[this.loadout.gun] * spec.fireScale);
    if (!this.hasBuff('rapid') && cooldown > RAPID_COOLDOWN_MS) {
      kinds.push('rapid');
    }
    return { level: this.level, heading: this.heading(), kinds };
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
    this.waveEvent?.remove(false);
    const sector = sectorById(this.sector);
    if (this.waveIndex >= sector.waves.length - 1) {
      this.completeSector();
      return;
    }
    this.waveIndex += 1;
    this.syncStageHud();
    this.waveEvent = this.time.delayedCall(800, () => {
      this.spawnWave();
      this.mode = 'play';
    });
  }

  private completeSector() {
    this.banner.setVisible(false);
    if (isLastSector(this.sector)) {
      this.openStory('win');
      return;
    }
    this.sector += 1;
    this.level = this.sector;
    this.waveIndex = 0;
    this.applySky();
    this.cueMusic();
    this.syncStageHud();
    this.openStory('brief');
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
    this.wings.hide();
    this.shieldGfx.clear();
    this.banner.setVisible(false);
    this.overlay.setVisible(true);
    this.overTitle.setText('GAME OVER');
    this.overTitle.setVisible(true);
    this.overScore.setText(`SCORE ${this.score}`);
    this.overScore.setVisible(true);
    this.overReadyAt = this.time.now + 450;
    void this.offerHighScoreIfNeeded();
  }

  private async offerHighScoreIfNeeded() {
    await refreshHighScores();
    if (this.mode !== 'over') {
      return;
    }
    if (qualifiesForHighScore(this.score)) {
      this.beginInitialsEntry();
    } else {
      this.overMenu.setVisible(true);
    }
  }

  private beginInitialsEntry() {
    this.enteringInitials = true;
    this.initialChars = ['A', 'A', 'A'];
    this.initialCursor = 0;
    this.overMenu.setVisible(false);
    this.overInitialsPrompt.setVisible(true);
    this.overInitialsHint.setVisible(true);
    this.refreshInitialsLabel();
    this.overInitialsText.setVisible(true);
  }

  private refreshInitialsLabel() {
    const marks = this.initialChars.map((char, index) => (index === this.initialCursor ? `>${char}<` : ` ${char} `));
    this.overInitialsText.setText(marks.join(''));
  }

  private handleInitialsKey(event: KeyboardEvent) {
    if (event.repeat) {
      return;
    }
    const code = event.code || event.key;
    if (code === 'ArrowLeft' || code === 'Left' || event.keyCode === 37) {
      this.initialCursor = (this.initialCursor + INITIAL_LENGTH - 1) % INITIAL_LENGTH;
      this.refreshInitialsLabel();
      return;
    }
    if (code === 'ArrowRight' || code === 'Right' || event.keyCode === 39) {
      this.initialCursor = (this.initialCursor + 1) % INITIAL_LENGTH;
      this.refreshInitialsLabel();
      return;
    }
    if (code === 'ArrowUp' || code === 'Up' || code === 'KeyW' || event.keyCode === 38) {
      this.initialChars[this.initialCursor] = cycleInitialChar(this.initialChars[this.initialCursor], 1);
      this.refreshInitialsLabel();
      return;
    }
    if (code === 'ArrowDown' || code === 'Down' || code === 'KeyS' || event.keyCode === 40) {
      this.initialChars[this.initialCursor] = cycleInitialChar(this.initialChars[this.initialCursor], -1);
      this.refreshInitialsLabel();
      return;
    }
    if (code === 'Backspace' || event.keyCode === 8) {
      this.initialCursor = Math.max(0, this.initialCursor - 1);
      this.refreshInitialsLabel();
      return;
    }
    if (/^[a-zA-Z]$/.test(event.key)) {
      this.initialChars[this.initialCursor] = event.key.toUpperCase();
      this.initialCursor = Math.min(INITIAL_LENGTH - 1, this.initialCursor + 1);
      this.refreshInitialsLabel();
      return;
    }
    if (code === 'Enter' || code === 'Space' || code === ' ' || event.keyCode === 13 || event.keyCode === 32) {
      this.finishInitialsEntry(true);
    }
  }

  private finishInitialsEntry(save: boolean) {
    if (!this.enteringInitials) {
      return;
    }
    this.enteringInitials = false;
    this.overInitialsPrompt.setVisible(false);
    this.overInitialsText.setVisible(false);
    this.overInitialsHint.setVisible(false);
    const initials = this.initialChars.join('');
    const score = this.score;
    const done = () => {
      // Submit is async; the player may already have left for TITLE.
      if (this.mode !== 'over' || !this.sys.isActive()) {
        return;
      }
      this.overMenu.setVisible(true);
      this.overReadyAt = this.time.now + 450;
      this.acceptRestartKey = false;
    };
    if (save) {
      void submitHighScore(initials, score).then(done, done);
      return;
    }
    done();
  }

  private watchRestartKey() {
    const held = this.cursorKeys.space.isDown;
    if (!held && this.time.now >= this.overReadyAt) {
      this.acceptRestartKey = true;
    }
    if (this.acceptRestartKey && held) {
      this.startRun();
    }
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
    if (!this.ship.visible) {
      return;
    }
    const timed = this.hasBuff('shield');
    const fitted = this.loadout.shield && this.shieldHp > 0;
    if (!timed && !fitted) {
      return;
    }
    const alpha = timed ? 0.95 : 0.35 + (this.shieldHp / SHIELD_MAX) * 0.55;
    this.shieldGfx.lineStyle(timed ? 3 : 2, Phaser.Display.Color.GetColor(...COLOR.glass), alpha);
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
      this.cueMusic();
    });
    this.input.keyboard?.once('keydown', () => {
      unlockAudio(this);
      this.cueMusic();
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
    this.pauseMenu = new PixelMenu(this, width / 2 - 90, height / 2 - 40, []);
    this.pauseMenu.setVisible(false);
    this.settingsMenu = new PixelMenu(this, width / 2 - 110, height / 2 - 20, this.settingsItems());
    this.settingsMenu.setVisible(false);
    this.hangar = new HangarView(this, {
      itemsFor: (tab) => this.hangarItems(tab),
      gold: () => this.loadout.credits,
      preview: (tab, itemId) => hangarPreviewFromLoadout(this.loadout, tab, itemId),
      blurb: (tab, itemId) => this.hangarBlurb(tab, itemId),
    });
    this.dataMenu = new PixelMenu(this, width / 2 - 110, height / 2 - 64, [], 2, 30);
    this.dataMenu.setVisible(false);
    for (let index = 0; index < 8; index += 1) {
      const icon = this.add.sprite(48 + index * 28, 88, 'cube').setScrollFactor(0).setDepth(202).setVisible(false);
      this.cubeIcons.push(icon);
    }
    this.howToBack = new PixelMenu(this, width / 2 - 40, height - 88, [
      { id: 'back', text: () => 'BACK', activate: () => this.closeHowTo() },
    ]);
    this.howToBack.setVisible(false);
    this.howTo = new HowToView(this);
    this.story = new StoryView(this, () => {
      if (this.overlayKind === 'story' && this.storyIndex > 0) {
        this.storyIndex--;
        this.showStoryPage();
      }
    });
  }

  private onMenuKey(event: KeyboardEvent) {
    // Phaser replays its queue when another key arrives in the same frame.
    // Never let one physical press act on two pages (or on the next menu).
    if (this.menuEvents.has(event)) return;
    this.menuEvents.add(event);
    if (this.overlayKind === 'howto') {
      if (this.isPauseKey(event)) {
        this.closeHowTo();
        return;
      }
      this.howToBack.handleKey(event);
      return;
    }
    if (this.overlayKind === 'story') {
      if (!event.repeat && this.time.now >= this.storyReadyAt) {
        this.story.handleKey(event);
      }
      return;
    }
    if (this.overlayKind === 'shop') {
      if (this.time.now >= this.shopReadyAt) {
        this.hangar.handleKey(event);
      }
      return;
    }
    if (this.overlayKind === 'data') {
      if (!event.repeat) this.dataMenu.handleKey(event);
      return;
    }
    if (this.isPauseKey(event)) {
      if (this.overlayKind === 'settings') {
        this.openPause();
        return;
      }
      if (this.overlayKind === 'pause') {
        this.resumePlay();
        return;
      }
      if (this.mode === 'over' && this.enteringInitials) {
        this.finishInitialsEntry(false);
        return;
      }
      if (this.mode === 'over') {
        this.quitToTitle();
        return;
      }
      this.openPause();
      return;
    }
    if (this.mode === 'over' && this.enteringInitials) {
      this.handleInitialsKey(event);
      return;
    }
    if (this.mode === 'over') {
      this.overMenu.handleKey(event);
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
    if (this.overlayKind !== 'none' || this.turning) {
      return;
    }
  }

  private openPause() {
    if (this.mode === 'over' || this.overlayKind === 'shop' || this.overlayKind === 'story' || this.overlayKind === 'data') {
      return;
    }
    this.overlayKind = 'pause';
    this.hushMusic();
    this.physics.world.pause();
    this.pauseDim.setVisible(true);
    this.hideHowTo();
    this.pauseTitle.image.setPosition(this.scale.width / 2, this.scale.height / 2 - 120);
    this.pauseTitle.setText('PAUSED');
    this.pauseTitle.setVisible(true);
    this.settingsMenu.setVisible(false);
    this.pauseMenu.setItems(this.pauseItems());
    this.pauseMenu.setVisible(true);
  }

  private pauseItems() {
    const items = [
      { id: 'resume', text: () => 'RESUME', activate: () => this.resumePlay() },
      { id: 'howto', text: () => HOW_TO_TITLE, activate: () => this.openHowTo('pause') },
      { id: 'settings', text: () => 'SETTINGS', activate: () => this.openSettings() },
    ];
    if (DEBUG_BUILD) {
      items.push(
        { id: 'boss', text: () => 'SKIP TO BOSS', activate: () => this.debugSkipToBoss() },
        { id: 'next', text: () => 'NEXT SECTOR', activate: () => this.debugNextSector() },
        { id: 'gold', text: () => `GOLD ${DEBUG_GOLD}`, activate: () => this.debugAddGold() },
      );
    }
    items.push({ id: 'title', text: () => 'TITLE', activate: () => this.quitToTitle() });
    return items;
  }

  debugSkipToBoss() {
    if (!DEBUG_BUILD) {
      return;
    }
    this.waveEvent?.remove(false);
    this.clearActors();
    this.banner.setVisible(false);
    this.closeMenus();
    this.physics.world.resume();
    this.startWave(sectorById(this.sector).waves.length - 1);
    this.cueMusic();
  }

  debugNextSector() {
    if (!DEBUG_BUILD) {
      return;
    }
    this.waveEvent?.remove(false);
    this.clearActors();
    this.banner.setVisible(false);
    this.closeMenus();
    this.completeSector();
    if (this.mode !== 'over' && this.overlayKind === 'story') {
      this.grantDebugCubesThrough(this.sector);
    }
  }

  debugAddGold() {
    if (!DEBUG_BUILD) {
      return;
    }
    this.loadout.credits += DEBUG_GOLD;
    this.syncGoldHud();
  }

  private openSettings() {
    this.overlayKind = 'settings';
    this.pauseTitle.setText('SETTINGS');
    this.pauseTitle.setVisible(true);
    this.pauseDim.setVisible(true);
    this.pauseMenu.setVisible(false);
    this.settingsMenu.setItems(this.settingsItems());
    this.settingsMenu.setVisible(true);
  }

  private resumePlay() {
    this.closeMenus();
    this.cueMusic();
  }

  private closeMenus() {
    this.overlayKind = 'none';
    this.pauseDim.setVisible(false);
    this.pauseTitle.image.setPosition(this.scale.width / 2, this.scale.height / 2 - 120);
    this.pauseTitle.setVisible(false);
    this.pauseMenu.setVisible(false);
    this.settingsMenu.setVisible(false);
    this.hangar.setVisible(false);
    this.dataMenu.setVisible(false);
    this.hideCubeIcons();
    this.hideHowTo();
    this.story.hide();
    if (!this.turning && this.physics.world.isPaused) {
      this.physics.world.resume();
    }
  }

  flyFromHangar() {
    if (this.overlayKind !== 'shop') {
      return;
    }
    this.closeMenus();
    this.hangar.ensurePreviewHidden();
    this.nextFireAt = this.time.now + 280;
    this.applyShipArt();
    this.ship.setVisible(true);
    this.thruster.setVisible(true);
    this.wings.snap(this.loadout, this.heading(), this.ship.x, this.ship.y);
    if (this.loadout.shield) {
      this.shieldHp = SHIELD_MAX;
      this.shieldRechargeAt = this.time.now + SHIELD_RECHARGE_MS;
    }
    this.spawnWave();
    this.mode = 'play';
  }

  continueStory() {
    if (this.overlayKind !== 'story') {
      return;
    }
    if (this.storyIndex + 1 < this.storyPages.length) {
      this.storyIndex++;
      this.showStoryPage();
      return;
    }
    if (this.storyPhase === 'cube') {
      const id = this.readingCube?.id;
      this.unreadCubes = this.unreadCubes.filter((item) => item !== id);
      this.readingCube = undefined;
      this.openDataMenu(this.archiveFrom);
      return;
    }
    if (this.storyPhase === 'brief') {
      this.openShop(sectorById(this.sector).name);
      return;
    }
    this.openVictory();
  }

  private tryFlyFromHangar() {
    if (this.time.now < this.shopReadyAt) {
      return;
    }
    this.flyFromHangar();
  }

  private openStory(phase: 'brief' | 'win' | 'cube', index = 0) {
    const sector = sectorById(this.sector);
    if (phase === 'cube') {
      if (!this.readingCube) return;
      this.storyTitle = this.readingCube.title;
      this.storyPages = [this.readingCube.entry];
    } else {
      this.storyTitle = phase === 'win' ? GAME_TITLE : sector.name;
      this.storyPages = phase === 'win' ? RETURN_TO_PORT : sector.brief;
    }
    this.storyIndex = index;
    this.storyPhase = phase;
    this.overlayKind = 'story';
    this.mode = 'wave';
    this.storyReadyAt = this.time.now + 400;
    this.physics.world.pause();
    this.pauseDim.setVisible(true);
    this.pauseTitle.setVisible(false);
    this.pauseMenu.setVisible(false);
    this.settingsMenu.setVisible(false);
    this.hangar.setVisible(false);
    this.dataMenu.setVisible(false);
    this.hideHowTo();
    this.hideCubeIcons();
    this.showStoryPage();
  }

  private showStoryPage() {
    const atPort = this.storyPhase === 'win' && this.storyIndex === this.storyPages.length - 1;
    this.story.show(this.storyTitle, this.storyPages, this.storyIndex,
      this.storyPhase === 'brief' ? 'ENTER HANGAR' : this.storyPhase === 'cube' ? 'BACK TO DATA' : 'FINISH',
      () => this.continueStory(), atPort && this.collectedCubes.length ? () => this.openDataMenu('win') : undefined);
  }

  cueMusic() {
    playStageMusic(this, this.sector);
    this.musicKey = STAGE_MUSIC[sectorById(this.sector).music];
    this.musicPlaying = true;
  }

  hushMusic() {
    stopMusic(this);
    this.musicPlaying = false;
  }

  private applySky() {
    const sector = sectorById(this.sector);
    const waves = Math.max(1, sector.waves.length - 1);
    const t = Math.min(1, this.waveIndex / waves);
    this.farTile.setTexture(sector.spaceKey);
    const tint = mixTint(0xffffff, sector.tint, t * 0.7 + 0.15);
    this.farTile.setTint(tint);
    this.skyScroll = 1 + this.waveIndex * 0.18 + (this.sector - 1) * 0.12;
    const theme = sector.spaceKey === 'space-foundry' ? 'foundry' : sector.spaceKey === 'space-glass' ? 'glass' : sector.spaceKey === 'space-core' ? 'core' : 'keel';
    this.sky.setTheme(theme);
    this.dust.setTheme(theme);
  }

  private syncStageHud() {
    this.levelText.setText(`${this.sector}-${this.waveIndex + 1}`);
  }

  private openVictory() {
    this.closeMenus();
    this.endRun();
    this.overTitle.setText('YOU WIN');
  }

  startWave(index: number) {
    const sector = sectorById(this.sector);
    this.waveIndex = Math.max(0, Math.min(index, sector.waves.length - 1));
    this.silenceGroup(this.enemies);
    this.spawnWave();
    this.mode = 'play';
  }

  private openShop(title: string) {
    this.story.hide();
    this.overlayKind = 'shop';
    this.mode = 'wave';
    this.shopReadyAt = this.time.now + 500;
    this.physics.world.pause();
    this.pauseDim.setVisible(true);
    this.pauseTitle.image.setPosition(this.scale.width / 2, 56);
    this.pauseTitle.setText(title);
    this.pauseTitle.setVisible(true);
    this.pauseMenu.setVisible(false);
    this.settingsMenu.setVisible(false);
    this.dataMenu.setVisible(false);
    this.syncGoldHud();
    this.ship.setVisible(false);
    this.thruster.setVisible(false);
    this.wings.hide();
    this.hangar.setTab('fly');
    this.hangar.setVisible(true);
    this.syncCubeIcons(true);
  }

  private hangarItems(tab: HangarTab) {
    if (tab === 'hull') {
      return [
        ...HULLS.map((spec) => ({
          id: `hull-${spec.id}`,
          text: () => this.hullLine(spec.id),
          activate: () => this.buyHull(spec.id),
        })),
      ];
    }
    if (tab === 'gear') {
      const gunCost = nextGunCost(this.loadout.gun);
      const gunText =
        gunCost === null ? `GUN  LV${this.loadout.gun + 1}  MAX` : `GUN  LV${this.loadout.gun + 1}  ${gunCost}`;
      const heartText = this.heartCount >= HEART_MAX_COUNT ? 'HEART  MAX' : `HEART  SLOT  ${HEART_COST}`;
      return [
        { id: 'gun', text: () => gunText, activate: () => this.buyGun() },
        { id: 'spread', text: () => (this.loadout.spread ? 'SPREAD  FITTED' : `SPREAD  ${SPREAD_COST}`), activate: () => this.buySpread() },
        { id: 'shield', text: () => (this.loadout.shield ? 'SHIELD  FITTED' : `SHIELD  ${SHIELD_COST}`), activate: () => this.buyShield() },
        { id: 'magnet', text: () => (this.loadout.magnet ? 'MAGNET  FITTED' : `MAGNET  ${MAGNET_COST}`), activate: () => this.buyMagnet() },
        { id: 'heart', text: () => heartText, activate: () => this.buyHeart() },
      ];
    }
    if (tab === 'wing') {
      return [0, 1].flatMap((slot) => {
        const wing = this.loadout.wings[slot];
        const name = `WING ${slot + 1}`;
        if (!wing.owned) {
          return [{ id: `wing-${slot}`, text: () => `${name}  ${WING_SLOT_COST[slot]}`, activate: () => this.buyWing(slot) }];
        }
        const gunCost = nextWingGunCost(wing.gun);
        const gunText = gunCost === null ? `${name} GUN  MAX` : `${name} GUN LV${wing.gun + 1}  ${gunCost}`;
        return [{ id: `wing-${slot}-gun`, text: () => gunText, activate: () => this.buyWingGun(slot) }];
      });
    }
    return [
      { id: 'fly', text: () => 'FLY', activate: () => this.tryFlyFromHangar() },
      {
        id: 'data',
        text: () => (this.unreadCubes.length ? `DATA  ${this.unreadCubes.length} NEW` : this.collectedCubes.length ? 'DATA' : 'DATA  NONE'),
        activate: () => this.openDataMenu(),
      },
    ];
  }

  private hangarBlurb(tab: HangarTab, itemId: string): string {
    if (itemId.startsWith('hull-')) {
      return hullSpec(itemId.slice(5) as HullId).blurb;
    }
    if (itemId === 'fly') {
      return 'LAUNCH THIS WORLD.';
    }
    if (itemId === 'data') {
      if (this.unreadCubes.length) {
        return 'NEW STORY LOGS.';
      }
      return this.collectedCubes.length ? 'STORY LOGS YOU FOUND.' : 'NO LOGS YET.';
    }
    if (itemId === 'gun') {
      return 'FASTER SHOTS.';
    }
    if (itemId === 'spread') {
      return 'THREE SHOTS.';
    }
    if (itemId === 'shield') {
      return 'SOAKS ENEMY FIRE.';
    }
    if (itemId === 'magnet') {
      return 'PULLS IN GOLD.';
    }
    if (itemId === 'heart') {
      return 'EXTRA HEART SLOT.';
    }
    if (itemId === 'wing-0') {
      return 'A DRONE ON YOUR FLANK.';
    }
    if (itemId === 'wing-1') {
      return 'A SECOND GUN DRONE.';
    }
    if (itemId.endsWith('-gun')) {
      return 'FASTER DRONE SHOTS.';
    }
    if (tab === 'hull') {
      return hullSpec(this.loadout.hull).blurb;
    }
    return 'SPEND GOLD ON UPGRADES.';
  }

  private hullLine(id: HullId): string {
    const spec = hullSpec(id);
    if (this.loadout.hull === id) {
      return `${spec.name}  FITTED`;
    }
    if (ownsHull(this.loadout, id)) {
      return `${spec.name}  OWNED`;
    }
    return `${spec.name}  ${spec.cost}`;
  }

  private refreshShop() {
    this.syncGoldHud();
    this.applyShipArt();
    this.hangar.refresh();
  }

  private syncGoldHud() {
    this.goldText.setText(String(this.loadout.credits));
  }

  private spend(cost: number): boolean {
    if (this.loadout.credits < cost) {
      return false;
    }
    this.loadout.credits -= cost;
    return true;
  }

  private buyGun() {
    const cost = nextGunCost(this.loadout.gun);
    if (cost === null || !this.spend(cost)) {
      return;
    }
    this.loadout.gun += 1;
    this.refreshShop();
  }

  private buySpread() {
    if (this.loadout.spread || !this.spend(SPREAD_COST)) {
      return;
    }
    this.loadout.spread = true;
    this.refreshShop();
  }

  private buyShield() {
    if (this.loadout.shield || !this.spend(SHIELD_COST)) {
      return;
    }
    this.loadout.shield = true;
    this.refreshShop();
  }

  private buyMagnet() {
    if (this.loadout.magnet || !this.spend(MAGNET_COST)) {
      return;
    }
    this.loadout.magnet = true;
    this.refreshShop();
  }

  buyHull(id: HullId) {
    if (this.loadout.hull === id) {
      return;
    }
    if (!ownsHull(this.loadout, id)) {
      if (!this.spend(hullSpec(id).cost)) {
        return;
      }
      this.loadout.ownedHulls.push(id);
    }
    this.fitHull(id);
    this.refreshShop();
  }

  buyWing(slot: number) {
    const wing = this.loadout.wings[slot];
    if (!wing || wing.owned) {
      return;
    }
    if (!this.spend(WING_SLOT_COST[slot] ?? WING_SLOT_COST[0])) {
      return;
    }
    wing.owned = true;
    this.refreshShop();
  }

  buyWingGun(slot: number) {
    const wing = this.loadout.wings[slot];
    if (!wing?.owned) {
      return;
    }
    const cost = nextWingGunCost(wing.gun);
    if (cost === null || !this.spend(cost)) {
      return;
    }
    wing.gun += 1;
    this.refreshShop();
  }

  private fitHull(id: HullId) {
    const before = hullSpec(this.loadout.hull).hearts;
    this.loadout.hull = id;
    const after = hullSpec(id).hearts;
    const nextHearts = Math.min(HEART_MAX_COUNT, Math.max(HEART_START_COUNT, this.heartCount + (after - before)));
    if (nextHearts > this.heartCount) {
      this.hp += (nextHearts - this.heartCount) * HEART_PIPS;
    }
    this.heartCount = nextHearts;
    this.hp = Math.min(this.hp, heartMaxHp(this.heartCount));
    this.applyShipArt();
    this.syncHearts();
  }

  private applyShipArt() {
    this.ship.setTexture(hullSpec(this.loadout.hull).texture);
    this.fitShipBody();
  }

  openDataMenu(from: 'hangar' | 'win' = 'hangar') {
    if (this.collectedCubes.length === 0) {
      return;
    }
    this.archiveFrom = from;
    this.story.hide();
    this.overlayKind = 'data';
    this.mode = 'wave';
    this.physics.world.pause();
    this.pauseDim.setVisible(true);
    this.pauseTitle.setText('DATA');
    this.pauseTitle.image.setPosition(this.scale.width / 2, this.scale.height / 2 - 164);
    this.pauseTitle.setVisible(true);
    this.hangar.setVisible(false);
    this.dataMenu.setItems(this.dataItems());
    this.dataMenu.setVisible(true);
    this.syncCubeIcons(true);
  }

  readCube(id: string) {
    this.readingCube = cubeById(id);
    if (!this.readingCube) {
      return;
    }
    this.openStory('cube');
  }

  private dataItems() {
    return [
      ...this.collectedCubes.map((id) => {
        const cube = cubeById(id);
        const unread = this.unreadCubes.includes(id);
        const title = cube?.title ?? 'CUBE';
        return {
          id,
          text: () => (unread ? `${title}  NEW` : title),
          activate: () => this.readCube(id),
        };
      }),
      {
        id: 'back',
        text: () => 'BACK',
        activate: () => this.archiveFrom === 'win'
          ? this.openStory('win', RETURN_TO_PORT.length - 1)
          : this.openShop(sectorById(this.sector).name),
      },
    ];
  }

  private syncCubeIcons(show: boolean) {
    this.cubeIcons.forEach((icon, index) => {
      const id = this.collectedCubes[index];
      icon.setVisible(Boolean(show && id));
    });
  }

  private hideCubeIcons() {
    this.cubeIcons.forEach((icon) => icon.setVisible(false));
  }

  private buyHeart() {
    if (this.heartCount >= HEART_MAX_COUNT || !this.spend(HEART_COST)) {
      return;
    }
    this.addHeartContainer();
    this.refreshShop();
  }

  private openHowTo(from: 'over' | 'pause') {
    this.howToFrom = from;
    this.overlayKind = 'howto';
    this.pauseDim.setVisible(true);
    this.pauseTitle.setText(HOW_TO_TITLE);
    this.pauseTitle.image.setPosition(this.scale.width / 2, 56);
    this.pauseTitle.setVisible(true);
    this.pauseMenu.setVisible(false);
    this.settingsMenu.setVisible(false);
    this.hangar.setVisible(false);
    this.dataMenu.setVisible(false);
    this.hideCubeIcons();
    this.overTitle.setVisible(false);
    this.overScore.setVisible(false);
    this.overInitialsPrompt.setVisible(false);
    this.overInitialsText.setVisible(false);
    this.overInitialsHint.setVisible(false);
    this.overMenu.setVisible(false);
    this.howTo.setVisible(true);
    this.howToBack.setVisible(true);
  }

  private hideHowTo() {
    this.howTo.setVisible(false);
    this.howToBack.setVisible(false);
  }

  private closeHowTo() {
    this.hideHowTo();
    if (this.howToFrom === 'pause') {
      this.openPause();
      return;
    }
    if (this.howToFrom === 'over' && this.mode === 'over') {
      this.overlayKind = 'none';
      this.pauseDim.setVisible(false);
      this.pauseTitle.image.setPosition(this.scale.width / 2, this.scale.height / 2 - 120);
      this.pauseTitle.setVisible(false);
      this.overTitle.setVisible(true);
      this.overScore.setVisible(true);
      this.overMenu.setVisible(true);
      return;
    }
    this.closeMenus();
  }

  private onTurnKey(event?: KeyboardEvent) {
    if (event?.repeat || this.turnHeld) {
      return;
    }
    this.turnHeld = true;
    this.turnView();
  }

  private onTurnKeyUp() {
    this.turnHeld = false;
  }

  private syncViewToOrientation() {
    const desired = headingFromOrientation();
    const nextSize = gameSizeForViewport();
    const sizeChanged =
      nextSize.width !== this.scale.width || nextSize.height !== this.scale.height;
    if (desired === this.heading() && !sizeChanged) {
      this.pendingOrientation = null;
      return;
    }
    if (this.turning || this.overlayKind !== 'none' || this.mode === 'over') {
      this.pendingOrientation = desired;
      return;
    }
    if (!sizeChanged) {
      this.turnView(desired);
      return;
    }
    this.reshapeForOrientation(nextSize, desired);
  }

  /** Swap 1200×600 ↔ 600×1200 with the phone and keep actors in field space. */
  private reshapeForOrientation(
    nextSize: { width: number; height: number },
    nextHeading: PlayHeading,
  ) {
    const fromHeading = this.heading();
    const fromW = this.scale.width;
    const fromH = this.scale.height;
    const shift = (object: Phaser.GameObjects.GameObject) => {
      const bodyObject = object as Phaser.Physics.Arcade.Sprite;
      const next = projectPoint(
        bodyObject.x,
        bodyObject.y,
        fromHeading,
        fromW,
        fromH,
        nextHeading,
        nextSize.width,
        nextSize.height,
      );
      bodyObject.setPosition(next.x, next.y);
      const body = bodyObject.body as Phaser.Physics.Arcade.Body | null;
      if (body && 'velocity' in body) {
        const vel = rotateVel(body.velocity.x, body.velocity.y, fromHeading, nextHeading);
        body.setVelocity(vel.x, vel.y);
      }
    };

    shift(this.ship);
    this.thruster && shift(this.thruster);
    this.wings.sprites.forEach((sprite) => shift(sprite));
    this.stars.project(fromHeading, fromW, fromH, nextHeading, nextSize.width, nextSize.height);
    this.dust.project(fromHeading, fromW, fromH, nextHeading, nextSize.width, nextSize.height);
    this.enemies.getChildren().forEach((child) => {
      const enemy = child as Enemy;
      const home = projectPoint(
        enemy.homeX,
        enemy.homeY,
        fromHeading,
        fromW,
        fromH,
        nextHeading,
        nextSize.width,
        nextSize.height,
      );
      enemy.homeX = home.x;
      enemy.homeY = home.y;
      shift(enemy);
      enemy.faceHeading(nextHeading);
    });
    this.lasers.getChildren().forEach((child) => shift(child as Phaser.GameObjects.GameObject));
    this.turretLasers.getChildren().forEach((child) => shift(child as Phaser.GameObjects.GameObject));
    this.powerUps.getChildren().forEach((child) => shift(child as Phaser.GameObjects.GameObject));
    this.golds.getChildren().forEach((child) => shift(child as Phaser.GameObjects.GameObject));
    this.cubes.getChildren().forEach((child) => shift(child as Phaser.GameObjects.GameObject));
    this.children.list.forEach((child) => {
      const sprite = child as Phaser.GameObjects.Sprite;
      if (sprite.texture?.key === 'explosion') {
        shift(sprite);
      }
    });

    this.scale.resize(nextSize.width, nextSize.height);
    this.playHeading = nextHeading;
    setHeading(nextHeading);
    this.viewFacing = nextHeading;
    this.refreshFrame();
    this.applyLayout();
    this.fitShipBody();
    this.placeThruster();
  }

  private refreshFrame() {
    const { width, height } = this.scale;
    this.cameras.main.setSize(width, height);
    this.farTile.setPosition(width / 2, height / 2).setSize(width, height);
    this.physics.world.setBounds(8, 72, width - 16, height - 144);
    this.pauseDim?.setPosition(width / 2, height / 2).setSize(width, height);
    this.overlay?.setPosition(width / 2, height / 2).setSize(width, height);
    this.touch?.destroy();
    this.touch = wantsTouchControls() ? new TouchControls(this, () => this.openPause()) : null;
    this.story?.relayout();
    this.hangar?.relayout();
    this.howTo?.relayout();
    this.howToBack?.setPosition(width / 2 - 40, height - 88);
    this.pauseMenu?.setPosition(width / 2 - 90, height / 2 - 40);
    this.settingsMenu?.setPosition(width / 2 - 110, height / 2 - 20);
    this.dataMenu?.setPosition(width / 2 - 110, height / 2 - 64);
    this.overMenu?.setPosition(width / 2 - 90, height / 2 + 50);
    this.pauseTitle?.image.setPosition(width / 2, height / 2 - 120);
  }

  turnView(to?: PlayHeading) {
    if (this.turning || this.overlayKind !== 'none' || this.mode === 'over') {
      return;
    }
    const from = this.heading();
    const next: PlayHeading = to ?? (from === 'right' ? 'up' : 'right');
    if (next === from) {
      return;
    }
    this.turning = true;
    this.physics.world.pause();
    this.shieldGfx.clear();
    this.enemies.getChildren().forEach((child) => (child as Enemy).hideHealthBar());
    spinView(
      this,
      this.worldSpinTargets(),
      () => {
        this.playHeading = next;
        setHeading(next);
        this.viewFacing = next;
        this.applyLayout(from);
      },
      () => {
        this.worldSpinTargets().forEach((target) => target.setScale(1, 1));
        this.fitShipBody();
        this.turning = false;
        this.turnHeld = false;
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
      this.dust.far,
      this.stars.gfx,
      this.dust.near,
      this.ship,
      this.thruster,
      ...this.wings.sprites,
      ...this.enemies.getChildren(),
      ...this.lasers.getChildren(),
      ...this.turretLasers.getChildren(),
      ...this.powerUps.getChildren(),
      ...this.golds.getChildren(),
      ...this.cubes.getChildren(),
      ...extras,
    ] as Array<Phaser.GameObjects.GameObject & Phaser.GameObjects.Components.Transform>;
  }

  private heading() {
    return this.playHeading;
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
    this.wings.sprites.forEach((sprite) => sprite.setAngle(angle));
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
    this.wings.remap(from, to, width, height);
    this.stars.remap(from, to);
    this.dust.remap(from, to);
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
    this.golds.getChildren().forEach((child) => shift(child as Phaser.GameObjects.GameObject));
    this.cubes.getChildren().forEach((child) => shift(child as Phaser.GameObjects.GameObject));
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
    this.viewFacing = this.playHeading;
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
    new PixelLabel(this, width - 148, 18, 'GOLD', 2, COLOR.gold);
    this.add.sprite(width - 176, 48, 'gold').setOrigin(1, 0.5).setScrollFactor(0).setDepth(20);
    this.goldText = new PixelLabel(this, width - 148, 40, '0', 2, COLOR.gold);
    new PixelLabel(this, width - 160, height - 78, 'LEVEL', 2);
    this.levelText = new PixelLabel(this, width - 160, height - 50, '1', 2);
    this.buffText = new PixelLabel(this, width / 2, 22, ' ', 2);
    this.buffText.image.setOrigin(0.5, 0);
    this.viewFacing = currentHeading();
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
    this.overScore = new PixelLabel(this, width / 2, height / 2 - 8, 'SCORE 0', 2);
    this.overScore.image.setOrigin(0.5).setDepth(31);
    this.overScore.setVisible(false);
    this.overInitialsPrompt = new PixelLabel(this, width / 2, height / 2 + 28, 'ENTER INITIALS', 2, COLOR.gold);
    this.overInitialsPrompt.image.setOrigin(0.5).setDepth(31);
    this.overInitialsPrompt.setVisible(false);
    this.overInitialsText = new PixelLabel(this, width / 2, height / 2 + 68, '>A<  A   A ', 3);
    this.overInitialsText.image.setOrigin(0.5).setDepth(31);
    this.overInitialsText.setVisible(false);
    this.overInitialsHint = new PixelLabel(this, width / 2, height / 2 + 118, 'ARROWS CHANGE  ENTER OK', 2);
    this.overInitialsHint.image.setOrigin(0.5).setDepth(31);
    this.overInitialsHint.setVisible(false);
    this.overMenu = new PixelMenu(this, width / 2 - 90, height / 2 + 50, [
      { id: 'again', text: () => 'PLAY AGAIN', activate: () => this.startRun() },
      { id: 'howto', text: () => HOW_TO_TITLE, activate: () => this.openHowTo('over') },
      { id: 'title', text: () => 'TITLE', activate: () => this.quitToTitle() },
    ]);
    this.overMenu.setVisible(false);
  }

  private hideGameOver() {
    this.enteringInitials = false;
    this.overlay.setVisible(false);
    this.overTitle.setVisible(false);
    this.overScore.setVisible(false);
    this.overInitialsPrompt.setVisible(false);
    this.overInitialsText.setVisible(false);
    this.overInitialsHint.setVisible(false);
    this.overMenu.setVisible(false);
  }
}

function mixTint(from: number, to: number, amount: number): number {
  const mix = (shift: number) => {
    const a = (from >> shift) & 0xff;
    const b = (to >> shift) & 0xff;
    return Math.round(a + (b - a) * amount);
  };
  return (mix(16) << 16) | (mix(8) << 8) | mix(0);
}
