import { describe, it, expect } from 'vitest';
import { EQUIPMENT } from '../src/data/equipment.js';
import { resolveSim, defaultParams, getControls, simulate } from '../src/engine/simRegistry.js';
import { collidersFor, tableGeometry, rampGeometry, T } from '../src/engine/colliders.js';
import { createBodies, stepPhysics, bodyBounds, PHYSICS_GROUND_GAP } from '../src/engine/physics2d.js';

const equipMap = new Map(EQUIPMENT.map((e) => [e.id, e]));
const simMap = new Map(EQUIPMENT.map((e) => [e.id, resolveSim(e)]));
const eqOf = (name) => {
  const eq = EQUIPMENT.find((e) => e.name === name && e.lab === 'phys-wave');
  if (!eq) throw new Error(`missing ${name}`);
  return eq;
};
const mkItem = (uid, name, x, y, p = {}) => {
  const eq = eqOf(name);
  const sim = simMap.get(eq.id);
  return { uid, equipId: eq.id, x, y, p: { ...defaultParams(sim.kind, sim.variant), ...p } };
};
const run = (bodies, seconds, opts) => {
  const steps = Math.round(seconds * 60);
  let active = true;
  for (let i = 0; i < steps; i += 1) active = stepPhysics(bodies, 1 / 60, opts);
  return active;
};

describe('力学碰撞箱与实验桌', () => {
  it('声光热力实验室新增「桌子」，器材总数 178；所有物理器材都有合法碰撞箱', () => {
    expect(EQUIPMENT.length).toBe(178);
    const phys = EQUIPMENT.filter((e) => e.lab === 'phys-wave');
    expect(phys.length).toBe(38);
    const table = eqOf('桌子');
    expect(simMap.get(table.id).kind).toBe('table');
    for (const eq of phys) {
      const sim = simMap.get(eq.id);
      const cols = collidersFor(eq, sim, defaultParams(sim.kind, sim.variant));
      expect(cols.length, eq.name).toBeGreaterThanOrEqual(1);
      for (const c of cols) {
        if (c.type === 'circle') {
          expect(Number.isFinite(c.x) && Number.isFinite(c.y) && c.r > 0, eq.name).toBe(true);
          expect(c.x + c.r).toBeLessThanOrEqual(224);
          expect(c.y + c.r).toBeLessThanOrEqual(106);
        } else {
          expect(c.pts.length, eq.name).toBeGreaterThanOrEqual(3);
          for (const p of c.pts) {
            expect(Number.isFinite(p.x) && Number.isFinite(p.y), eq.name).toBe(true);
            expect(p.x).toBeGreaterThanOrEqual(0);
            expect(p.y).toBeGreaterThanOrEqual(0);
            expect(p.x).toBeLessThanOrEqual(224);
            expect(p.y).toBeLessThanOrEqual(106);
          }
        }
      }
    }
  });

  it('桌子碰撞箱 = 桌面 + 两条桌腿；桌面长度随参数变化，摩擦系数取自滑杆', () => {
    const table = eqOf('桌子');
    const sim = simMap.get(table.id);
    const c60 = collidersFor(table, sim, { a: 60, b: 0.4 });
    const c160 = collidersFor(table, sim, { a: 160, b: 0.7 });
    expect(c60).toHaveLength(3);
    const width = (cols) => Math.max(...cols[0].pts.map((p) => p.x)) - Math.min(...cols[0].pts.map((p) => p.x));
    expect(width(c160)).toBeGreaterThan(width(c60) + 40);
    expect(tableGeometry({ a: 120 })).toMatchObject({ topW: 193.2, legBottom: 140 });
    expect(tableGeometry({ a: 999 }).len).toBe(160);
    // 滑杆读数与提示
    const controls = getControls(sim);
    expect(controls.map((c) => c.key)).toEqual(['a', 'b']);
    expect(simulate(sim, { a: 60, b: 0.4 }).readouts[0].value).toBe('60');
    expect(simulate(sim, { a: 160, b: 0.4 }).readouts[0].value).toBe('160');
  });

  it('不同器材碰撞箱形状不同：斜面为三角形、偏振片为两个圆、单摆为支架 + 摆球、桌子为三个箱', () => {
    const ramp = collidersFor(eqOf('斜面'), simMap.get(eqOf('斜面').id), { a: 25 });
    expect(ramp[0].type).toBe('poly');
    expect(ramp[0].pts).toHaveLength(3);
    expect(rampGeometry({ a: 45 }).rise).toBeGreaterThan(rampGeometry({ a: 15 }).rise);
    const polar = collidersFor(eqOf('偏振片'), simMap.get(eqOf('偏振片').id), {});
    expect(polar.filter((c) => c.type === 'circle')).toHaveLength(2);
    const pend = collidersFor(eqOf('单摆'), simMap.get(eqOf('单摆').id), { a: 1 });
    expect(pend.some((c) => c.type === 'circle')).toBe(true);
    const table = collidersFor(eqOf('桌子'), simMap.get(eqOf('桌子').id), {});
    expect(table).toHaveLength(3);
    // 斜面尺寸与渲染器一致（x 24→298, 底边 y 132）
    expect(ramp[0].pts[0].x).toBeCloseTo(24 * T.SX, 5);
    expect(ramp[0].pts[0].y).toBeCloseTo(132 * T.SY, 5);
  });
});

