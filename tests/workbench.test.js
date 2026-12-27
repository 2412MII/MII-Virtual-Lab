import { describe, it, expect } from 'vitest';
import {
  CARD_W, CARD_H, CARD_PAD, EXP_W, EXP_H, clampCardPosition, findFreeSpot, nextFreeSpot, matchesEquipmentQuery,
} from '../src/utils/workbench.js';
import { EQUIPMENT } from '../src/data/equipment.js';

describe('工作区画布放置逻辑', () => {
  it('clampCardPosition 把器材夹在画布内', () => {
    expect(clampCardPosition(-50, -80, 800, 600)).toEqual({ x: CARD_PAD, y: CARD_PAD });
    const far = clampCardPosition(9999, 9999, 800, 600);
    expect(far.x).toBe(800 - CARD_W - CARD_PAD);
    expect(far.y).toBe(600 - CARD_H - CARD_PAD);
  });

  it('clampCardPosition 对异常尺寸提供安全回退', () => {
    expect(() => clampCardPosition(NaN, Infinity, 0, 0)).not.toThrow();
    const p = clampCardPosition(NaN, Infinity, 0, 0);
    expect(Number.isFinite(p.x) && Number.isFinite(p.y)).toBe(true);
  });

  it('nextFreeSpot 在空画布从左上角起放', () => {
    expect(nextFreeSpot([], 900, 620)).toEqual({ x: CARD_PAD, y: CARD_PAD });
  });

  it('nextFreeSpot 不与已有器材重叠且落在画布内', () => {
    let items = [];
    for (let i = 0; i < 10; i += 1) {
      const p = nextFreeSpot(items, 900, 620);
      expect(p.x).toBeGreaterThanOrEqual(CARD_PAD);
      expect(p.y).toBeGreaterThanOrEqual(CARD_PAD);
      expect(p.x + CARD_W).toBeLessThanOrEqual(900 - CARD_PAD + 1);
      expect(p.y + CARD_H).toBeLessThanOrEqual(620 - CARD_PAD + 1);
      const overlap = items.some((it) => Math.abs(it.x - p.x) < CARD_W * 0.7 && Math.abs(it.y - p.y) < CARD_H * 0.7);
      expect(overlap).toBe(false);
      items = [...items, p];
    }
  });

  it('nextFreeSpot 在极小画布也能返回合法坐标', () => {
    const p = nextFreeSpot([], 80, 80);
    expect(p).toEqual({ x: CARD_PAD, y: CARD_PAD });
  });

  it('clampCardPosition 支持展开卡片尺寸', () => {
    const p = clampCardPosition(9999, 9999, 832, 727, EXP_W, EXP_H);
    expect(p.x).toBe(832 - EXP_W - CARD_PAD);
    expect(p.y).toBe(727 - EXP_H - CARD_PAD);
    const tiny = clampCardPosition(100, 100, 200, 150, EXP_W, EXP_H);
    expect(tiny).toEqual({ x: CARD_PAD, y: CARD_PAD });
  });

  it('findFreeSpot 自动放置的展开卡片尽量不遮挡已有紧凑器材', () => {
    let items = [];
    for (let i = 0; i < 4; i += 1) {
      const p = findFreeSpot(items, 900, 700, EXP_W, EXP_H);
      expect(p.x).toBeGreaterThanOrEqual(CARD_PAD);
      expect(p.y).toBeGreaterThanOrEqual(CARD_PAD);
      expect(p.x + EXP_W).toBeLessThanOrEqual(900 - CARD_PAD);
      expect(p.y + EXP_H).toBeLessThanOrEqual(700 - CARD_PAD);
      const coversAny = items.some((it) => p.x < it.x + CARD_W && p.x + EXP_W > it.x && p.y < it.y + CARD_H && p.y + EXP_H > it.y);
      expect(coversAny).toBe(false);
      items = [...items, p];
    }
  });

  it('matchesEquipmentQuery 支持名称、类别、效果与多关键词', () => {
    const item = EQUIPMENT[0];
    expect(matchesEquipmentQuery(item, '')).toBe(true);
    expect(matchesEquipmentQuery(item, item.name)).toBe(true);
    expect(matchesEquipmentQuery(item, '不存在的关键词xyz')).toBe(false);
    const lens = EQUIPMENT.find((e) => e.name.includes('凸透镜')) || item;
    expect(matchesEquipmentQuery(lens, lens.category)).toBe(true);
  });

  it('每件器材都有专属实验室，可按实验室筛选出器材栏清单', () => {
    const labs = new Set(EQUIPMENT.map((e) => e.lab));
    expect(labs.size).toBe(7);
    for (const lab of labs) {
      const list = EQUIPMENT.filter((e) => e.lab === lab);
      expect(list.length).toBeGreaterThan(0);
      expect(list.every((e) => Boolean(e.icon))).toBe(true);
    }
  });
});
