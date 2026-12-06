import { expect, test, type Page } from '@playwright/test';
import { GAME_TITLE } from '../src/game/brand';
import { DEBUG_GOLD } from '../src/game/debug';
import { RETURN_TO_PORT, SECTORS } from '../src/game/campaign';
import { SOURCES, type StoryPage, wrapStory } from '../src/game/story';
import { layoutText } from '../src/game/Trixels/font';

type GoldHook = {
  active: boolean;
  x: number;
  y: number;
  value: number;
};

type CubeHook = {
  active: boolean;
  x: number;
  y: number;
  cubeId: string;
};

type PowerHook = {
  active: boolean;
  x: number;
  y: number;
  kind: string;
};

type EnemyHook = {
  active: boolean;
  kind: string;
  hp: number;
  maxHp: number;
  shieldHp: number;
  shieldMax: number;
  score: number;
  tint: number;
  tintMode: number;
  shotGrade: number;
  laserKey: string;
  shotPower: number;
  entering: boolean;
  x: number;
  y: number;
  homeX: number;
  homeY: number;
  takeHit: () => boolean;
  healthBar?: { visible: boolean } | null;
  body?: { velocity: { x: number; y: number } } | null;
  arm: (
    kind: string,
    level: number,
    x: number,
    y: number,
    homeX: number,
    homeY: number,
    now: number,
  ) => void;
  steer: (
    shipX: number,
    shipY: number,
    time: number,
    delta: number,
    bounds: {
      heading: 'right' | 'up';
      width: number;
      height: number;
      minDepth: number;
      maxDepth: number;
      diveDepth: number;
      minAcross: number;
      maxAcross: number;
    },
    shots?: { x: number; y: number; vx: number; vy: number }[],
  ) => void;
};

