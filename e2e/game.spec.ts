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
};

declare global {
  interface Window {
    __droidBlaster?: {
      scene: { getScene: (key: string) => PlayHook };
    };
  }
}

function crashLines(errors: string[]): string[] {
  return errors.filter((line) => /TypeError|FILL|setTintMode/i.test(line));
}

async function gotoPlay(page: Page): Promise<string[]> {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') {
      errors.push(message.text());
    }
  });
  await page.goto('/');
  await page.waitForFunction(() => {
    const scene = window.__droidBlaster?.scene.getScene('play');
    return Boolean(scene?.enemies?.getChildren?.().length);
  });
  await expect(page.locator('#game canvas')).toBeVisible();
  return errors;
}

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
