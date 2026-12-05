import Phaser from 'phaser';
import {
  clampToBounds,
  Heading,
  headingAngle,
  headingVec,
  isVertical,
  PlayBounds,
  toField,
} from './layout';
import { COLOR } from './Trixels/palette';
import { TurretLaserGroup } from './TurretLaserGroup';

export type { PlayBounds } from './layout';

export type EnemyKind = 'scout' | 'gunner' | 'raider' | 'tank' | 'warden' | 'smelter' | 'mirror' | 'core';
export type EnemyPattern = 'bob' | 'cross' | 'dive' | 'hold' | 'orbit' | 'weave' | 'strafe';
export type ShotStyle = 'straight' | 'aimed' | 'spread' | 'burst';
export type IncomingShot = { x: number; y: number; vx: number; vy: number };

export function isBoss(kind: EnemyKind): boolean {
  return kind === 'warden' || kind === 'smelter' || kind === 'mirror' || kind === 'core';
}

/** Sector plus later waves in that sector. Keel wave 0 is 1, Core boss is 6. */
export function threatRank(sector: number, waveIndex: number): number {
  return sector + Math.floor(waveIndex / 2);
}

interface EnemyStats {
  hp: number;
  score: number;
  fireMs: number;
  shotSpeed: number;
  pattern: EnemyPattern;
  shot: ShotStyle;
  speed: number;
  amp: number;
  texture: string;
  anim: string;
  bodyW: number;
  bodyH: number;
  shield: number;
  shotGrade: 0 | 1 | 2;
}

const KIND_STATS: Record<EnemyKind, Omit<EnemyStats, 'hp' | 'fireMs' | 'shotSpeed' | 'speed' | 'amp' | 'shield' | 'shotGrade' | 'pattern' | 'shot'>> = {
  scout: {
    score: 50,
    texture: 'enemy-scout',
    anim: 'scout',
    bodyW: 22,
    bodyH: 16,
  },
  gunner: {
    score: 100,
    texture: 'fturret',
    anim: 'turret',
    bodyW: 28,
    bodyH: 26,
  },
  raider: {
    score: 150,
    texture: 'enemy-raider',
    anim: 'raider',
    bodyW: 38,
    bodyH: 20,
  },
  tank: {
    score: 300,
    texture: 'enemy-tank',
    anim: 'tank',
    bodyW: 42,
    bodyH: 34,
  },
  warden: {
    score: 800,
    texture: 'enemy-warden',
    anim: 'warden',
    bodyW: 64,
    bodyH: 48,
  },
  smelter: {
    score: 1200,
    texture: 'enemy-smelter',
    anim: 'smelter',
    bodyW: 70,
    bodyH: 52,
  },
  mirror: {
    score: 1600,
    texture: 'enemy-mirror',
    anim: 'mirror',
    bodyW: 56,
    bodyH: 56,
  },
  core: {
    score: 2400,
    texture: 'enemy-core',
    anim: 'core',
    bodyW: 74,
    bodyH: 58,
  },
};

export function waveRoster(level: number): EnemyKind[] {
  const count = Math.min(12, 3 + level);
  const roster: EnemyKind[] = [];
  for (let i = 0; i < count; i += 1) {
    roster.push(pickKind(level, i, count));
  }
  return roster;
}

function pickKind(level: number, index: number, count: number): EnemyKind {
  const t = index / Math.max(1, count - 1);
  if (level <= 1) {
    return 'scout';
  }
  if (level === 2) {
    return t < 0.6 ? 'scout' : 'gunner';
  }
  if (level === 3) {
    if (t < 0.3) {
      return 'scout';
    }
    if (t < 0.7) {
      return 'gunner';
    }
    return 'raider';
  }
  if (t < 0.12 && level < 7) {
    return 'scout';
  }
  if (t < 0.38) {
    return 'gunner';
  }
  if (t < 0.72) {
    return 'raider';
  }
  return 'tank';
}

function shotGradeFor(kind: EnemyKind, level: number): 0 | 1 | 2 {
  if (isBoss(kind)) {
    return 2;
  }
  if (kind === 'scout') {
    return level >= 6 ? 1 : 0;
  }
  if (kind === 'gunner') {
    return level >= 5 ? 2 : level >= 3 ? 1 : 0;
  }
  if (kind === 'raider') {
    return level >= 4 ? 2 : 1;
  }
  return level >= 3 ? 2 : 1;
}