type LabelHook = { image: { visible: boolean; texture: { key: string } } };
type PlayHook = {
  enemies: { getChildren: () => EnemyHook[] };
  time: { now: number };
  overlayKind: 'none' | 'pause' | 'settings' | 'shop' | 'howto' | 'story' | 'data';
  storyPhase: 'brief' | 'win' | 'cube';
  story: {
    title: LabelHook; speaker: LabelHook; count: LabelHook; rows: LabelHook[];
    portrait: { visible: boolean; texture: { key: string } };
  };
  storyIndex: number;
  storyReadyAt: number;
  pauseTitle: { image: { texture: { key: string } } };
  overTitle: { image: { visible: boolean; texture: { key: string } } };
  unreadCubes: string[];
  collectedCubes: string[];
  shieldHp: number;
  hp: number;
  golds: { getChildren: () => GoldHook[] };
  cubes: { getChildren: () => CubeHook[] };
  powerUps: {
    drop: (x: number, y: number, kind: string, heading: 'right' | 'up') => PowerHook | null;
    tryDrop: (x: number, y: number, context: { level: number; heading: 'right' | 'up'; kinds: string[] }) => boolean;
    killsSinceDrop: number;
    getChildren: () => PowerHook[];
  };
  dropContext: () => { level: number; heading: 'right' | 'up'; kinds: string[] };
  heartCount: number;
  defeatEnemy: (enemy: EnemyHook) => void;
  collectGold: (nugget: GoldHook) => void;
  collectCube: (cube: CubeHook) => void;
  collectPowerUp: (pickup: PowerHook) => void;
  openDataMenu: () => void;
  readCube: (id: string) => void;
  hurtShip: () => void;
  continueStory: () => void;
  startWave: (index: number) => void;
  sector: number;
  waveIndex: number;
  musicKey: string;
  musicPlaying: boolean;
  lastSfx: string;
  cueMusic: () => void;
  flyFromHangar: () => void;
  turnView: () => void;
  endRun: () => void;
  physics: { world: { isPaused: boolean } };
  turning: boolean;
  viewFacing: 'right' | 'up';
  ship: { x: number; y: number; angle: number; depth: number; texture: { key: string }; width: number; height: number };
  dust: { theme: string; moteCount: number; far: { depth: number }; near: { depth: number } };
  banner: { image: { visible: boolean } };
  hangar: { tab: 'fly' | 'hull' | 'gear' | 'wing' };
  wings: { sprites: { visible: boolean; x: number; y: number }[]; liveCount: () => number };
  buyHull: (id: 'keel' | 'rake' | 'bulk' | 'glass') => void;
  buyWing: (slot: number) => void;
  lasers: { getChildren: () => { active: boolean; x: number; y: number }[] };
  loadout: {
    credits: number;
    gun: number;
    spread: boolean;
    shield: boolean;
    magnet: boolean;
    hull: 'keel' | 'rake' | 'bulk' | 'glass';
    wings: { owned: boolean; gun: number }[];
  };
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

async function reachHangar(page: Page): Promise<void> {
  await page.waitForFunction(() => {
    const overlay = window.__droidBlaster?.scene.getScene('play')?.overlayKind;
    return overlay === 'shop' || overlay === 'story';
  });
  await page.evaluate(() => {
    const scene = window.__droidBlaster!.scene.getScene('play');
    for (let i = 0; scene.overlayKind === 'story' && i < 10; i++) {
      scene.continueStory();
    }
  });
  await page.waitForFunction(() => window.__droidBlaster?.scene.getScene('play')?.overlayKind === 'shop');
}

async function gotoHangar(page: Page): Promise<string[]> {
  const errors = await gotoTitle(page);
  await page.keyboard.press('Enter'); // PLAY also stops the title scene from handling further keys.
  await reachHangar(page);
  return errors;
}

async function gotoPlay(page: Page): Promise<string[]> {
  const errors = await gotoHangar(page);
  await page.evaluate(() => window.__droidBlaster!.scene.getScene('play').flyFromHangar());
  await page.waitForFunction(() => {
    const scene = window.__droidBlaster?.scene.getScene('play');
    return scene?.overlayKind === 'none' && Boolean(scene.enemies.getChildren().some((enemy) => enemy.active));
  });
  return errors;
}

test('boots to the splash instead of a run', async ({ page }) => {
  const errors = await gotoTitle(page);
  await expect(page).toHaveTitle(GAME_TITLE);
  const boot = await page.evaluate(() => ({
    title: (window.__droidBlaster!.scene.getScene('title') as unknown as {
      gameTitle: { image: { texture: { key: string } } };
    }).gameTitle.image.texture.key.split(':').pop(),
    play: window.__droidBlaster!.scene.isActive('play'),
  }));
  expect(boot).toEqual({ title: 'ANTARES', play: false });
  expect(crashLines(errors)).toEqual([]);
});

test('debug keeps credits last and can open a later sector briefing', async ({ page }) => {
  const errors = await gotoTitle(page);
  const menu = await page.evaluate(() => {
    const scene = window.__droidBlaster!.scene.getScene('title') as unknown as {
      mainItems: () => { id: string }[];
      showDebug: () => void;
      startPlay: (sector?: number) => void;
      screen: string;
    };
    return { ids: scene.mainItems().map((item) => item.id), screen: scene.screen };
  });
  expect(menu.ids.at(-1)).toBe('credits');
  expect(menu.ids).toContain('debug');
  await page.evaluate(() => {
    const scene = window.__droidBlaster!.scene.getScene('title') as unknown as {
      startPlay: (sector?: number, unlockCubes?: boolean) => void;
    };
    scene.startPlay(3, true);
  });
  await page.waitForFunction(() => window.__droidBlaster?.scene.isActive('play'));
  await page.waitForFunction(() => window.__droidBlaster?.scene.getScene('play')?.overlayKind === 'story');
  const jump = await page.evaluate(() => {
    const scene = window.__droidBlaster!.scene.getScene('play');
    return {
      sector: scene.sector,
      phase: scene.storyPhase,
      title: scene.story.title.image.texture.key.replace(/^px:[^:]+:[^:]+:/, ''),
      cubes: [...scene.collectedCubes],
      unread: scene.unreadCubes.length,
    };
  });
  expect(jump.sector).toBe(3);
  expect(jump.phase).toBe('brief');
  expect(jump.title).toBe('GLASS RELAY');
  expect(jump.cubes).toEqual(['keel-yard', 'keel-warden', 'foundry-heat', 'foundry-smelter', 'glass-memo', 'glass-knight']);
  expect(jump.unread).toBe(6);
  expect(crashLines(errors)).toEqual([]);
});

test('debug pause helpers skip to the boss and grant gold', async ({ page }) => {
  const errors = await gotoPlay(page);
  const before = await page.evaluate(() => {
    const scene = window.__droidBlaster!.scene.getScene('play');
    return { credits: scene.loadout.credits, wave: scene.waveIndex, sector: scene.sector };
  });
  await page.evaluate(() => {
    const scene = window.__droidBlaster!.scene.getScene('play') as PlayHook & {
      debugAddGold: () => void;
      debugSkipToBoss: () => void;
      openPause: () => void;
    };
    scene.debugAddGold();
    scene.debugSkipToBoss();
  });
  await page.waitForFunction(() => {
    const scene = window.__droidBlaster?.scene.getScene('play');
    return scene?.overlayKind === 'none' && scene.waveIndex === 5;
  });
  const after = await page.evaluate(() => {
    const scene = window.__droidBlaster!.scene.getScene('play');
    const boss = scene.enemies.getChildren().find((enemy) => enemy.active);
    return {
      credits: scene.loadout.credits,
      wave: scene.waveIndex,
      sector: scene.sector,
      boss: boss?.kind,
      live: scene.enemies.getChildren().filter((enemy) => enemy.active).length,
    };
  });
  expect(after.credits).toBe(before.credits + DEBUG_GOLD);
  expect(after.wave).toBe(5);
  expect(after.sector).toBe(before.sector);
  expect(after.live).toBe(1);
  expect(after.boss).toBe(SECTORS[before.sector - 1].waves[5].ships[0]);
  expect(crashLines(errors)).toEqual([]);
});

test('past Ren is the blue recording and present Ren sits beside you', () => {
  expect(SOURCES.recording).toEqual({ name: 'Ren / recorded call', portrait: 'ren-recording' });
  expect(SOURCES.copilot).toEqual({ name: 'Ren / copilot', portrait: 'ren' });
  for (const page of [...RETURN_TO_PORT, ...SECTORS.flatMap(s => [...s.brief, ...s.cubes.map(c => c.entry)])]) {
    if (page.source === 'recording') expect(SOURCES[page.source].portrait).toBe('ren-recording');
    if (page.source === 'copilot') expect(SOURCES[page.source].portrait).toBe('ren');
  }
});

test('every line and punctuation mark fits the reader beside the portrait', () => {
  const pages = [...RETURN_TO_PORT, ...SECTORS.flatMap(sector => [
    ...sector.brief,
    ...sector.cubes.map(cube => cube.entry),
  ])];
  const chars = new Set<string>();
  for (const page of pages) {
    const lines = wrapStory(page);
    expect(lines.length).toBeLessThanOrEqual(5);
    expect(lines.join(' ')).toBe(page.text);
    for (const line of lines) {
      expect(layoutText(line, 3).width, line).toBeLessThanOrEqual(1088 - (page.source === 'log' ? 112 : 350));
      for (const char of line.toUpperCase()) if (char !== ' ') chars.add(char);
    }
  }
  for (const { name } of Object.values(SOURCES)) {
    for (const char of name.toUpperCase()) if (char !== ' ') chars.add(char);
  }
  expect(Array.from(chars)).toEqual(expect.arrayContaining([',', "'", ':', '"']));
  for (const char of chars) expect(layoutText(char).pixels.some(Boolean), char).toBe(true);
  expect(new Set(SECTORS.flatMap(s => s.cubes.map(c => c.id))).size).toBe(8);
  for (const sector of SECTORS) {
    expect(sector.waves).toHaveLength(6);
    expect(sector.cubes).toHaveLength(2);
    for (const cube of sector.cubes) expect(cube.wave).toBeLessThan(sector.waves.length - 1);
  }
});

async function checkPage(page: Page, title: string, pages: StoryPage[], index: number) {
  const card = await page.evaluate(() => {
    const { story } = window.__droidBlaster!.scene.getScene('play');
    const text = (label: LabelHook) => label.image.visible ? label.image.texture.key.replace(/^px:[^:]+:[^:]+:/, '') : null;
    return {
      title: text(story.title), speaker: text(story.speaker), count: text(story.count),
      message: story.rows.map(text).filter(Boolean).join(' '),
      portrait: story.portrait.visible ? story.portrait.texture.key : null,
    };
  });
  const source = SOURCES[pages[index].source];
  expect(card).toEqual({ title, speaker: source.name, count: `${index + 1} OF ${pages.length}`,
    message: pages[index].text, portrait: source.portrait ? `portrait-${source.portrait}` : null });
}

test('play from the splash starts a wave', async ({ page }) => {
  const errors = await gotoTitle(page);
  await page.locator('#game canvas').click({ position: { x: 8, y: 8 } });
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => window.__droidBlaster?.scene.isActive('play'));
  await page.waitForFunction(() => window.__droidBlaster?.scene.getScene('play')?.overlayKind === 'story');
  await page.waitForFunction(() => {
    const scene = window.__droidBlaster!.scene.getScene('play');
    return scene.time.now >= scene.storyReadyAt;
  });
  const { name, brief } = SECTORS[0];
  const canvas = page.locator('#game canvas');
  const box = (await canvas.boundingBox())!;
  for (let i = 0; i < brief.length; i++) {
    await checkPage(page, name, brief, i);
    if (i === 0) {
      await canvas.click({ position: { x: 829 * box.width / 1200, y: 460 * box.height / 600 } });
    } else if (i === 1) {
      await page.keyboard.press('ArrowLeft');
      await checkPage(page, name, brief, 0);
      await page.keyboard.press('Enter');
      await page.keyboard.down('Space');
      await page.keyboard.down('Space'); // Held keys must not skip the following speaker.
      await page.keyboard.up('Space');
    } else {
      await page.keyboard.press('Enter');
    }
  }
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
    const full = enemy.healthBar?.visible ?? false;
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
        full,
        damaged: enemy.healthBar?.visible ?? false,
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
    full: false,
    damaged: true,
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
  const errors = await gotoHangar(page);
  const hangar = await page.evaluate(() => {
    const scene = window.__droidBlaster!.scene.getScene('play');
    return {
      overlay: scene.overlayKind,
      alive: scene.enemies.getChildren().some((enemy) => enemy.active),
      credits: scene.loadout.credits,
      music: scene.musicKey,
    };
  });
  expect(hangar).toEqual({ overlay: 'shop', alive: false, credits: 150, music: 'overview' });
  expect(crashLines(errors)).toEqual([]);
});

