import Phaser from 'phaser';

/** Quiet sky extras. One of each at a time, long gaps, low alpha. */
export class SkyDressing {
  private readonly moon: Phaser.GameObjects.Image;
  private readonly planet: Phaser.GameObjects.Image;
  private readonly streak: Phaser.GameObjects.Image;
  private nextMoonAt: number;
  private nextPlanetAt: number;
  private nextStreakAt: number;
  private streakVx = 0;
  private streakVy = 0;

  constructor(private readonly scene: Phaser.Scene) {
    const now = scene.time.now;
    this.moon = scene.add.image(-80, 140, 'sky-moon').setDepth(0.4).setAlpha(0.5).setVisible(false);
    this.planet = scene.add.image(-80, 300, 'sky-planet').setDepth(0.35).setAlpha(0.46).setVisible(false);
    this.streak = scene.add
      .image(-80, 120, 'sky-streak')
      .setDepth(1.6)
      .setAlpha(0)
      .setVisible(false)
      .setOrigin(0.9, 0.5);
    this.nextMoonAt = now + 600;
    this.nextPlanetAt = now + 5200;
    this.nextStreakAt = now + 2800;
  }

  update(time: number, delta: number) {
    const step = delta / 16.67;
    this.drift(this.moon, time, 0.28 * step, 16000, 32000, () => this.placeMoon());
    this.drift(this.planet, time, 0.14 * step, 24000, 42000, () => this.placePlanet());
    this.updateStreak(time, step);
  }

  private drift(
    body: Phaser.GameObjects.Image,
    time: number,
    speed: number,
    gapMin: number,
    gapMax: number,
    place: () => void,
  ) {
    if (body.visible) {
      body.x -= speed;
      if (body.x < -body.width) {
        body.setVisible(false);
        if (body === this.moon) {
          this.nextMoonAt = time + Phaser.Math.Between(gapMin, gapMax);
        } else {
          this.nextPlanetAt = time + Phaser.Math.Between(gapMin, gapMax);
        }
      }
      return;
    }
    const due = body === this.moon ? this.nextMoonAt : this.nextPlanetAt;
    if (time >= due) {
      place();
      body.setVisible(true);
    }
  }

  private placeMoon() {
    const { width } = this.scene.scale;
    this.moon.setPosition(width + this.moon.width, Phaser.Math.Between(96, 190));
  }

  private placePlanet() {
    const { width } = this.scene.scale;
    this.planet.setPosition(width + this.planet.width, Phaser.Math.Between(230, 390));
  }

  private updateStreak(time: number, step: number) {
    if (this.streak.visible) {
      this.streak.x += this.streakVx * step;
      this.streak.y += this.streakVy * step;
      this.streak.alpha = Math.max(0, this.streak.alpha - 0.01 * step);
      if (this.streak.alpha <= 0.05 || this.streak.x < -40 || this.streak.y > this.scene.scale.height) {
        this.streak.setVisible(false);
        this.nextStreakAt = time + Phaser.Math.Between(9000, 18000);
      }
      return;
    }
    if (time >= this.nextStreakAt) {
      const { width } = this.scene.scale;
      this.streak.setPosition(width * Phaser.Math.FloatBetween(0.35, 0.95), Phaser.Math.Between(80, 240));
      this.streak.setRotation(Phaser.Math.FloatBetween(-0.55, -0.22));
      this.streak.setAlpha(0.88);
      this.streak.setVisible(true);
      this.streakVx = Phaser.Math.FloatBetween(-7.5, -5.2);
      this.streakVy = Phaser.Math.FloatBetween(1.6, 2.8);
    }
  }
}
