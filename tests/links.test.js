import { describe, it, expect } from 'vitest';
import { EQUIPMENT } from '../src/data/equipment.js';
import { resolveSim, reagentLook } from '../src/engine/simRegistry.js';
import {
  DROPPER_CAPACITY, DROPPER_DOSE, dockBeside, isCartEquipment, isRampEquipment, isLampEquipment, isDropperEquipment,
  isReagentBottleEquipment, isHeatableContainer, rampRide, rectsOverlap, resolveDropInteractions,
} from '../src/engine/workspaceLinks.js';
import { footprintOf, EXP_W, EXP_H, CARD_W, CARD_H } from '../src/utils/workbench.js';

const pick = (name, lab = 'chem-basic') => {
  const eq = EQUIPMENT.find((e) => e.name === name && e.lab === lab);
  if (!eq) throw new Error(`missing equipment ${name}`);
  return { eq, sim: resolveSim(eq) };
};
const mkItem = (t, uid, x, y, extra = {}) => ({ uid, equipId: t.eq.id, x, y, p: {}, ...extra });
const mkTarget = (t, uid, x, y, expanded = false) => ({ item: mkItem(t, uid, x, y), equip: t.eq, sim: t.sim, rect: footprintOf({ x, y }, expanded) });

describe('设备识别（工作区联动）', () => {
  it('小车 / 斜面 / 酒精灯 / 滴管 / 试剂瓶 / 可加热容器识别正确', () => {
    const cart = pick('小车', 'phys-wave');
    const ramp = pick('斜面', 'phys-wave');
    const track = pick('气垫导轨', 'phys-wave');
    expect(isCartEquipment(cart.eq)).toBe(true);
    expect(isRampEquipment(cart.eq)).toBe(false);
    expect(isRampEquipment(ramp.eq)).toBe(true);
    expect(isRampEquipment(track.eq)).toBe(true);

    const lamp = pick('酒精灯', 'chem-basic');
    const lampBio = pick('酒精灯', 'bio-micro');
    const burner = pick('本生灯', 'chem-basic');
    expect(isLampEquipment(lamp.eq)).toBe(true);
    expect(isLampEquipment(lampBio.eq)).toBe(true);
    expect(isLampEquipment(burner.eq)).toBe(true);
    expect(isLampEquipment(ramp.eq)).toBe(false);

    expect(isDropperEquipment(pick('胶头滴管').eq)).toBe(true);
    expect(isDropperEquipment(pick('移液管').eq)).toBe(false);

    const cuso4 = pick('硫酸铜溶液');
    expect(isReagentBottleEquipment(cuso4.eq, cuso4.sim)).toBe(true);
    const zinc = pick('锌粒');
    expect(isReagentBottleEquipment(zinc.eq, zinc.sim)).toBe(false); // 固体不能吸取
    const phenolphthalein = pick('酚酞指示剂');
    expect(isReagentBottleEquipment(phenolphthalein.eq, phenolphthalein.sim)).toBe(false);

    for (const name of ['烧杯', '试管', '圆底烧瓶', '锥形瓶', '蒸馏烧瓶']) {
      const c = pick(name);
      expect(isHeatableContainer(c.eq, c.sim), name).toBe(true);
    }
    for (const name of ['量筒', '容量瓶', '试管架', '集气瓶', '普通漏斗', '冷凝管']) {
      const c = pick(name);
      expect(isHeatableContainer(c.eq, c.sim), name).toBe(false);
    }
    expect(reagentLook('硫酸铜溶液').color).toBe('#3D8FE0');
  });
});