test('the hangar splits fly hull gear and wing bays', async ({ page }) => {
  const errors = await gotoHangar(page);
  const start = await page.evaluate(() => window.__droidBlaster!.scene.getScene('play').hangar.tab);
  expect(start).toBe('fly');
  await page.waitForTimeout(550);
  await page.keyboard.press('ArrowRight');
  const hull = await page.evaluate(() => window.__droidBlaster!.scene.getScene('play').hangar.tab);
  expect(hull).toBe('hull');
  await page.locator('#game canvas').screenshot({ path: '/tmp/hangar-hull.png' });
  await page.keyboard.press('ArrowRight');
  const gear = await page.evaluate(() => window.__droidBlaster!.scene.getScene('play').hangar.tab);
  expect(gear).toBe('gear');
  await page.keyboard.press('ArrowRight');
  const wing = await page.evaluate(() => window.__droidBlaster!.scene.getScene('play').hangar.tab);
  expect(wing).toBe('wing');
  expect(crashLines(errors)).toEqual([]);
});

test('a bought hull changes the ship silhouette', async ({ page }) => {
  const errors = await gotoHangar(page);
  const before = await page.evaluate(() => {
    const scene = window.__droidBlaster!.scene.getScene('play');
    return { hull: scene.loadout.hull, key: scene.ship.texture.key, w: scene.ship.width, h: scene.ship.height };
  });
  expect(before.hull).toBe('keel');
  expect(before.key).toBe('ship-keel');
  await page.evaluate(() => {
    const scene = window.__droidBlaster!.scene.getScene('play');
    scene.loadout.credits = 5000;
    scene.buyHull('rake');
    scene.flyFromHangar();
  });
  const after = await page.evaluate(() => {
    const scene = window.__droidBlaster!.scene.getScene('play');
    return { hull: scene.loadout.hull, key: scene.ship.texture.key, w: scene.ship.width, h: scene.ship.height };
  });
  expect(after.hull).toBe('rake');
  expect(after.key).toBe('ship-rake');
  expect(after.w).not.toBe(before.w);
  await page.locator('#game canvas').screenshot({ path: '/tmp/ship-rake.png' });
  expect(crashLines(errors)).toEqual([]);
});

test('a wing drone flies beside the ship and fires', async ({ page }) => {
  const errors = await gotoHangar(page);
  await page.evaluate(() => {
    const scene = window.__droidBlaster!.scene.getScene('play');
    scene.loadout.credits = 5000;
    scene.buyWing(0);
    scene.flyFromHangar();
  });
  const parked = await page.evaluate(() => {
    const scene = window.__droidBlaster!.scene.getScene('play');
    const wing = scene.wings.sprites[0];
    return {
      count: scene.wings.liveCount(),
      visible: wing.visible,
      dx: Math.abs(wing.x - scene.ship.x),
      dy: Math.abs(wing.y - scene.ship.y),
    };
  });
  expect(parked.count).toBe(1);
  expect(parked.visible).toBe(true);
  expect(parked.dy).toBeGreaterThan(20);
  await page.waitForTimeout(700);
  const shots = await page.evaluate(() => {
    const scene = window.__droidBlaster!.scene.getScene('play');
    return scene.lasers.getChildren().filter((laser) => laser.active).length;
  });
  expect(shots).toBeGreaterThan(0);
  await page.locator('#game canvas').screenshot({ path: '/tmp/wing-drone.png' });
  expect(crashLines(errors)).toEqual([]);
});

test('the keel moon sits fully on the wallpaper', async ({ page }) => {
  const errors = await gotoPlay(page);
  const clip = await page.evaluate(() => {
    const scene = window.__droidBlaster!.scene.getScene('play') as unknown as {
      textures: { get: (key: string) => { getSourceImage: () => CanvasImageSource } };
    };
    const image = scene.textures.get('space').getSourceImage() as HTMLCanvasElement;
    const ctx = image.getContext('2d');
    if (!ctx) {
      return { ok: false, reason: 'no ctx' };
    }
    const { width, height } = image;
    const sky = [16, 12, 28];
    const rowHasPaint = (y: number) => {
      const data = ctx.getImageData(0, y, width, 1).data;
      for (let i = 0; i < data.length; i += 4) {
        if (
          Math.abs(data[i] - sky[0]) > 10 ||
          Math.abs(data[i + 1] - sky[1]) > 10 ||
          Math.abs(data[i + 2] - sky[2]) > 10
        ) {
          return true;
        }
      }
      return false;
    };
    return {
      ok: true,
      width,
      height,
      topCut: rowHasPaint(0),
      bottomCut: rowHasPaint(height - 1),
    };
  });
  expect(clip).toMatchObject({ ok: true, bottomCut: false, topCut: false });
  await page.locator('#game canvas').screenshot({ path: '/tmp/moon-keel.png' });
  expect(crashLines(errors)).toEqual([]);
});

test('credits is on the splash', async ({ page }) => {
  const errors = await gotoTitle(page);
  const shown = await page.evaluate(() => {
    const scene = window.__droidBlaster!.scene.getScene('title') as unknown as { showCredits: () => void; screen?: string };
    scene.showCredits();
    return scene.screen;
  });
  expect(shown).toBe('credits');
  expect(crashLines(errors)).toEqual([]);
});

test('touch stick and fire feed the same ship controls', async ({ page }) => {
  const errors = await gotoPlay(page);
  const result = await page.evaluate(() => {
    const scene = window.__droidBlaster!.scene.getScene('play') as PlayHook & {
      touch: { moveX: number; moveY: number; firing: boolean; setCombatActive: (active: boolean) => void } | null;
      moveShip: () => void;
      wantsFire: () => boolean;
      ship: Phaser.Physics.Arcade.Image;
    };
    // Simultaneous move + fire must both apply in one frame.
    scene.touch = {
      moveX: 1,
      moveY: 0,
      firing: true,
      setCombatActive() {},
    };
    scene.moveShip();
    return {
      vx: scene.ship.body?.velocity.x ?? 0,
      firing: scene.wantsFire(),
      pointers: window.__droidBlaster!.input.pointers.length,
    };
  });
  expect(result.vx).toBeGreaterThan(0);
  expect(result.firing).toBe(true);
  expect(crashLines(errors)).toEqual([]);
});

test('high scores are on the splash and keep initials', async ({ page }) => {
  await page.route('**/api/antares/high-scores**', async (route) => {
    if (route.request().method() === 'GET') {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([{ initials: 'MDN', score: 4242 }]),
      });
      return;
    }
    await route.fulfill({ status: 200, contentType: 'application/json', body: '[]' });
  });
  const errors = await gotoTitle(page);
  await page.evaluate(() => {
    const scene = window.__droidBlaster!.scene.getScene('title') as unknown as { showScores: () => void };
    scene.showScores();
  });
  await page.waitForFunction(() => {
    const scene = window.__droidBlaster!.scene.getScene('title') as unknown as {
      screen?: string;
      scoreLabels: { image: { visible: boolean; texture: { key: string } } }[];
    };
    const top = scene.scoreLabels[0]?.image.texture.key ?? '';
    return scene.screen === 'scores' && top.includes('MDN') && top.includes('4242');
  });
  expect(crashLines(errors)).toEqual([]);
});

