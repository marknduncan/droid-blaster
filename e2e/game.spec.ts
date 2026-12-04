import { expect, test, type Page } from '@playwright/test';

type EnemyHook = {
  active: boolean;
  hp: number;
  maxHp: number;
  tint: number;
  tintMode: number;
  x: number;
  y: number;
  homeX: number;
  homeY: number;
  takeHit: () => boolean;
  arm: (
    kind: string,
    level: number,
    x: number,
    y: number,
    homeX: number,
    homeY: number,
    now: number,
  ) => void;
};

type PlayHook = {
  enemies: { getChildren: () => EnemyHook[] };
  time: { now: number };
  overlayKind: 'none' | 'pause' | 'settings' | 'shop' | 'howto';
  flyFromHangar: () => void;
  turnView: () => void;
  endRun: () => void;
  physics: { world: { isPaused: boolean } };
  turning: boolean;
  viewFacing: 'right' | 'up';
  ship: { x: number; y: number; angle: number };
  loadout: { credits: number; gun: number; spread: boolean; shield: boolean };
};

declare global {
  interface Window {
    __droidBlaster?: {
      scene: {
        getScene: (key: string) => PlayHook;
        start: (key: string) => void;
        isActive: (key: string) => boolean;
      };
    };
  }
}

function crashLines(errors: string[]): string[] {
  return errors.filter((line) => /TypeError|FILL|setTintMode/i.test(line));
}

async function collectErrors(page: Page): Promise<string[]> {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') {
      errors.push(message.text());
    }
  });
  return errors;
}

async function gotoTitle(page: Page): Promise<string[]> {
  const errors = await collectErrors(page);
  await page.goto('/');
  await page.waitForFunction(() => window.__droidBlaster?.scene.isActive('title'));
  await expect(page.locator('#game canvas')).toBeVisible();
  return errors;
}

async function gotoPlay(page: Page): Promise<string[]> {
  const errors = await gotoTitle(page);
  await page.evaluate(() => window.__droidBlaster!.scene.start('play'));
  await page.waitForFunction(() => window.__droidBlaster?.scene.getScene('play')?.overlayKind === 'shop');
  await page.evaluate(() => window.__droidBlaster!.scene.getScene('play').flyFromHangar());
  await page.waitForFunction(() => {
    const scene = window.__droidBlaster?.scene.getScene('play');
    return scene?.overlayKind === 'none' && Boolean(scene.enemies.getChildren().some((enemy) => enemy.active));
  });
  return errors;
}

test('boots to the splash instead of a run', async ({ page }) => {
  const errors = await gotoTitle(page);
  const boot = await page.evaluate(() => ({
    title: window.__droidBlaster!.scene.isActive('title'),
    play: window.__droidBlaster!.scene.isActive('play'),
  }));
  expect(boot).toEqual({ title: true, play: false });
  expect(crashLines(errors)).toEqual([]);
});

test('play from the splash starts a wave', async ({ page }) => {
  const errors = await gotoTitle(page);
  await page.locator('#game canvas').click({ position: { x: 8, y: 8 } });
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => window.__droidBlaster?.scene.isActive('play'));
  await page.waitForFunction(() => window.__droidBlaster?.scene.getScene('play')?.overlayKind === 'shop');
  await page.waitForTimeout(550);
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => {
    const scene = window.__droidBlaster?.scene.getScene('play');
    return scene?.overlayKind === 'none' && Boolean(scene.enemies.getChildren().some((enemy) => enemy.active));
  });
  const play = await page.evaluate(() => {
    const scene = window.__droidBlaster!.scene.getScene('play');
    return {
      play: window.__droidBlaster!.scene.isActive('play'),
      overlay: scene.overlayKind,
      alive: scene.enemies.getChildren().some((enemy) => enemy.active),
    };
  });
  expect(play.play).toBe(true);
  expect(play.overlay).toBe('none');
  expect(play.alive).toBe(true);
  expect(crashLines(errors)).toEqual([]);
});

test('settings can mute music from the splash', async ({ page }) => {
  const errors = await gotoTitle(page);
  const stored = await page.evaluate(() => {
    const scene = window.__droidBlaster!.scene.getScene('title') as unknown as {
      showSettings: () => void;
      nudge: (bus: 'music' | 'sfx', direction: -1 | 1) => void;
    };
    scene.showSettings();
    scene.nudge('music', 1);
    return localStorage.getItem('droid-blaster-settings');
  });
  expect(stored).toBeTruthy();
  expect(JSON.parse(stored!)).toMatchObject({ music: 0 });
  expect(crashLines(errors)).toEqual([]);
});

test('boots into play without a tint TypeError', async ({ page }) => {
  const errors = await gotoPlay(page);
  const boot = await page.evaluate(() => {
    const scene = window.__droidBlaster!.scene.getScene('play');
    return {
      alive: scene.enemies.getChildren().some((enemy) => enemy.active),
    };
  });
  expect(boot.alive).toBe(true);
  expect(crashLines(errors)).toEqual([]);
});