function shieldFor(kind: EnemyKind, level: number): number {
  if (kind === 'scout') {
    return 0;
  }
  if (kind === 'gunner') {
    return level >= 5 ? 1 : 0;
  }
  if (kind === 'raider') {
    return level >= 3 ? 1 : 0;
  }
  if (kind === 'tank') {
    return 1 + Math.floor(Math.max(0, level - 2) / 2);
  }
  if (kind === 'warden') {
    return 3;
  }
  if (kind === 'smelter') {
    return 4;
  }
  if (kind === 'mirror') {
    return 3;
  }
  return 6;
}

function laserLook(grade: 0 | 1 | 2): { texture: string; power: number } {
  if (grade >= 2) {
    return { texture: 'turretLaserIon', power: 2 };
  }
  if (grade === 1) {
    return { texture: 'turretLaserHot', power: 1 };
  }
  return { texture: 'turretLaser', power: 1 };
}

function statsFor(kind: EnemyKind, level: number): EnemyStats {
  const base = KIND_STATS[kind];
  const pace = 1 + (level - 1) * 0.11;
  const shotGrade = shotGradeFor(kind, level);
  const shield = shieldFor(kind, level);
  const gradePace = 1 + shotGrade * 0.12;
  if (kind === 'scout') {
    return {
      ...base,
      hp: 1,
      fireMs: Math.max(520, 1500 - level * 110),
      shotSpeed: Math.round(360 * Math.min(1.7, pace) * gradePace),
      speed: Math.round(150 * pace),
      amp: 64 + level * 8,
      shield,
      shotGrade,
      pattern: level >= 3 ? 'weave' : 'bob',
      shot: level >= 4 ? 'aimed' : 'straight',
    };
  }
  if (kind === 'gunner') {
    return {
      ...base,
      hp: 2 + Math.floor(Math.max(0, level - 2) / 3),
      fireMs: Math.max(280, 980 - level * 90),
      shotSpeed: Math.round(460 * Math.min(1.8, pace) * gradePace),
      speed: Math.round(170 * pace),
      amp: 100 + level * 4,
      shield,
      shotGrade,
      pattern: level >= 3 ? 'strafe' : 'cross',
      shot: level >= 6 ? 'spread' : level >= 4 ? 'aimed' : 'straight',
    };
  }
  if (kind === 'raider') {
    return {
      ...base,
      hp: 3 + Math.floor(Math.max(0, level - 3) / 3),
      fireMs: Math.max(340, 880 - level * 55),
      shotSpeed: Math.round(500 * Math.min(1.85, pace) * gradePace),
      speed: Math.round(250 * pace),
      amp: 80 + level * 5,
      shield,
      shotGrade,
      pattern: 'dive',
      shot: level >= 5 ? 'spread' : 'aimed',
    };
  }
  if (kind === 'tank') {
    return {
      ...base,
      hp: 5 + Math.floor(Math.max(0, level - 1) / 2),
      fireMs: Math.max(560, 1680 - level * 90),
      shotSpeed: Math.round(400 * Math.min(1.5, pace) * gradePace),
      speed: Math.round(80 * pace),
      amp: 46 + level * 3,
      shield,
      shotGrade,
      pattern: level >= 3 ? 'strafe' : 'hold',
      shot: level >= 4 ? 'burst' : 'spread',
    };
  }
  if (kind === 'warden') {
    return {
      ...base,
      hp: 22,
      fireMs: Math.max(520, 860 - level * 40),
      shotSpeed: Math.round(420 * gradePace),
      speed: 70,
      amp: 70,
      shield,
      shotGrade,
      pattern: 'strafe',
      shot: 'spread',
    };
  }
  if (kind === 'smelter') {
    return {
      ...base,
      hp: 32,
      fireMs: Math.max(460, 780 - level * 40),
      shotSpeed: Math.round(460 * gradePace),
      speed: 60,
      amp: 56,
      shield,
      shotGrade,
      pattern: 'hold',
      shot: 'burst',
    };
  }
  if (kind === 'mirror') {
    return {
      ...base,
      hp: 38,
      fireMs: Math.max(340, 560 - level * 30),
      shotSpeed: Math.round(560 * gradePace),
      speed: 210,
      amp: 110,
      shield,
      shotGrade,
      pattern: 'orbit',
      shot: 'aimed',
    };
  }
  return {
    ...base,
    hp: 48,
    fireMs: Math.max(300, 520 - level * 28),
    shotSpeed: Math.round(520 * gradePace),
    speed: 80,
    amp: 64,
    shield,
    shotGrade,
    pattern: 'strafe',
    shot: 'burst',
  };
}