test('high scores still open after returning from a scored run', async ({ page }) => {
  await page.route('**/api/antares/high-scores/session', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ token: 'c'.repeat(40), expires_in: 3600 }),
    });
  });
  await page.route('**/api/antares/high-scores', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify([{ initials: 'MDN', score: 9001 }]),
    });
  });
  const errors = await gotoPlay(page);
  await page.evaluate(() => {
    const scene = window.__droidBlaster!.scene.getScene('play') as PlayHook & {
      score: number;
      endRun: () => void;
      quitToTitle: () => void;
    };
    scene.score = 9001;
    scene.endRun();
  });
  await page.waitForFunction(() => {
    const scene = window.__droidBlaster!.scene.getScene('play') as PlayHook & { enteringInitials: boolean };
    return scene.enteringInitials;
  });
  await page.locator('#game canvas').click({ position: { x: 8, y: 8 } });
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => {
    const scene = window.__droidBlaster!.scene.getScene('play') as PlayHook & { enteringInitials: boolean };
    return !scene.enteringInitials;
  });
  await page.evaluate(() => {
    const scene = window.__droidBlaster!.scene.getScene('play') as PlayHook & { quitToTitle: () => void };
    scene.quitToTitle();
  });
  await page.waitForFunction(() => window.__droidBlaster?.scene.isActive('title'));
  await page.evaluate(() => {
    const scene = window.__droidBlaster!.scene.getScene('title') as unknown as { showScores: () => void };
    scene.showScores();
  });
  await page.waitForFunction(() => {
    const scene = window.__droidBlaster!.scene.getScene('title') as unknown as {
      screen?: string;
      scoreLabels: { image: { visible: boolean; texture: { key: string } } }[];
    };
    return scene.screen === 'scores' && scene.scoreLabels.length === 10 && scene.scoreLabels[0]?.image.visible;
  });
  expect(crashLines(errors)).toEqual([]);
});

test('a qualifying score asks for initials on game over', async ({ page }) => {
  let board: { initials: string; score: number }[] = [];
  let lastSubmit: Record<string, unknown> | null = null;
  await page.route('**/api/antares/high-scores/session', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ token: 'a'.repeat(40), expires_in: 3600 }),
    });
  });
  await page.route('**/api/antares/high-scores', async (route) => {
    if (route.request().method() === 'POST') {
      lastSubmit = JSON.parse(route.request().postData() || '{}');
      board = [{ initials: String(lastSubmit.initials), score: Number(lastSubmit.score) }];
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(board) });
      return;
    }
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(board) });
  });
  const errors = await gotoPlay(page);
  await page.evaluate(() => {
    const scene = window.__droidBlaster!.scene.getScene('play') as PlayHook & {
      score: number;
      endRun: () => void;
    };
    scene.score = 9001;
    scene.endRun();
  });
  await page.waitForFunction(() => {
    const scene = window.__droidBlaster!.scene.getScene('play') as PlayHook & { enteringInitials: boolean };
    return scene.enteringInitials;
  });
  await page.locator('#game canvas').click({ position: { x: 8, y: 8 } });
  await page.keyboard.press('KeyM');
  await page.keyboard.press('KeyD');
  await page.keyboard.press('KeyN');
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => {
    const scene = window.__droidBlaster!.scene.getScene('play') as PlayHook & { enteringInitials: boolean };
    return !scene.enteringInitials;
  });
  expect(lastSubmit).toMatchObject({ initials: 'MDN', score: 9001, token: 'a'.repeat(40) });
  expect(board).toEqual([{ initials: 'MDN', score: 9001 }]);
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
  await page.route('**/api/antares/high-scores**', async (route) => {
    if (route.request().url().includes('/session')) {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ token: 'b'.repeat(40), expires_in: 3600 }),
      });
      return;
    }
    await route.fulfill({ status: 200, contentType: 'application/json', body: '[]' });
  });
  const errors = await gotoPlay(page);
  await page.evaluate(() => {
    const scene = window.__droidBlaster!.scene.getScene('play') as PlayHook & { score: number; endRun: () => void };
    scene.score = 0;
    scene.endRun();
  });
  await page.waitForFunction(() => {
    const scene = window.__droidBlaster!.scene.getScene('play') as PlayHook & {
      enteringInitials: boolean;
      overMenu: { isVisible: () => boolean };
    };
    return !scene.enteringInitials && scene.overMenu.isVisible();
  });
  await page.locator('#game canvas').click({ position: { x: 8, y: 8 } });
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  const overlay = await page.evaluate(() => window.__droidBlaster!.scene.getScene('play').overlayKind);
  expect(overlay).toBe('howto');
  expect(crashLines(errors)).toEqual([]);
});

test('pause menu opens how to play', async ({ page }) => {
  const errors = await gotoPlay(page);
  await page.locator('#game canvas').click({ position: { x: 8, y: 8 } });
  await page.keyboard.press('Escape');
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
    return {
      overlay: scene.overlayKind,
      world: scene.physics.world.isPaused,
      music: scene.musicPlaying,
    };
  });
  expect(paused).toEqual({ overlay: 'pause', world: true, music: false });
  await page.keyboard.press('Escape');
  const resumed = await page.evaluate(() => {
    const scene = window.__droidBlaster!.scene.getScene('play');
    return {
      overlay: scene.overlayKind,
      world: scene.physics.world.isPaused,
      music: scene.musicPlaying,
    };
  });
  expect(resumed).toEqual({ overlay: 'none', world: false, music: true });
  expect(crashLines(errors)).toEqual([]);
});

test('kills drop gold that only credits when collected', async ({ page }) => {
  const errors = await gotoPlay(page);
  const dropped = await page.evaluate(() => {
    const scene = window.__droidBlaster!.scene.getScene('play');
    const enemy = scene.enemies.getChildren().find((child) => child.active);
    if (!enemy) {
      return { ok: false, reason: 'no enemy' };
    }
    const before = scene.loadout.credits;
    const kill = { x: enemy.x, y: enemy.y, score: enemy.score };
    scene.defeatEnemy(enemy);
    const gold = scene.golds.getChildren().find((child) => child.active);
    return {
      ok: true,
      before,
      mid: scene.loadout.credits,
      gold,
      kill,
      magnet: scene.loadout.magnet,
    };
  });
  expect(dropped).toMatchObject({
    ok: true,
    before: 150,
    mid: 150,
    magnet: false,
  });
  expect(dropped.gold).toMatchObject({ active: true, value: dropped.kill?.score });
  expect(dropped.gold?.x).toBeCloseTo(dropped.kill?.x ?? 0, 0);
  expect(dropped.gold?.y).toBeCloseTo(dropped.kill?.y ?? 0, 0);
  await page.waitForTimeout(500);
  const drifted = await page.evaluate(() => {
    const scene = window.__droidBlaster!.scene.getScene('play');
    const gold = scene.golds.getChildren().find((child) => child.active);
    return {
      gold,
      credits: scene.loadout.credits,
      facing: scene.viewFacing,
    };
  });
  expect(drifted.credits).toBe(150);
  expect(drifted.gold).toMatchObject({ active: true });
  if (drifted.facing === 'up') {
    expect(drifted.gold?.y ?? 0).toBeGreaterThan(dropped.kill?.y ?? 0);
    expect(drifted.gold?.x).toBeCloseTo(dropped.kill?.x ?? 0, 0);
  } else {
    expect(drifted.gold?.x ?? 0).toBeLessThan(dropped.kill?.x ?? 0);
    expect(drifted.gold?.y).toBeCloseTo(dropped.kill?.y ?? 0, 0);
  }
  const collected = await page.evaluate(() => {
    const scene = window.__droidBlaster!.scene.getScene('play');
    const gold = scene.golds.getChildren().find((child) => child.active);
    if (!gold) {
      return { ok: false, credits: scene.loadout.credits };
    }
    scene.collectGold(gold);
    return { ok: true, credits: scene.loadout.credits, sfx: scene.lastSfx };
  });
  expect(collected).toEqual({
    ok: true,
    credits: 150 + (dropped.kill?.score ?? 0),
    sfx: 'pickup-gold',
  });
  expect(crashLines(errors)).toEqual([]);
});