describe('斜面下滑运动学 rampRide', () => {
  it('θ=25°、μ=0.15 时 a≈2.81 m/s²，T≈0.92 s', () => {
    const r = rampRide({ a: 25, b: 0.15 });
    expect(r.moving).toBe(true);
    expect(r.a).toBeCloseTo(9.8 * (Math.sin(25 * Math.PI / 180) - 0.15 * Math.cos(25 * Math.PI / 180)), 5);
    expect(r.a).toBeCloseTo(2.8094, 3);
    expect(r.T).toBeCloseTo(Math.sqrt(2 * 1.2 / r.a), 5);
    expect(r.T).toBeCloseTo(0.9243, 3);
    expect(r.vEnd).toBeCloseTo(r.a * r.T, 5);
  });

  it('摩擦足够大时小车保持静止', () => {
    expect(rampRide({ a: 5, b: 0.6 })).toMatchObject({ a: 0, T: 0, vEnd: 0, moving: false });
    expect(rampRide({ a: 1, b: 0.017 }).moving).toBe(false);
  });

  it('倾角越大下滑越快', () => {
    const slow = rampRide({ a: 15, b: 0.1 });
    const fast = rampRide({ a: 45, b: 0.1 });
    expect(fast.a).toBeGreaterThan(slow.a);
    expect(fast.T).toBeLessThan(slow.T);
  });
});