export class Enemy extends Phaser.Physics.Arcade.Sprite {
  kind: EnemyKind = 'scout';
  hp = 1;
  maxHp = 1;
  shieldHp = 0;
  shieldMax = 0;
  score = 50;
  fireMs = 1200;
  nextFireAt = 0;
  shotSpeed = 400;
  shotGrade: 0 | 1 | 2 = 0;
  laserKey = 'turretLaser';
  shotPower = 1;
  pattern: EnemyPattern = 'bob';
  shot: ShotStyle = 'straight';
  speed = 140;
  amp = 70;
  phase = 0;
  homeX = 0;
  homeY = 0;
  heading: Heading = 'right';
  private hitW = 28;
  private hitH = 26;
  entering = true;
  diveState: 'patrol' | 'dive' | 'retreat' = 'patrol';
  nextDiveAt = 0;
  private healthBar?: Phaser.GameObjects.Graphics;
  private shieldGfx?: Phaser.GameObjects.Graphics;

  constructor(scene: Phaser.Scene, x: number, y: number) {
    super(scene, x, y, 'fturret');
  }

  arm(
    kind: EnemyKind,
    level: number,
    x: number,
    y: number,
    homeX: number,
    homeY: number,
    now: number,
    heading: Heading = 'right',
  ) {
    const stats = statsFor(kind, level);
    const look = laserLook(stats.shotGrade);
    this.kind = kind;
    this.maxHp = stats.hp;
    this.hp = stats.hp;
    this.shieldMax = stats.shield;
    this.shieldHp = stats.shield;
    this.score = stats.score;
    this.fireMs = Math.round(stats.fireMs * (0.72 + Math.random() * 0.56));
    this.shotSpeed = Math.round(stats.shotSpeed * (0.9 + Math.random() * 0.2));
    this.shotGrade = stats.shotGrade;
    this.laserKey = look.texture;
    this.shotPower = look.power;
    this.pattern = stats.pattern;
    this.shot = stats.shot;
    this.speed = stats.speed;
    this.amp = stats.amp;
    this.phase = Math.random() * 1000;
    this.homeX = homeX;
    this.homeY = homeY;
    this.heading = heading;
    this.hitW = stats.bodyW;
    this.hitH = stats.bodyH;
    this.entering = true;
    this.diveState = 'patrol';
    this.nextDiveAt = now + 900 + Math.random() * 1100;
    this.nextFireAt = now + 180 + Math.random() * stats.fireMs;
    this.clearTint();
    this.setTexture(stats.texture);
    this.setAngle(headingAngle(heading));
    this.setScale(isBoss(kind) ? 1.55 : 1);
    this.enableBody(true, x, y, true, true);
    this.setDepth(isBoss(kind) ? 4 : 3);
    const body = this.body as Phaser.Physics.Arcade.Body;
    body.setAllowGravity(false);
    body.setBounce(0, 0);
    body.setCollideWorldBounds(false);
    this.fitBody();
    const forward = headingVec(heading);
    body.setVelocity(-forward.x * this.speed * 1.15, -forward.y * this.speed * 1.15);
    if (this.scene.anims.exists(stats.anim)) {
      this.play(stats.anim, true);
    }
    this.syncChrome();
  }

  faceHeading(heading: Heading) {
    this.heading = heading;
    this.setAngle(headingAngle(heading));
    this.fitBody();
  }

  private fitBody() {
    const body = this.body as Phaser.Physics.Arcade.Body | null;
    if (!body) {
      return;
    }
    if (isVertical(this.heading)) {
      body.setSize(this.hitH, this.hitW, true);
    } else {
      body.setSize(this.hitW, this.hitH, true);
    }
  }