test('unowned wing previews do not linger as ghost drones', async ({ page }) => {
  const errors = await gotoHangar(page);
  const browsed = await page.evaluate(() => {
    const scene = window.__droidBlaster!.scene.getScene('play');
    scene.hangar.setTab('wing');
    return {
      owned: scene.loadout.wings.map((wing) => wing.owned),
      preview: (scene.hangar as unknown as { previewWings: { visible: boolean }[] }).previewWings.map((wing) => wing.visible),
    };
  });
  expect(browsed.owned).toEqual([false, false]);
  expect(browsed.preview).toEqual([false, false]);
  await page.evaluate(() => window.__droidBlaster!.scene.getScene('play').flyFromHangar());
  await page.waitForFunction(() => window.__droidBlaster?.scene.getScene('play')?.overlayKind === 'none');
  const live = await page.evaluate(() => {
    const scene = window.__droidBlaster!.scene.getScene('play');
    return {
      drones: scene.wings.liveCount(),
      preview: (scene.hangar as unknown as { previewWings: { visible: boolean }[] }).previewWings.map((wing) => wing.visible),
      kinds: scene.dropContext().kinds,
    };
  });
  expect(live.drones).toBe(0);
  expect(live.preview).toEqual([false, false]);
  expect(live.kinds).not.toContain('wing');
  expect(crashLines(errors)).toEqual([]);
});

test('owned hangar wing previews do not stick into play', async ({ page }) => {
  const errors = await gotoHangar(page);
  await page.evaluate(() => {
    const scene = window.__droidBlaster!.scene.getScene('play');
    scene.loadout.credits = 5000;
    scene.buyWing(0);
    scene.buyWing(1);
    scene.hangar.setTab('wing');
  });
  const browsed = await page.evaluate(() => {
    const scene = window.__droidBlaster!.scene.getScene('play');
    return (scene.hangar as unknown as { previewWings: { visible: boolean; x: number }[] }).previewWings.map(
      (wing) => ({ visible: wing.visible, x: wing.x }),
    );
  });
  expect(browsed.every((wing) => wing.visible)).toBe(true);
  await page.evaluate(() => window.__droidBlaster!.scene.getScene('play').flyFromHangar());
  await page.waitForFunction(() => window.__droidBlaster?.scene.getScene('play')?.overlayKind === 'none');
  // Let a play frame park any leftover hangar preview sprites.
  await page.evaluate(() => new Promise<void>((resolve) => requestAnimationFrame(() => resolve())));
  const live = await page.evaluate(() => {
    const scene = window.__droidBlaster!.scene.getScene('play');
    const preview = (scene.hangar as unknown as { previewWings: { visible: boolean; active: boolean; x: number }[] }).previewWings;
    return {
      drones: scene.wings.liveCount(),
      preview: preview.map((wing) => ({ visible: wing.visible, active: wing.active, x: wing.x })),
    };
  });
  expect(live.drones).toBe(2);
  expect(live.preview.every((wing) => !wing.visible && !wing.active && wing.x < 0)).toBe(true);
  expect(crashLines(errors)).toEqual([]);
});

test('wings are hangar gear and stay fitted into the next sector', async ({ page }) => {
  const errors = await gotoHangar(page);
  await page.evaluate(() => {
    const scene = window.__droidBlaster!.scene.getScene('play');
    scene.loadout.credits = 5000;
    scene.buyWing(0);
  });
  const fitted = await page.evaluate(() => {
    const scene = window.__droidBlaster!.scene.getScene('play');
    return {
      owned: scene.loadout.wings.filter((wing) => wing.owned).length,
      kinds: scene.dropContext().kinds,
    };
  });
  expect(fitted.owned).toBe(1);
  expect(fitted.kinds).not.toContain('wing');
  await page.evaluate(() => {
    const scene = window.__droidBlaster!.scene.getScene('play') as PlayHook & {
      debugNextSector?: () => void;
      completeSector?: () => void;
    };
    if (scene.debugNextSector) {
      scene.debugNextSector();
    } else {
      scene.completeSector!();
    }
  });
  await page.waitForFunction(() => {
    const scene = window.__droidBlaster?.scene.getScene('play');
    return scene?.sector === 2 && scene.overlayKind === 'story';
  });
  const carried = await page.evaluate(() => {
    const scene = window.__droidBlaster!.scene.getScene('play');
    return {
      sector: scene.sector,
      owned: scene.loadout.wings.map((wing) => ({ owned: wing.owned, gun: wing.gun })),
      kinds: scene.dropContext().kinds,
    };
  });
  expect(carried.sector).toBe(2);
  expect(carried.owned[0]).toEqual({ owned: true, gun: 0 });
  expect(carried.kinds).not.toContain('wing');
  expect(crashLines(errors)).toEqual([]);
});

test('powerups that would not upgrade the ship are not dropped', async ({ page }) => {
  const errors = await gotoPlay(page);
  const sampled = await page.evaluate(() => {
    const scene = window.__droidBlaster!.scene.getScene('play');
    const disable = () => {
      scene.powerUps.getChildren().forEach((child) => {
        const sprite = child as unknown as { active: boolean; disableBody: (a: boolean, b: boolean) => void };
        if (sprite.active) {
          sprite.disableBody(true, true);
        }
      });
    };
    const roll = (times: number) => {
      const seen: string[] = [];
      for (let i = 0; i < times; i += 1) {
        disable();
        scene.powerUps.killsSinceDrop = 99;
        scene.powerUps.tryDrop(960, 280, scene.dropContext());
        const pickup = scene.powerUps.getChildren().find((child) => child.active);
        if (pickup) {
          seen.push(pickup.kind);
        }
      }
      disable();
      return seen;
    };
    scene.loadout.spread = true;
    scene.loadout.shield = true;
    scene.loadout.gun = 3;
    scene.heartCount = 8;
    scene.loadout.wings = [
      { owned: true, gun: 2 },
      { owned: true, gun: 2 },
    ];
    const none = scene.dropContext().kinds;
    const blocked = roll(25);
    scene.loadout.spread = false;
    scene.loadout.shield = false;
    scene.loadout.gun = 0;
    scene.heartCount = 4;
    scene.loadout.wings = [
      { owned: false, gun: 0 },
      { owned: false, gun: 0 },
    ];
    const open = scene.dropContext().kinds;
    return { none, blocked, open };
  });
  expect(sampled.none).toEqual([]);
  expect(sampled.blocked).toEqual([]);
  expect(sampled.open.sort()).toEqual(['heart', 'rapid', 'shield', 'spread'].sort());
  expect(crashLines(errors)).toEqual([]);
});