test('a remaining-HP hit flashes white and does not crash', async ({ page }) => {
  const errors = await gotoPlay(page);
  const result = await page.evaluate(() => {
    const scene = window.__droidBlaster!.scene.getScene('play');
    const enemy = scene.enemies.getChildren().find((child) => child.active);
    if (!enemy) {
      return { ok: false, reason: 'no enemy' };
    }
    enemy.arm('gunner', 2, enemy.x, enemy.y, enemy.homeX, enemy.homeY, scene.time.now);
    try {
      const died = enemy.takeHit();
      return {
        ok: true,
        died,
        hp: enemy.hp,
        maxHp: enemy.maxHp,
        tintMode: enemy.tintMode,
        tint: enemy.tint,
        active: enemy.active,
      };
    } catch (error) {
      return { ok: false, error: String(error) };
    }
  });
  expect(result).toMatchObject({
    ok: true,
    died: false,
    hp: 1,
    maxHp: 2,
    active: true,
    tintMode: 1,
    tint: 0xffffff,
  });
  expect(crashLines(errors)).toEqual([]);
});

test('A toggles between side-scroller and vertical shmup', async ({ page }) => {
  const errors = await gotoPlay(page);
  await page.locator('#game canvas').click({ position: { x: 8, y: 8 } });
  const before = await page.evaluate(() => {
    const scene = window.__droidBlaster!.scene.getScene('play');
    return { facing: scene.viewFacing, turning: scene.turning, x: scene.ship.x, y: scene.ship.y };
  });
  expect(before.facing).toBe('right');
  expect(before.turning).toBe(false);
  expect(before.x).toBeLessThan(250);
  await page.keyboard.press('KeyA');
  await page.waitForFunction(() => {
    const scene = window.__droidBlaster?.scene.getScene('play');
    return scene?.viewFacing === 'up' && scene.turning === false;
  });
  const vertical = await page.evaluate(() => {
    const scene = window.__droidBlaster!.scene.getScene('play');
    return { facing: scene.viewFacing, x: scene.ship.x, y: scene.ship.y, angle: scene.ship.angle };
  });
  expect(vertical.facing).toBe('up');
  expect(vertical.y).toBeGreaterThan(400);
  expect(vertical.x).toBeGreaterThan(400);
  expect([270, -90]).toContain(vertical.angle);
  await page.keyboard.up('KeyA');
  await page.waitForTimeout(50);
  await page.keyboard.press('KeyA');
  await page.waitForFunction(() => {
    const scene = window.__droidBlaster?.scene.getScene('play');
    return scene?.viewFacing === 'right' && scene.turning === false;
  });
  expect(crashLines(errors)).toEqual([]);
});

test('the hangar opens before the first wave', async ({ page }) => {
  const errors = await gotoTitle(page);
  await page.evaluate(() => window.__droidBlaster!.scene.start('play'));
  await page.waitForFunction(() => window.__droidBlaster?.scene.getScene('play')?.overlayKind === 'shop');
  const hangar = await page.evaluate(() => {
    const scene = window.__droidBlaster!.scene.getScene('play');
    return {
      overlay: scene.overlayKind,
      alive: scene.enemies.getChildren().some((enemy) => enemy.active),
      credits: scene.loadout.credits,
    };
  });
  expect(hangar).toEqual({ overlay: 'shop', alive: false, credits: 400 });
  expect(crashLines(errors)).toEqual([]);
});

test('how to is on the splash after play', async ({ page }) => {
  const errors = await gotoTitle(page);
  const shown = await page.evaluate(() => {
    const scene = window.__droidBlaster!.scene.getScene('title') as unknown as { showHowTo: () => void; screen?: string };
    scene.showHowTo();
    return (scene as unknown as { screen: string }).screen;
  });
  expect(shown).toBe('howto');
  expect(crashLines(errors)).toEqual([]);
});

test('how to is on the game over menu', async ({ page }) => {
  const errors = await gotoPlay(page);
  await page.evaluate(() => window.__droidBlaster!.scene.getScene('play').endRun());
  await page.locator('#game canvas').click({ position: { x: 8, y: 8 } });
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  const overlay = await page.evaluate(() => window.__droidBlaster!.scene.getScene('play').overlayKind);
  expect(overlay).toBe('howto');
  expect(crashLines(errors)).toEqual([]);
});

test('esc opens the pause menu', async ({ page }) => {
  const errors = await gotoPlay(page);
  await page.locator('#game canvas').click({ position: { x: 8, y: 8 } });
  await page.keyboard.press('Escape');
  const paused = await page.evaluate(() => {
    const scene = window.__droidBlaster!.scene.getScene('play');
    return { overlay: scene.overlayKind, world: scene.physics.world.isPaused };
  });
  expect(paused).toEqual({ overlay: 'pause', world: true });
  await page.keyboard.press('Escape');
  const resumed = await page.evaluate(() => {
    const scene = window.__droidBlaster!.scene.getScene('play');
    return { overlay: scene.overlayKind, world: scene.physics.world.isPaused };
  });
  expect(resumed).toEqual({ overlay: 'none', world: false });
  expect(crashLines(errors)).toEqual([]);
});

test('the last hit still destroys a gunner', async ({ page }) => {
  const errors = await gotoPlay(page);
  const result = await page.evaluate(() => {
    const scene = window.__droidBlaster!.scene.getScene('play');
    const enemy = scene.enemies.getChildren().find((child) => child.active);
    if (!enemy) {
      return { ok: false, reason: 'no enemy' };
    }
    enemy.arm('gunner', 2, enemy.x, enemy.y, enemy.homeX, enemy.homeY, scene.time.now);
    const first = enemy.takeHit();
    const second = enemy.takeHit();
    return { ok: true, first, second, active: enemy.active, hp: enemy.hp };
  });
  expect(result).toMatchObject({
    ok: true,
    first: false,
    second: true,
    active: false,
    hp: 0,
  });
  expect(crashLines(errors)).toEqual([]);
});