  takeHit(): boolean {
    if (this.shieldHp > 0) {
      this.shieldHp -= 1;
      this.setTint(Phaser.Display.Color.GetColor(...COLOR.glass)).setTintMode(Phaser.TintModes.FILL);
      this.syncChrome();
      this.scene.time.delayedCall(70, () => {
        if (this.active) {
          this.clearTint();
        }
      });
      return false;
    }
    this.hp -= 1;
    if (this.hp > 0) {
      this.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL);
      this.syncChrome();
      this.scene.time.delayedCall(70, () => {
        if (this.active) {
          this.clearTint();
        }
      });
      return false;
    }
    this.disableBody(true, true);
    return true;
  }

  disableBody(disableGameObject?: boolean, hideGameObject?: boolean): this {
    this.hideHealthBar();
    return super.disableBody(disableGameObject, hideGameObject);
  }

  steer(
    shipX: number,
    shipY: number,
    time: number,
    delta: number,
    bounds: PlayBounds,
    shots: IncomingShot[] = [],
  ) {
    if (!this.active) {
      return;
    }
    this.phase += delta;
    const body = this.body as Phaser.Physics.Arcade.Body;
    if (!(body instanceof Phaser.Physics.Arcade.Body)) {
      return;
    }
    const forward = headingVec(this.heading);
    const perp = { x: -forward.y, y: forward.x };
    if (this.entering) {
      const acrossErr = (this.homeX - this.x) * perp.x + (this.homeY - this.y) * perp.y;
      body.setVelocity(
        -forward.x * this.speed * 1.15 + perp.x * acrossErr * 4,
        -forward.y * this.speed * 1.15 + perp.y * acrossErr * 4,
      );
      const here = toField(this.x, this.y, this.heading, bounds.width, bounds.height);
      const home = toField(this.homeX, this.homeY, this.heading, bounds.width, bounds.height);
      if (here.depth <= home.depth) {
        this.entering = false;
        this.x = this.homeX;
        this.y = this.homeY;
      }
      this.clamp(bounds, false);
      this.syncChrome();
      return;
    }
    if (this.pattern === 'bob') {
      const w = this.phase * 0.0024;
      this.hunt(
        this.homeX + forward.x * Math.sin(w * 0.55) * 26 + perp.x * Math.sin(w) * this.amp,
        this.homeY + forward.y * Math.sin(w * 0.55) * 26 + perp.y * Math.sin(w) * this.amp,
        this.speed,
        shipX,
        shipY,
        shots,
        bounds,
        false,
      );
      return;
    }
    if (this.pattern === 'weave') {
      const w = this.phase * 0.0027;
      this.hunt(
        this.homeX +
          forward.x * Math.sin(w * 0.7) * 34 +
          perp.x * (Math.sin(w) * this.amp + Math.sin(w * 2.2) * this.amp * 0.35),
        this.homeY +
          forward.y * Math.sin(w * 0.7) * 34 +
          perp.y * (Math.sin(w) * this.amp + Math.sin(w * 2.2) * this.amp * 0.35),
        this.speed,
        shipX,
        shipY,
        shots,
        bounds,
        false,
      );
      return;
    }
    if (this.pattern === 'cross') {
      const w = this.phase * 0.0018;
      const swing = Math.min(120, this.amp);
      this.hunt(
        this.homeX + forward.x * Math.cos(w) * swing + perp.x * Math.sin(w * 2) * this.amp,
        this.homeY + forward.y * Math.cos(w) * swing + perp.y * Math.sin(w * 2) * this.amp,
        this.speed,
        shipX,
        shipY,
        shots,
        bounds,
        false,
      );
      return;
    }
    if (this.pattern === 'hold') {
      const w = this.phase * 0.0015;
      this.hunt(
        this.homeX + perp.x * Math.sin(w) * this.amp,
        this.homeY + perp.y * Math.sin(w) * this.amp,
        this.speed,
        shipX,
        shipY,
        shots,
        bounds,
        false,
      );
      return;
    }
    if (this.pattern === 'orbit') {
      const w = this.phase * 0.0021;
      this.hunt(
        this.homeX + forward.x * Math.sin(w) * this.amp * 0.45 + perp.x * Math.cos(w) * this.amp,
        this.homeY + forward.y * Math.sin(w) * this.amp * 0.45 + perp.y * Math.cos(w) * this.amp,
        this.speed,
        shipX,
        shipY,
        shots,
        bounds,
        false,
      );
      return;
    }
    if (this.pattern === 'strafe') {
      this.steerStrafe(shipX, shipY, shots, bounds);
      return;
    }
    this.steerDive(shipX, shipY, time, shots, bounds);
  }

  tryFire(lasers: TurretLaserGroup, shipX: number, shipY: number, now: number) {
    if (!this.active || now < this.nextFireAt) {
      return;
    }
    this.nextFireAt = now + this.fireMs * (0.82 + Math.random() * 0.36);
    const forward = headingVec(this.heading);
    const perp = { x: -forward.y, y: forward.x };
    const muzzleX = this.x - forward.x * this.width * 0.42;
    const muzzleY = this.y - forward.y * this.height * 0.42;
    const texture = this.laserKey;
    const power = this.shotPower;
    if (this.shot === 'straight') {
      lasers.fire(muzzleX, muzzleY, -forward.x * this.shotSpeed, -forward.y * this.shotSpeed, texture, power);
      return;
    }
    if (this.shot === 'aimed') {
      const { vx, vy } = aim(muzzleX, muzzleY, shipX, shipY, this.shotSpeed);
      lasers.fire(muzzleX, muzzleY, vx, vy, texture, power);
      return;
    }
    const spread = this.shot === 'burst' ? [0, 0.22, -0.22, 0.44, -0.44] : [0, 0.34, -0.34];
    const back = this.shot === 'burst' ? 0.88 : 0.92;
    for (const angle of spread) {
      lasers.fire(
        muzzleX,
        muzzleY,
        -forward.x * this.shotSpeed * (angle === 0 ? 1 : back) + perp.x * this.shotSpeed * angle,
        -forward.y * this.shotSpeed * (angle === 0 ? 1 : back) + perp.y * this.shotSpeed * angle,
        texture,
        power,
      );
    }
  }

  private steerStrafe(shipX: number, shipY: number, shots: IncomingShot[], bounds: PlayBounds) {
    const forward = headingVec(this.heading);
    const perp = { x: -forward.y, y: forward.x };
    const shipAcross = (shipX - this.homeX) * perp.x + (shipY - this.homeY) * perp.y;
    const across = Phaser.Math.Clamp(shipAcross, -this.amp, this.amp);
    const w = this.phase * 0.0018;
    this.hunt(
      this.homeX + perp.x * across + forward.x * Math.sin(w) * 22,
      this.homeY + perp.y * across + forward.y * Math.sin(w) * 22,
      this.speed,
      shipX,
      shipY,
      shots,
      bounds,
      false,
    );
  }

  private steerDive(shipX: number, shipY: number, time: number, shots: IncomingShot[], bounds: PlayBounds) {
    const forward = headingVec(this.heading);
    const perp = { x: -forward.y, y: forward.x };
    const align = (shipX - this.x) * perp.x + (shipY - this.y) * perp.y;
    if (this.diveState === 'patrol' && (time >= this.nextDiveAt || (Math.abs(align) < 48 && time >= this.nextDiveAt - 700))) {
      this.diveState = 'dive';
    }
    if (this.diveState === 'dive') {
      this.hunt(shipX + forward.x * 70, shipY + forward.y * 70, this.speed * 1.55, shipX, shipY, shots, bounds, true);
      const here = toField(this.x, this.y, this.heading, bounds.width, bounds.height);
      if (here.depth < bounds.diveDepth) {
        this.diveState = 'retreat';
      }
      return;
    }
    if (this.diveState === 'retreat') {
      this.hunt(this.homeX, this.homeY, this.speed * 1.2, shipX, shipY, shots, bounds, true);
      const here = toField(this.x, this.y, this.heading, bounds.width, bounds.height);
      const home = toField(this.homeX, this.homeY, this.heading, bounds.width, bounds.height);
      if (here.depth >= home.depth - 12 / Math.max(bounds.width, bounds.height)) {
        this.diveState = 'patrol';
        this.nextDiveAt = time + 1200 + Math.random() * 1400;
      }
      return;
    }
    const w = this.phase * 0.002;
    this.hunt(
      this.homeX + forward.x * Math.sin(w) * 18 + perp.x * Math.sin(w * 1.4) * this.amp * 0.7,
      this.homeY + forward.y * Math.sin(w) * 18 + perp.y * Math.sin(w * 1.4) * this.amp * 0.7,
      this.speed,
      shipX,
      shipY,
      shots,
      bounds,
      false,
    );
  }

  hideHealthBar() {
    this.healthBar?.clear();
    this.healthBar?.setVisible(false);
    this.shieldGfx?.clear();
    this.shieldGfx?.setVisible(false);
  }

  private hunt(
    tx: number,
    ty: number,
    speed: number,
    shipX: number,
    shipY: number,
    shots: IncomingShot[],
    bounds: PlayBounds,
    allowDive: boolean,
  ) {
    const jink = this.jink(shipX, shipY, shots);
    this.seek(tx + jink.x, ty + jink.y, speed);
    this.clamp(bounds, allowDive);
    this.syncChrome();
  }

  private jink(shipX: number, shipY: number, shots: IncomingShot[]): { x: number; y: number } {
    const forward = headingVec(this.heading);
    const perp = { x: -forward.y, y: forward.x };
    let across = 0;
    const align = (shipX - this.x) * perp.x + (shipY - this.y) * perp.y;
    if (Math.abs(align) < 42) {
      const away = align === 0 ? (this.phase % 800 < 400 ? 1 : -1) : Math.sign(align);
      across += away * (isBoss(this.kind) ? 90 : 64);
    }
    for (const shot of shots) {
      const relX = this.x - shot.x;
      const relY = this.y - shot.y;
      const closing = shot.vx * relX + shot.vy * relY;
      if (closing <= 0) {
        continue;
      }
      const side = relX * perp.x + relY * perp.y;
      const speed = Math.hypot(shot.vx, shot.vy) || 1;
      const eta = Math.hypot(relX, relY) / speed;
      if (Math.abs(side) < 32 && eta < 0.7) {
        across += (side === 0 ? 1 : Math.sign(side)) * 110;
      }
    }
    const cap = isBoss(this.kind) ? 180 : this.kind === 'scout' ? 70 : 140;
    across = Phaser.Math.Clamp(across, -cap, cap);
    return { x: perp.x * across, y: perp.y * across };
  }

  private syncChrome() {
    this.syncHealthBar();
    this.syncShield();
  }

  private syncHealthBar() {
    if (!this.active || this.maxHp <= 1 || this.hp <= 0 || this.hp >= this.maxHp) {
      this.healthBar?.clear();
      this.healthBar?.setVisible(false);
      return;
    }
    if (!this.healthBar || !this.healthBar.scene) {
      this.healthBar = this.scene.add.graphics().setDepth(6);
    }
    const width = Math.max(18, Math.round(this.displayWidth * 0.72));
    const height = 3;
    const x = Math.round(this.x - width / 2);
    const y = Math.round(this.y - this.displayHeight / 2 - 7);
    const filled = Math.max(1, Math.round((width * this.hp) / this.maxHp));
    const bar = this.healthBar;
    bar.setVisible(true);
    bar.clear();
    bar.fillStyle(Phaser.Display.Color.GetColor(...COLOR.ink), 1);
    bar.fillRect(x - 1, y - 1, width + 2, height + 2);
    bar.fillStyle(Phaser.Display.Color.GetColor(...COLOR.metal), 1);
    bar.fillRect(x, y, width, height);
    bar.fillStyle(Phaser.Display.Color.GetColor(...COLOR.hull), 1);
    bar.fillRect(x, y, filled, height);
  }

  private syncShield() {
    if (!this.active || this.shieldHp <= 0 || this.shieldMax <= 0) {
      this.shieldGfx?.clear();
      this.shieldGfx?.setVisible(false);
      return;
    }
    if (!this.shieldGfx || !this.shieldGfx.scene) {
      this.shieldGfx = this.scene.add.graphics().setDepth(5);
    }
    const alpha = 0.28 + (this.shieldHp / this.shieldMax) * 0.55;
    const radius = Math.max(16, Math.round(this.displayWidth * 0.52));
    const ring = this.shieldGfx;
    ring.setVisible(true);
    ring.clear();
    ring.lineStyle(2, Phaser.Display.Color.GetColor(...COLOR.glass), alpha);
    ring.strokeCircle(this.x, this.y, radius);
  }

  private seek(tx: number, ty: number, speed: number) {
    const body = this.body as Phaser.Physics.Arcade.Body;
    const dx = tx - this.x;
    const dy = ty - this.y;
    const dist = Math.hypot(dx, dy) || 1;
    const capped = Math.min(speed, dist * 7);
    body.setVelocity((dx / dist) * capped, (dy / dist) * capped);
  }

  private clamp(bounds: PlayBounds, allowDive: boolean) {
    const next = clampToBounds(this.x, this.y, bounds, allowDive);
    this.x = next.x;
    this.y = next.y;
  }
}

function aim(x: number, y: number, tx: number, ty: number, speed: number) {
  const dx = tx - x;
  const dy = ty - y;
  const dist = Math.hypot(dx, dy) || 1;
  return { vx: (dx / dist) * speed, vy: (dy / dist) * speed };
}