test('rapid heart and cube drops all drift along the shot axis', async ({ page }) => {
  const errors = await gotoPlay(page);
  const dropped = await page.evaluate(() => {
    const scene = window.__droidBlaster!.scene.getScene('play');
    scene.powerUps.getChildren().forEach((child) => {
      const sprite = child as unknown as { active: boolean; disableBody: (a: boolean, b: boolean) => void };
      if (sprite.active) {
        sprite.disableBody(true, true);
      }
    });
    const heading = scene.viewFacing;
    const x = scene.ship.x + 220;
    const y = scene.ship.y;
    scene.powerUps.drop(x, y - 40, 'rapid', heading);
    scene.powerUps.drop(x, y + 40, 'heart', heading);
    scene.cubes.drop(x, y, 'keel-yard', heading);
    return { x, y, heading };
  });
  await page.waitForTimeout(500);
  const drifted = await page.evaluate(() => {
    const scene = window.__droidBlaster!.scene.getScene('play');
    const rapid = scene.powerUps.getChildren().find((child) => child.active && child.kind === 'rapid');
    const heart = scene.powerUps.getChildren().find((child) => child.active && child.kind === 'heart');
    const cube = scene.cubes.getChildren().find((child) => child.active);
    return { rapid, heart, cube, heading: scene.viewFacing };
  });
  const axis = drifted.heading === 'up' ? 'y' : 'x';
  const along = (sprite: { x: number; y: number } | undefined) => (axis === 'y' ? sprite?.y ?? 0 : sprite?.x ?? 0);
  if (axis === 'y') {
    expect(along(drifted.rapid)).toBeGreaterThan(dropped.y - 40);
    expect(along(drifted.heart)).toBeGreaterThan(dropped.y + 40);
    expect(along(drifted.cube)).toBeGreaterThan(dropped.y);
  } else {
    expect(along(drifted.rapid)).toBeLessThan(dropped.x);
    expect(along(drifted.heart)).toBeLessThan(dropped.x);
    expect(along(drifted.cube)).toBeLessThan(dropped.x);
  }
  expect(crashLines(errors)).toEqual([]);
});

test('a hangar magnet pulls gold toward the ship', async ({ page }) => {
  const errors = await gotoPlay(page);
  const dropped = await page.evaluate(() => {
    const scene = window.__droidBlaster!.scene.getScene('play');
    scene.loadout.magnet = true;
    const enemy = scene.enemies.getChildren().find((child) => child.active);
    if (!enemy) {
      return { ok: false, reason: 'no enemy' };
    }
    const kill = { x: enemy.x, y: enemy.y };
    scene.defeatEnemy(enemy);
    const gold = scene.golds.getChildren().find((child) => child.active);
    return {
      ok: true,
      kill,
      spawnDist: gold ? Math.hypot(gold.x - scene.ship.x, gold.y - scene.ship.y) : 0,
    };
  });
  expect(dropped.ok).toBe(true);
  await page.waitForTimeout(500);
  const pulled = await page.evaluate(() => {
    const scene = window.__droidBlaster!.scene.getScene('play');
    const gold = scene.golds.getChildren().find((child) => child.active);
    if (!gold) {
      return { collected: true, dist: 0 };
    }
    return {
      collected: false,
      dist: Math.hypot(gold.x - scene.ship.x, gold.y - scene.ship.y),
    };
  });
  if (!pulled.collected) {
    expect(pulled.dist).toBeLessThan(dropped.spawnDist ?? Number.POSITIVE_INFINITY);
  }
  expect(crashLines(errors)).toEqual([]);
});

test('each sector cues its own music', async ({ page }) => {
  const errors = await gotoPlay(page);
  const keys = await page.evaluate(() => {
    const scene = window.__droidBlaster!.scene.getScene('play');
    const first = scene.musicKey;
    scene.sector = 3;
    scene.cueMusic();
    const glass = scene.musicKey;
    scene.sector = 4;
    scene.cueMusic();
    const core = scene.musicKey;
    return { first, glass, core };
  });
  expect(keys).toEqual({ first: 'overview', glass: 'music-glass', core: 'music-core' });
  expect(crashLines(errors)).toEqual([]);
});

test('all four rescue handoffs reach the ending without collecting any cubes', async ({ page }) => {
  const errors = await gotoTitle(page);
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => window.__droidBlaster?.scene.getScene('play')?.overlayKind === 'story');
  for (const sector of SECTORS) {
    const handoff = await page.evaluate(() => {
      const scene = window.__droidBlaster!.scene.getScene('play');
      return {
        paused: scene.physics.world.isPaused, overlay: scene.overlayKind, phase: scene.storyPhase,
        sector: scene.sector, wave: scene.waveIndex,
      };
    });
    expect(handoff).toEqual({ paused: true, overlay: 'story', phase: 'brief', sector: sector.id, wave: 0 });
    for (let i = 0; i < sector.brief.length; i++) {
      await checkPage(page, sector.name, sector.brief, i);
      await page.evaluate(() => window.__droidBlaster!.scene.getScene('play').continueStory());
    }
    const launch = await page.evaluate(() => {
      const scene = window.__droidBlaster!.scene.getScene('play');
      const hangar = scene.overlayKind;
      const readerVisible = scene.story.portrait.visible || scene.story.title.image.visible;
      scene.flyFromHangar();
      scene.startWave(5);
      const boss = scene.enemies.getChildren().find(e => e.active)!;
      scene.defeatEnemy(boss);
      return { hangar, readerVisible, boss: boss.kind, cubes: scene.collectedCubes };
    });
    expect(launch).toEqual({ hangar: 'shop', readerVisible: false, boss: sector.waves[5].ships[0], cubes: [] });
  }
  for (let i = 0; i < RETURN_TO_PORT.length; i++) {
    await checkPage(page, GAME_TITLE, RETURN_TO_PORT, i);
    await page.evaluate(() => window.__droidBlaster!.scene.getScene('play').continueStory());
  }
  const won = await page.evaluate(() => {
    const scene = window.__droidBlaster!.scene.getScene('play');
    return scene.overTitle.image.visible && scene.overTitle.image.texture.key.endsWith(':YOU WIN');
  });
  expect(won).toBe(true);
  expect(crashLines(errors)).toEqual([]);
});

