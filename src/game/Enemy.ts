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

export type EnemyKind = 'scout' | 'gunner' | 'raider' | 'tank';
export type EnemyPattern = 'bob' | 'cross' | 'dive' | 'hold';
export type ShotStyle = 'straight' | 'aimed' | 'spread';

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
}

const KIND_STATS: Record<EnemyKind, Omit<EnemyStats, 'hp' | 'fireMs' | 'shotSpeed' | 'speed' | 'amp'>> = {
  scout: {
    score: 50,
    pattern: 'bob',
    shot: 'straight',
    texture: 'enemy-scout',
    anim: 'scout',
    bodyW: 22,
    bodyH: 16,
  },
  gunner: {
    score: 100,
    pattern: 'cross',
    shot: 'straight',
    texture: 'fturret',
    anim: 'turret',
    bodyW: 28,
    bodyH: 26,
  },
  raider: {
    score: 150,
    pattern: 'dive',
    shot: 'aimed',
    texture: 'enemy-raider',
    anim: 'raider',
    bodyW: 38,
    bodyH: 20,
  },
  tank: {
    score: 300,
    pattern: 'hold',
    shot: 'spread',
    texture: 'enemy-tank',
    anim: 'tank',
    bodyW: 42,
    bodyH: 34,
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

function statsFor(kind: EnemyKind, level: number): EnemyStats {
  const base = KIND_STATS[kind];
  const pace = 1 + (level - 1) * 0.11;
  if (kind === 'scout') {
    return {
      ...base,
      hp: 1,
      fireMs: Math.max(640, 1500 - level * 90),
      shotSpeed: Math.round(360 * Math.min(1.7, pace)),
      speed: Math.round(150 * pace),
      amp: 64 + level * 8,
    };
  }
  if (kind === 'gunner') {
    return {
      ...base,
      hp: 2 + Math.floor(Math.max(0, level - 2) / 3),
      fireMs: Math.max(420, 980 - level * 70),
      shotSpeed: Math.round(460 * Math.min(1.8, pace)),
      speed: Math.round(170 * pace),
      amp: 100 + level * 4,
    };
  }
  if (kind === 'raider') {
    return {
      ...base,
      hp: 3 + Math.floor(Math.max(0, level - 3) / 3),
      fireMs: Math.max(480, 880 - level * 45),
      shotSpeed: Math.round(500 * Math.min(1.85, pace)),
      speed: Math.round(250 * pace),
      amp: 80 + level * 5,
    };
  }
  return {
    ...base,
    hp: 5 + Math.floor(Math.max(0, level - 4) / 2),
    fireMs: Math.max(820, 1680 - level * 70),
    shotSpeed: Math.round(400 * Math.min(1.5, pace)),
    speed: Math.round(80 * pace),
    amp: 46 + level * 3,
  };
}

export class Enemy extends Phaser.Physics.Arcade.Sprite {
  kind: EnemyKind = 'scout';
  hp = 1;
  maxHp = 1;
  score = 50;
  fireMs = 1200;
  nextFireAt = 0;
  shotSpeed = 400;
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
    this.kind = kind;
    this.maxHp = stats.hp;
    this.hp = stats.hp;
    this.score = stats.score;
    this.fireMs = stats.fireMs;
    this.shotSpeed = stats.shotSpeed;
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
    this.nextFireAt = now + 240 + Math.random() * stats.fireMs;
    this.clearTint();
    this.setTexture(stats.texture);
    this.setAngle(headingAngle(heading));
    this.enableBody(true, x, y, true, true);
    this.setDepth(3);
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
    this.syncHealthBar();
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
    this.hp -= 1;
    if (this.hp > 0) {
      this.setTint(0xffffff);
      this.tintMode = 1;
      this.syncHealthBar();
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

  steer(shipX: number, shipY: number, time: number, delta: number, bounds: PlayBounds) {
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
      this.syncHealthBar();
      return;
    }
    if (this.pattern === 'bob') {
      const w = this.phase * 0.0024;
      this.seek(
        this.homeX + forward.x * Math.sin(w * 0.55) * 26 + perp.x * Math.sin(w) * this.amp,
        this.homeY + forward.y * Math.sin(w * 0.55) * 26 + perp.y * Math.sin(w) * this.amp,
        this.speed,
      );
      this.clamp(bounds, false);
      this.syncHealthBar();
      return;
    }
    if (this.pattern === 'cross') {
      const w = this.phase * 0.0018;
      const swing = Math.min(120, this.amp);
      this.seek(
        this.homeX + forward.x * Math.cos(w) * swing + perp.x * Math.sin(w * 2) * this.amp,
        this.homeY + forward.y * Math.cos(w) * swing + perp.y * Math.sin(w * 2) * this.amp,
        this.speed,
      );
      this.clamp(bounds, false);
      this.syncHealthBar();
      return;
    }
    if (this.pattern === 'hold') {
      const w = this.phase * 0.0015;
      this.seek(
        this.homeX + perp.x * Math.sin(w) * this.amp,
        this.homeY + perp.y * Math.sin(w) * this.amp,
        this.speed,
      );
      this.clamp(bounds, false);
      this.syncHealthBar();
      return;
    }
    this.steerDive(shipX, shipY, time, bounds);
    this.syncHealthBar();
  }

  tryFire(lasers: TurretLaserGroup, shipX: number, shipY: number, now: number) {
    if (!this.active || now < this.nextFireAt) {
      return;
    }
    this.nextFireAt = now + this.fireMs;
    const forward = headingVec(this.heading);
    const perp = { x: -forward.y, y: forward.x };
    const muzzleX = this.x - forward.x * this.width * 0.42;
    const muzzleY = this.y - forward.y * this.height * 0.42;
    if (this.shot === 'straight') {
      lasers.fire(muzzleX, muzzleY, -forward.x * this.shotSpeed, -forward.y * this.shotSpeed);
      return;
    }
    if (this.shot === 'aimed') {
      const { vx, vy } = aim(muzzleX, muzzleY, shipX, shipY, this.shotSpeed);
      lasers.fire(muzzleX, muzzleY, vx, vy);
      return;
    }
    lasers.fire(muzzleX, muzzleY, -forward.x * this.shotSpeed, -forward.y * this.shotSpeed);
    lasers.fire(
      muzzleX,
      muzzleY,
      -forward.x * this.shotSpeed * 0.92 + perp.x * this.shotSpeed * 0.34,
      -forward.y * this.shotSpeed * 0.92 + perp.y * this.shotSpeed * 0.34,
    );
    lasers.fire(
      muzzleX,
      muzzleY,
      -forward.x * this.shotSpeed * 0.92 - perp.x * this.shotSpeed * 0.34,
      -forward.y * this.shotSpeed * 0.92 - perp.y * this.shotSpeed * 0.34,
    );
  }

  private steerDive(shipX: number, shipY: number, time: number, bounds: PlayBounds) {
    const forward = headingVec(this.heading);
    const perp = { x: -forward.y, y: forward.x };
    if (this.diveState === 'patrol' && time >= this.nextDiveAt) {
      this.diveState = 'dive';
    }
    if (this.diveState === 'dive') {
      this.seek(shipX + forward.x * 70, shipY + forward.y * 70, this.speed * 1.55);
      const here = toField(this.x, this.y, this.heading, bounds.width, bounds.height);
      if (here.depth < bounds.diveDepth) {
        this.diveState = 'retreat';
      }
      this.clamp(bounds, true);
      return;
    }
    if (this.diveState === 'retreat') {
      this.seek(this.homeX, this.homeY, this.speed * 1.2);
      const here = toField(this.x, this.y, this.heading, bounds.width, bounds.height);
      const home = toField(this.homeX, this.homeY, this.heading, bounds.width, bounds.height);
      if (here.depth >= home.depth - 12 / Math.max(bounds.width, bounds.height)) {
        this.diveState = 'patrol';
        this.nextDiveAt = time + 1200 + Math.random() * 1400;
      }
      this.clamp(bounds, true);
      return;
    }
    const w = this.phase * 0.002;
    this.seek(
      this.homeX + forward.x * Math.sin(w) * 18 + perp.x * Math.sin(w * 1.4) * this.amp * 0.7,
      this.homeY + forward.y * Math.sin(w) * 18 + perp.y * Math.sin(w * 1.4) * this.amp * 0.7,
      this.speed,
    );
    this.clamp(bounds, false);
  }

  hideHealthBar() {
    this.healthBar?.clear();
    this.healthBar?.setVisible(false);
  }

  private syncHealthBar() {
    if (!this.active || this.maxHp <= 1 || this.hp <= 0) {
      this.hideHealthBar();
      return;
    }
    if (!this.healthBar || !this.healthBar.scene) {
      this.healthBar = this.scene.add.graphics().setDepth(4);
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