describe('放下联动结算 resolveDropInteractions', () => {
  const dropper = pick('胶头滴管');
  const bottle = pick('硫酸铜溶液');
  const beaker = pick('烧杯');
  const cart = pick('小车', 'phys-wave');
  const ramp = pick('斜面', 'phys-wave');
  const lamp = pick('酒精灯', 'chem-basic');
  const cylinder = pick('量筒');

  it('空滴管拖到试剂瓶上 → 吸取该试剂（容量 6 mL，颜色与试剂一致）', () => {
    const d = mkItem(dropper, 'd1', 100, 100);
    const plan = resolveDropInteractions({
      dragged: d, draggedEquip: dropper.eq, draggedSim: dropper.sim, draggedRect: footprintOf(d, true),
      targets: [mkTarget(bottle, 'b1', 140, 150)],
    });
    expect(plan.absorb).toBeTruthy();
    expect(plan.absorb.bottleName).toBe('硫酸铜溶液');
    expect(plan.absorb.carry).toMatchObject({ name: '硫酸铜溶液', color: '#3D8FE0', volume: DROPPER_CAPACITY });
    expect(plan.drip).toBeNull();
    expect(plan.addLinks).toHaveLength(0);
  });

  it('携带硫酸铜的滴管拖到烧杯上 → 滴加 2 mL，滴管剩 4 mL', () => {
    const carry = { name: '硫酸铜溶液', fullName: '硫酸铜溶液', color: '#3D8FE0', look: '蓝色溶液', volume: DROPPER_CAPACITY };
    const d = mkItem(dropper, 'd1', 100, 100, { carry });
    const plan = resolveDropInteractions({
      dragged: d, draggedEquip: dropper.eq, draggedSim: dropper.sim, draggedRect: footprintOf(d, true),
      targets: [mkTarget(beaker, 'c1', 130, 150)],
    });
    expect(plan.absorb).toBeNull();
    expect(plan.drip).toMatchObject({ targetUid: 'c1', dose: DROPPER_DOSE, remain: DROPPER_CAPACITY - DROPPER_DOSE });
    expect(plan.drip.additive).toMatchObject({ name: '硫酸铜溶液', color: '#3D8FE0' });
    expect(plan.drip.nextCarry.volume).toBe(4);
  });

  it('滴管只剩 1 mL 时全部滴完（滴管清空）', () => {
    const carry = { name: '氯化铁溶液', color: '#D29B3C', look: '棕黄色溶液', volume: 1 };
    const d = mkItem(dropper, 'd1', 100, 100, { carry });
    const plan = resolveDropInteractions({
      dragged: d, draggedEquip: dropper.eq, draggedSim: dropper.sim, draggedRect: footprintOf(d, true),
      targets: [mkTarget(beaker, 'c1', 130, 150)],
    });
    expect(plan.drip).toMatchObject({ dose: 1, remain: 0, nextCarry: null });
  });

  it('空滴管拖到烧杯上 / 距离太远 / 放到固体试剂上都不产生动作', () => {
    const empty = mkItem(dropper, 'd1', 100, 100);
    const onBeaker = resolveDropInteractions({
      dragged: empty, draggedEquip: dropper.eq, draggedSim: dropper.sim, draggedRect: footprintOf(empty, true),
      targets: [mkTarget(beaker, 'c1', 130, 150)],
    });
    expect(onBeaker).toMatchObject({ absorb: null, drip: null });
    expect(onBeaker.addLinks).toHaveLength(0);

    const far = resolveDropInteractions({
      dragged: empty, draggedEquip: dropper.eq, draggedSim: dropper.sim, draggedRect: footprintOf(empty, true),
      targets: [mkTarget(bottle, 'b1', 800, 600)],
    });
    expect(far).toMatchObject({ absorb: null, drip: null });

    const solids = pick('锌粒');
    const onSolid = resolveDropInteractions({
      dragged: empty, draggedEquip: dropper.eq, draggedSim: dropper.sim, draggedRect: footprintOf(empty, true),
      targets: [mkTarget(solids, 's1', 130, 150)],
    });
    expect(onSolid.absorb).toBeNull();
  });

  it('小车拖到斜面上 → 建立下滑联动；小车拖到烧杯上不联动', () => {
    const c = mkItem(cart, 'cart1', 360, 100);
    const plan = resolveDropInteractions({
      dragged: c, draggedEquip: cart.eq, draggedSim: cart.sim, draggedRect: footprintOf(c, true),
      targets: [mkTarget(ramp, 'ramp1', 380, 140)],
    });
    expect(plan.addLinks).toEqual([{ type: 'ride', cartUid: 'cart1', rampUid: 'ramp1' }]);

    const wrong = resolveDropInteractions({
      dragged: c, draggedEquip: cart.eq, draggedSim: cart.sim, draggedRect: footprintOf(c, true),
      targets: [mkTarget(beaker, 'c1', 400, 150)],
    });
    expect(wrong.addLinks).toHaveLength(0);
  });

  it('斜面拖到小车上也建立联动；酒精灯拖到烧杯上建立加热联动，拖到量筒上无效', () => {
    const r = mkItem(ramp, 'ramp1', 300, 100);
    const planRamp = resolveDropInteractions({
      dragged: r, draggedEquip: ramp.eq, draggedSim: ramp.sim, draggedRect: footprintOf(r, true),
      targets: [mkTarget(cart, 'cart1', 330, 150)],
    });
    expect(planRamp.addLinks).toEqual([{ type: 'ride', cartUid: 'cart1', rampUid: 'ramp1' }]);

    const l = mkItem(lamp, 'lamp1', 80, 100);
    const heat = resolveDropInteractions({
      dragged: l, draggedEquip: lamp.eq, draggedSim: lamp.sim, draggedRect: footprintOf(l, true),
      targets: [mkTarget(beaker, 'c1', 120, 140), mkTarget(bottle, 'b1', 122, 144)],
    });
    expect(heat.addLinks).toEqual([{ type: 'heat', lampUid: 'lamp1', containerUid: 'c1' }]);

    const noHeat = resolveDropInteractions({
      dragged: l, draggedEquip: lamp.eq, draggedSim: lamp.sim, draggedRect: footprintOf(l, true),
      targets: [mkTarget(cylinder, 'cyl1', 120, 140)],
    });
    expect(noHeat.addLinks).toHaveLength(0);
  });

  it('滴管同时压到试剂瓶与烧杯时，按松手指针更靠近谁判定吸液 / 滴加', () => {
    const carry = { name: '硫酸铜溶液', color: '#3D8FE0', look: '蓝色溶液', volume: DROPPER_CAPACITY };
    const d = mkItem(dropper, 'd1', 100, 100, { carry });
    const draggedRect = footprintOf(d, true);
    const targets = [mkTarget(bottle, 'b1', 60, 120), mkTarget(beaker, 'c1', 300, 120)];
    const nearBeaker = resolveDropInteractions({ dragged: d, draggedEquip: dropper.eq, draggedSim: dropper.sim, draggedRect, targets, point: { x: 320, y: 130 } });
    expect(nearBeaker.drip).toBeTruthy();
    expect(nearBeaker.absorb).toBeNull();
    const nearBottle = resolveDropInteractions({ dragged: d, draggedEquip: dropper.eq, draggedSim: dropper.sim, draggedRect, targets, point: { x: 70, y: 130 } });
    expect(nearBottle.absorb).toBeTruthy();
    expect(nearBottle.drip).toBeNull();
    // 空滴管同时压到两者：靠近烧杯也不会滴加，只能吸液（或无事）
    const empty = mkItem(dropper, 'd2', 100, 100);
    const emptyNearBeaker = resolveDropInteractions({ dragged: empty, draggedEquip: dropper.eq, draggedSim: dropper.sim, draggedRect: footprintOf(empty, true), targets, point: { x: 320, y: 130 } });
    expect(emptyNearBeaker.drip).toBeNull();
    expect(emptyNearBeaker.absorb).toBeTruthy();
  });

  it('烧杯拖到酒精灯上同样建立加热联动', () => {
    const b = mkItem(beaker, 'c1', 200, 100);
    const plan = resolveDropInteractions({
      dragged: b, draggedEquip: beaker.eq, draggedSim: beaker.sim, draggedRect: footprintOf(b, true),
      targets: [mkTarget(lamp, 'lamp1', 210, 140)],
    });
    expect(plan.addLinks).toEqual([{ type: 'heat', lampUid: 'lamp1', containerUid: 'c1' }]);
  });
});