test('a data cube drifts along the shot axis and is read in the hangar', async ({ page }) => {
  const errors = await gotoPlay(page);
  const dropped = await page.evaluate(() => {
    const scene = window.__droidBlaster!.scene.getScene('play');
    scene.startWave(1);
    const enemy = scene.enemies.getChildren().find((child) => child.active);
    if (!enemy) {
      return { ok: false, reason: 'no enemy' };
    }
    const kill = { x: enemy.x, y: enemy.y };
    scene.defeatEnemy(enemy);
    const cube = scene.cubes.getChildren().find((child) => child.active);
    return { ok: true, cube, kill, unread: scene.unreadCubes.length, facing: scene.viewFacing };
  });
  expect(dropped.ok).toBe(true);
  expect(dropped.cube).toMatchObject({ active: true, cubeId: 'keel-yard' });
  expect(dropped.unread).toBe(0);
  expect(dropped.cube?.x).toBeCloseTo(dropped.kill?.x ?? 0, 0);
  expect(dropped.cube?.y).toBeCloseTo(dropped.kill?.y ?? 0, 0);
  await page.waitForTimeout(500);
  const drifted = await page.evaluate(() => {
    const scene = window.__droidBlaster!.scene.getScene('play');
    const cube = scene.cubes.getChildren().find((child) => child.active);
    return { cube, unread: [...scene.unreadCubes] };
  });
  expect(drifted.cube).toMatchObject({ active: true, cubeId: 'keel-yard' });
  expect(drifted.unread).toEqual([]);
  if (dropped.facing === 'up') {
    expect(drifted.cube?.y ?? 0).toBeGreaterThan(dropped.kill?.y ?? 0);
    expect(drifted.cube?.x).toBeCloseTo(dropped.kill?.x ?? 0, 0);
  } else {
    expect(drifted.cube?.x ?? 0).toBeLessThan(dropped.kill?.x ?? 0);
    expect(drifted.cube?.y).toBeCloseTo(dropped.kill?.y ?? 0, 0);
  }
  const read = await page.evaluate(() => {
    const scene = window.__droidBlaster!.scene.getScene('play');
    const cube = scene.cubes.getChildren().find((child) => child.active);
    if (!cube) {
      return { ok: false };
    }
    scene.collectCube(cube);
    scene.openDataMenu();
    const list = scene.overlayKind;
    scene.readCube('keel-yard');
    return {
      ok: true,
      list,
      overlay: scene.overlayKind,
      phase: scene.storyPhase,
      unread: [...scene.unreadCubes],
      collected: [...scene.collectedCubes],
      sfx: scene.lastSfx,
    };
  });
  expect(read).toMatchObject({
    ok: true,
    list: 'data',
    overlay: 'story',
    phase: 'cube',
    unread: ['keel-yard'],
    collected: ['keel-yard'],
    sfx: 'pickup-cube',
  });
  const cubeDef = SECTORS[0].cubes[0];
  await checkPage(page, cubeDef.title, [cubeDef.entry], 0);
  const archive = await page.evaluate(() => {
    const scene = window.__droidBlaster!.scene.getScene('play');
    scene.continueStory();
    return scene.overlayKind;
  });
  expect(archive).toBe('data');
  expect(crashLines(errors)).toEqual([]);
});

test('all eight archive cards show the author and their portrait or seal', async ({ page }) => {
  await gotoHangar(page);
  const cubes = SECTORS.flatMap(s => s.cubes);
  await page.evaluate(ids => {
    const scene = window.__droidBlaster!.scene.getScene('play');
    scene.collectedCubes = ids;
    scene.unreadCubes = [...ids];
    scene.openDataMenu();
  }, cubes.map(c => c.id));
  for (const cube of cubes) {
    await page.evaluate(id => window.__droidBlaster!.scene.getScene('play').readCube(id), cube.id);
    await checkPage(page, cube.title, [cube.entry], 0);
    await page.evaluate(() => window.__droidBlaster!.scene.getScene('play').continueStory());
  }
  const left = await page.evaluate(() => window.__droidBlaster!.scene.getScene('play').unreadCubes);
  expect(left).toEqual([]);
});

test('a fitted hangar shield soaks a hit before hearts', async ({ page }) => {
  const errors = await gotoPlay(page);
  const result = await page.evaluate(() => {
    const scene = window.__droidBlaster!.scene.getScene('play');
    scene.loadout.shield = true;
    scene.shieldHp = 4;
    const hp = scene.hp;
    scene.hurtShip();
    return { hp, afterHp: scene.hp, shieldHp: scene.shieldHp };
  });
  expect(result.afterHp).toBe(result.hp);
  expect(result.shieldHp).toBe(3);
  expect(crashLines(errors)).toEqual([]);
});

test('the last rescued record can be read at port without reopening a combat hangar', async ({ page }) => {
  const errors = await gotoPlay(page);
  const result = await page.evaluate(() => {
    const scene = window.__droidBlaster!.scene.getScene('play');
    scene.sector = 4;
    scene.startWave(4);
    scene.defeatEnemy(scene.enemies.getChildren().find(e => e.active)!);
    scene.collectCube(scene.cubes.getChildren().find(c => c.active)!);
    scene.startWave(5);
    scene.defeatEnemy(scene.enemies.getChildren().find(e => e.active)!);
    return { phase: scene.storyPhase, unread: scene.unreadCubes };
  });
  expect(result).toEqual({ phase: 'win', unread: ['core-last'] });
  const ready = () => page.waitForFunction(() => {
    const scene = window.__droidBlaster!.scene.getScene('play');
    return scene.time.now >= scene.storyReadyAt;
  });
  await ready();
  for (let i = 1; i < RETURN_TO_PORT.length; i++) await page.keyboard.press('Enter');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => window.__droidBlaster!.scene.getScene('play').overlayKind === 'data');
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => window.__droidBlaster!.scene.getScene('play').storyPhase === 'cube');
  await ready();
  await page.keyboard.press('Enter');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  const returned = await page.evaluate(() => {
    const scene = window.__droidBlaster!.scene.getScene('play');
    return { overlay: scene.overlayKind, phase: scene.storyPhase, unread: scene.unreadCubes, index: scene.storyIndex };
  });
  expect(returned).toEqual({ overlay: 'story', phase: 'win', unread: [], index: RETURN_TO_PORT.length - 1 });
  expect(crashLines(errors)).toEqual([]);
});

test('clearing a wave keeps the hangar closed', async ({ page }) => {
  const errors = await gotoPlay(page);
  const first = await page.evaluate(() => {
    const scene = window.__droidBlaster!.scene.getScene('play');
    return { sector: scene.sector, wave: scene.waveIndex, live: scene.enemies.getChildren().filter((child) => child.active).length };
  });
  expect(first).toMatchObject({ sector: 1, wave: 0 });
  await page.evaluate(() => {
    const scene = window.__droidBlaster!.scene.getScene('play');
    scene.enemies.getChildren().filter((child) => child.active).forEach((enemy) => scene.defeatEnemy(enemy));
  });
  await page.waitForFunction(() => {
    const scene = window.__droidBlaster?.scene.getScene('play');
    return scene?.waveIndex === 1 && scene.overlayKind === 'none' && Boolean(scene.enemies.getChildren().some((enemy) => enemy.active));
  });
  const second = await page.evaluate(() => {
    const scene = window.__droidBlaster!.scene.getScene('play');
    return { overlay: scene.overlayKind, wave: scene.waveIndex, live: scene.enemies.getChildren().some((enemy) => enemy.active) };
  });
  expect(second).toEqual({ overlay: 'none', wave: 1, live: true });
  expect(crashLines(errors)).toEqual([]);
});