describe('2D 刚体物理引擎', () => {
  it('自由落体并在重力作用下落回地面静止（速度归零并进入休眠）', () => {
    const groundY = 520;
    const bodies = createBodies([mkItem('w1', '砝码', 200, 40)], equipMap, simMap);
    expect(bodies).toHaveLength(1);
    const b = bodies[0];
    run(bodies, 0.25, { width: 960, groundY, heldUid: null });
    expect(b.vy).toBeGreaterThan(200); // 正在加速下落
    const stillActive = run(bodies, 3, { width: 960, groundY, heldUid: null });
    const bb = bodyBounds(b);
    expect(bb.maxY).toBeCloseTo(groundY, 0);
    expect(Math.abs(b.vx)).toBeLessThan(1);
    expect(Math.abs(b.vy)).toBeLessThan(1);
    expect(b.sleeping).toBe(true);
    expect(stillActive).toBe(false);
  });

  it('元件落到桌面上停在桌面处（桌腿不挡成地面），不穿透也不落到地面', () => {
    const groundY = 620;
    const opts = { width: 960, groundY, heldUid: null };
    const tableItem = mkItem('table', '桌子', 300, 200, { a: 120, b: 0.4 });
    const tableBodies = createBodies([tableItem], equipMap, simMap);
    run(tableBodies, 2.5, opts);
    const tb = tableBodies[0];
    expect(tb.sleeping).toBe(true);
    const tableTopY = tb.y + tableGeometry({ a: 120 }).topY * T.SY;
    // 砝码放在桌面正上方
    const weightCollider = collidersFor(eqOf('砝码'), simMap.get(eqOf('砝码').id), {})[0];
    const wLocalCenterX = (weightCollider.pts[0].x + weightCollider.pts[2].x) / 2;
    const tableCenterX = tb.x + 160 * T.SX;
    const weightItem = mkItem('w1', '砝码', tableCenterX - wLocalCenterX, 80);
    const all = [...tableBodies, ...createBodies([weightItem], equipMap, simMap)];
    // 只推进新加入的砝码（桌面已静止，砝码在桌面上方下落）
    const wb = all[1];
    for (let i = 0; i < 180; i += 1) stepPhysics(all, 1 / 60, opts);
    const wbb = bodyBounds(wb);
    expect(wbb.maxY).toBeCloseTo(tableTopY, 0); // 停在桌面顶面
    expect(wbb.maxY).toBeLessThan(groundY - 40); // 没有落到地面
    expect(wb.sleeping).toBe(true);
    expect(Math.hypot(wb.vx, wb.vy)).toBeLessThan(1);
  });

  it('斜面碰撞箱与物块碰撞：物块落到斜面上会沿斜面下滑', () => {
    const groundY = 560;
    const opts = { width: 960, groundY, heldUid: null };
    const rampItem = mkItem('r1', '斜面', 260, 200, { a: 30, b: 0.15 });
    const rb = createBodies([rampItem], equipMap, simMap);
    run(rb, 2.2, opts);
    expect(rb[0].sleeping).toBe(true);
    const rampTopY = rb[0].y + 56 * T.SY; // 大致斜面上方
    // 把砝码放在斜面中段上方（避免挂在斜面顶端拐角上）
    const weight = mkItem('w1', '砝码', rb[0].x + 16, rampTopY - 100);
    const wb = createBodies([weight], equipMap, simMap)[0];
    const all = [...rb, wb];
    const x0 = wb.x;
    for (let i = 0; i < 120; i += 1) stepPhysics(all, 1 / 60, opts);
    // 受斜面法向与重力作用向斜面低端（左侧）滑下
    expect(wb.x).toBeLessThan(x0 - 8);
  });

  it('两个物体碰撞会传递动量；被撞的休眠物体被唤醒', () => {
    const groundY = 480;
    const opts = { width: 960, groundY, heldUid: null };
    const items = [mkItem('a', '砝码', 160, 300), mkItem('b', '砝码', 360, 300)];
    const bodies = createBodies(items, equipMap, simMap);
    run(bodies, 2.5, opts);
    expect(bodies.every((b) => b.sleeping)).toBe(true);
    const [a, b] = bodies;
    const bx0 = b.x;
    a.sleeping = false;
    a.vx = 700;
    for (let i = 0; i < 60; i += 1) stepPhysics(bodies, 1 / 60, opts);
    expect(b.x).toBeGreaterThan(bx0 + 4);
    expect(Math.abs(a.vx)).toBeLessThan(700);
  });

  it('被拖动（运动学刚体）的元件能推动其他元件；画布边界可防止元件飞出画布', () => {
    const opts = { width: 900, groundY: 600, heldUid: 'h' };
    const items = [mkItem('h', '桌子', 100, 500, { a: 100, b: 0.4 }), mkItem('c', '砝码', 380, 480)];
    const bodies = createBodies(items, equipMap, simMap);
    const hb = bodies.find((b) => b.uid === 'h');
    const cb = bodies.find((b) => b.uid === 'c');
    // 先让砝码落到地面并休眠
    stepPhysics(bodies, 1 / 60, { ...opts, heldUid: null });
    run(bodies, 2, { width: 900, groundY: 600, heldUid: null });
    expect(cb.sleeping).toBe(true);
    const cx0 = cb.x;
    // 模拟把桌子快速向右拖动，推着砝码走
    for (let i = 0; i < 40; i += 1) {
      hb.x += 6;
      hb.vx = 360;
      stepPhysics(bodies, 1 / 60, opts);
    }
    expect(cb.x).toBeGreaterThan(cx0 + 10);
    // 被推出右墙的砝码位置仍被限制在画布内
    for (let i = 0; i < 400; i += 1) {
      hb.x += 10;
      hb.vx = 600;
      stepPhysics(bodies, 1 / 60, opts);
    }
    expect(bodyBounds(cb).maxX).toBeLessThanOrEqual(900 + 1);
  });

  it('createBodies 仅收录音光热力实验室器材', () => {
    const chem = EQUIPMENT.find((e) => e.name === '烧杯');
    const bodies = createBodies([{ uid: 'x', equipId: chem.id, x: 10, y: 10, p: {} }], equipMap, simMap);
    expect(bodies).toHaveLength(0);
    expect(PHYSICS_GROUND_GAP).toBeGreaterThan(0);
  });
});