describe('占位矩形与重叠判定', () => {
  it('footprintOf 区分紧凑与展开尺寸', () => {
    expect(footprintOf({ x: 10, y: 20 })).toEqual({ x: 10, y: 20, w: CARD_W, h: CARD_H });
    expect(footprintOf({ x: 10, y: 20 }, true)).toEqual({ x: 10, y: 20, w: EXP_W, h: EXP_H });
  });

  it('rectsOverlap 过滤擦边与过小重叠', () => {
    const a = { x: 0, y: 0, w: 100, h: 100 };
    expect(rectsOverlap(a, { x: 100, y: 0, w: 100, h: 100 })).toBe(false); // 仅边接触
    expect(rectsOverlap(a, { x: 95, y: 10, w: 100, h: 100 })).toBe(false); // 重叠仅 5px
    expect(rectsOverlap(a, { x: 70, y: 70, w: 100, h: 100 })).toBe(true);
    expect(rectsOverlap(a, { x: 80, y: 0, w: 10, h: 100 }, 5, 5)).toBe(true);
  });
});

describe('联动后停靠避让 dockBeside', () => {
  const items = [
    { uid: 'target', x: 300, y: 200 },
    { uid: 'moving', x: 310, y: 210 },
    { uid: 'other', x: 438, y: 200 }, // 右侧被占用
  ];

  it('优先停在目标右侧；右侧被占则改停左侧，且不与任何卡片重叠', () => {
    const p = dockBeside(items, 'target', 'moving', 900, 700);
    expect(p).toEqual({ x: 300 - CARD_W - 14, y: 200 });
    const seats = items.filter((it) => it.uid !== 'moving');
    expect(seats.some((it) => p.x < it.x + CARD_W && p.x + CARD_W > it.x && p.y < it.y + CARD_H && p.y + CARD_H > it.y)).toBe(false);
  });

  it('四周都被占用时仍返回画布内合法坐标；目标不存在时返回 null', () => {
    const full = [{ uid: 'target', x: 300, y: 200 }, { uid: 'moving', x: 0, y: 0 },
      { uid: 'r', x: 438, y: 200 }, { uid: 'l', x: 162, y: 200 }, { uid: 'b', x: 300, y: 326 }, { uid: 't', x: 300, y: 74 }];
    const p = dockBeside(full, 'target', 'moving', 900, 700);
    expect(p.x).toBeGreaterThanOrEqual(14);
    expect(p.y).toBeGreaterThanOrEqual(14);
    expect(p.x + CARD_W).toBeLessThanOrEqual(900 - 14);
    expect(p.y + CARD_H).toBeLessThanOrEqual(700 - 14);
    expect(dockBeside(full, 'missing', 'moving', 900, 700)).toBeNull();
  });

  it('目标贴近画布右下角时，停靠位置被夹回画布内', () => {
    const edge = [{ uid: 'target', x: 760, y: 575 }, { uid: 'moving', x: 10, y: 10 }];
    const p = dockBeside(edge, 'target', 'moving', 900, 700);
    expect(p.x).toBeGreaterThanOrEqual(14);
    expect(p.y).toBeGreaterThanOrEqual(14);
    expect(p.x + CARD_W).toBeLessThanOrEqual(900 - 14);
    expect(p.y + CARD_H).toBeLessThanOrEqual(700 - 14);
  });
});