test('the last wave of a sector is a boss', async ({ page }) => {
  const errors = await gotoPlay(page);
  const regular = await page.evaluate(() => {
    const scene = window.__droidBlaster!.scene.getScene('play');
    scene.startWave(0);
    return scene.banner.image.visible;
  });
  expect(regular).toBe(false);
  await page.evaluate(() => window.__droidBlaster!.scene.getScene('play').startWave(5));
  const boss = await page.evaluate(() => {
    const scene = window.__droidBlaster!.scene.getScene('play');
    const enemy = scene.enemies.getChildren().find((child) => child.active);
    return { kind: enemy?.kind, hp: enemy?.maxHp, wave: scene.waveIndex, banner: scene.banner.image.visible };
  });
  expect(boss).toMatchObject({ kind: 'warden', wave: 5, banner: true });
  expect(boss.hp).toBeGreaterThan(10);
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

test('late tanks soak a hit on a glass shield', async ({ page }) => {
  const errors = await gotoPlay(page);
  const result = await page.evaluate(() => {
    const scene = window.__droidBlaster!.scene.getScene('play');
    const enemy = scene.enemies.getChildren().find((child) => child.active);
    if (!enemy) {
      return { ok: false, reason: 'no enemy' };
    }
    enemy.arm('tank', 4, enemy.x, enemy.y, enemy.homeX, enemy.homeY, scene.time.now);
    const before = { hp: enemy.hp, shield: enemy.shieldHp };
    const died = enemy.takeHit();
    return {
      ok: true,
      died,
      before,
      hp: enemy.hp,
      shieldHp: enemy.shieldHp,
      shieldMax: enemy.shieldMax,
      shotGrade: enemy.shotGrade,
      laserKey: enemy.laserKey,
      shotPower: enemy.shotPower,
      hullBar: enemy.healthBar?.visible ?? false,
    };
  });
  expect(result).toMatchObject({
    ok: true,
    died: false,
    shotGrade: 2,
    laserKey: 'turretLaserIon',
    shotPower: 2,
    hullBar: false,
  });
  expect(result.shieldMax).toBeGreaterThan(0);
  expect(result.before?.shield).toBeGreaterThan(0);
  expect(result.hp).toBe(result.before?.hp);
  expect(result.shieldHp).toBe((result.before?.shield ?? 0) - 1);
  expect(crashLines(errors)).toEqual([]);
});

test('early gunners keep gold shots and later ones go hull', async ({ page }) => {
  const errors = await gotoPlay(page);
  const result = await page.evaluate(() => {
    const scene = window.__droidBlaster!.scene.getScene('play');
    const enemy = scene.enemies.getChildren().find((child) => child.active);
    if (!enemy) {
      return { ok: false, reason: 'no enemy' };
    }
    enemy.arm('gunner', 2, enemy.x, enemy.y, enemy.homeX, enemy.homeY, scene.time.now);
    const early = { grade: enemy.shotGrade, key: enemy.laserKey, power: enemy.shotPower, shield: enemy.shieldHp };
    enemy.arm('gunner', 4, enemy.x, enemy.y, enemy.homeX, enemy.homeY, scene.time.now);
    const hot = { grade: enemy.shotGrade, key: enemy.laserKey, power: enemy.shotPower };
    return { ok: true, early, hot };
  });
  expect(result).toMatchObject({
    ok: true,
    early: { grade: 0, key: 'turretLaser', power: 1, shield: 0 },
    hot: { grade: 1, key: 'turretLaserHot', power: 1 },
  });
  expect(crashLines(errors)).toEqual([]);
});

test('a gunner sidesteps an incoming shot on the firing line', async ({ page }) => {
  const errors = await gotoPlay(page);
  const result = await page.evaluate(() => {
    const scene = window.__droidBlaster!.scene.getScene('play');
    const enemy = scene.enemies.getChildren().find((child) => child.active);
    if (!enemy) {
      return { ok: false, reason: 'no enemy' };
    }
    enemy.arm('gunner', 4, 780, 300, 780, 300, scene.time.now);
    enemy.entering = false;
    enemy.steer(
      180,
      300,
      scene.time.now,
      16,
      {
        heading: 'right',
        width: 1200,
        height: 600,
        minDepth: 0.48,
        maxDepth: 0.96,
        diveDepth: 0.14,
        minAcross: 0.1,
        maxAcross: 0.9,
      },
      [{ x: 420, y: 300, vx: 640, vy: 0 }],
    );
    return {
      ok: true,
      vx: enemy.body?.velocity.x ?? 0,
      vy: enemy.body?.velocity.y ?? 0,
    };
  });
  expect(result.ok).toBe(true);
  expect(Math.abs(result.vy ?? 0)).toBeGreaterThan(20);
  expect(crashLines(errors)).toEqual([]);
});

test('the wallpaper follows the sector', async ({ page }) => {
  const errors = await gotoPlay(page);
  const keel = await page.evaluate(() => window.__droidBlaster!.scene.getScene('play').dust.theme);
  expect(keel).toBe('keel');
  await page.locator('#game canvas').screenshot({ path: '/tmp/terrain-keel.png' });
  const foundry = await page.evaluate(() => {
    const scene = window.__droidBlaster!.scene.getScene('play');
    scene.sector = 2;
    scene.startWave(0);
    return scene.dust.theme;
  });
  expect(foundry).toBe('foundry');
  await page.locator('#game canvas').screenshot({ path: '/tmp/terrain-foundry.png' });
  const glass = await page.evaluate(() => {
    const scene = window.__droidBlaster!.scene.getScene('play');
    scene.sector = 3;
    scene.startWave(0);
    return scene.dust.theme;
  });
  expect(glass).toBe('glass');
  await page.locator('#game canvas').screenshot({ path: '/tmp/terrain-glass.png' });
  const core = await page.evaluate(() => {
    const scene = window.__droidBlaster!.scene.getScene('play');
    scene.sector = 4;
    scene.startWave(0);
    return scene.dust.theme;
  });
  expect(core).toBe('core');
  await page.locator('#game canvas').screenshot({ path: '/tmp/terrain-core.png' });
  expect(crashLines(errors)).toEqual([]);
});

test('space dust sits between the wallpaper and the ship', async ({ page }) => {
  const errors = await gotoPlay(page);
  const keel = await page.evaluate(() => {
    const scene = window.__droidBlaster!.scene.getScene('play');
    return {
      theme: scene.dust.theme,
      motes: scene.dust.moteCount,
      far: scene.dust.far.depth,
      near: scene.dust.near.depth,
      ship: scene.ship.depth,
    };
  });
  expect(keel.theme).toBe('keel');
  expect(keel.motes).toBeGreaterThan(80);
  expect(keel.far).toBeGreaterThan(0);
  expect(keel.far).toBeLessThan(keel.near);
  expect(keel.near).toBeLessThan(keel.ship);
  await page.locator('#game canvas').screenshot({ path: '/tmp/dust-keel.png' });
  const foundry = await page.evaluate(() => {
    const scene = window.__droidBlaster!.scene.getScene('play');
    scene.sector = 2;
    scene.startWave(0);
    return scene.dust.theme;
  });
  expect(foundry).toBe('foundry');
  await page.locator('#game canvas').screenshot({ path: '/tmp/dust-foundry.png' });
  expect(crashLines(errors)).toEqual([]);
});
