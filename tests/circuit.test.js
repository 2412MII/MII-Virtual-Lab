import { describe, it, expect } from 'vitest';
import { EQUIPMENT } from '../src/data/equipment.js';
import { resolveSim, defaultParams } from '../src/engine/simRegistry.js';
import {
  terminalsFor, classifyCircuit, findTerminalAt, validateWire, solveCircuit,
  circuitReadouts, circuitControlKeys, circuitUsesToggle, terminalCenter,
} from '../src/engine/circuit.js';
import { DEVICE_STAGE_H, DEVICE_W } from '../src/utils/workbench.js';

const equipMap = new Map(EQUIPMENT.map((e) => [e.id, e]));
const pick = (name) => {
  const eq = EQUIPMENT.find((e) => e.name === name && e.lab === 'phys-electric');
  if (!eq) throw new Error(`missing ${name}`);
  return eq;
};
const mk = (uid, name, p = {}) => {
  const eq = pick(name);
  const sim = resolveSim(eq);
  return { uid, equipId: eq.id, x: 0, y: 0, p: { ...defaultParams(sim.kind, sim.variant), ...p } };
};
const w = (id, aUid, aT, bUid, bT) => ({ id, a: { uid: aUid, t: aT }, b: { uid: bUid, t: bT } });

// 串联回路：电池组 + → 开关 → 小灯泡 → 电流表 → 电池组 −
const seriesItems = () => [
  mk('bat', '电池组', { a: 6 }),
  mk('sw', '开关', { on: true }),
  mk('bulb', '小灯泡', { b: 20 }),
  mk('amm', '电流表'),
];
const seriesWires = () => [
  w('w1', 'bat', 'a', 'sw', 'a'),
  w('w2', 'sw', 'b', 'bulb', 'a'),
  w('w3', 'bulb', 'b', 'amm', 'a'),
  w('w4', 'amm', 'b', 'bat', 'b'),
];

describe('电学实验室：接线柱与导线规则', () => {
  it('每件电学器材都有接线柱；滑动变阻器/变压器 4 个、三极管 3 个；非电学器材无接线柱', () => {
    const electric = EQUIPMENT.filter((e) => e.lab === 'phys-electric');
    expect(electric.length).toBe(17);
    for (const eq of electric) {
      expect(terminalsFor(eq).length, eq.name).toBeGreaterThanOrEqual(2);
    }
    expect(terminalsFor(pick('滑动变阻器')).map((t) => t.id)).toEqual(['TL', 'TR', 'BL', 'BR']);
    expect(terminalsFor(pick('变压器')).map((t) => t.id)).toEqual(['P1', 'P2', 'S1', 'S2']);
    expect(terminalsFor(pick('三极管')).map((t) => t.id)).toEqual(['e', 'b', 'c']);
    expect(terminalsFor(pick('电池组')).map((t) => t.label)).toEqual(['正极 +', '负极 −']);
    expect(terminalsFor(equipMap.get('beaker'))).toEqual([]);
  });

  it('接线柱坐标映射到画布像素并支持就近吸附与排除自身', () => {
    const item = { uid: 'bat', equipId: pick('电池组').id, x: 100, y: 60, p: {} };
    const tA = terminalsFor(pick('电池组'))[0];
    const p = terminalCenter(item, tA);
    expect(p.x).toBeCloseTo(100 + (52 / 320) * DEVICE_W, 5);
    expect(p.y).toBeCloseTo(60 + (130 / 152) * DEVICE_STAGE_H, 5);
    const items = [item];
    const hit = findTerminalAt(items, equipMap, p.x + 4, p.y - 3, 30);
    expect(hit).toMatchObject({ uid: 'bat', t: 'a' });
    expect(findTerminalAt(items, equipMap, p.x, p.y, 30, 'bat')).toBeNull();
    expect(findTerminalAt(items, equipMap, p.x + 200, p.y, 30)).toBeNull();
  });

  it('validateWire 拒绝自连、同元件两端互连与重复导线', () => {
    expect(validateWire([], { uid: 'a', t: 'a' }, { uid: 'a', t: 'a' }).ok).toBe(false);
    expect(validateWire([], { uid: 'a', t: 'a' }, { uid: 'a', t: 'b' }).ok).toBe(false);
    expect(validateWire([], { uid: 'a', t: 'a' }, { uid: 'b', t: 'a' }).ok).toBe(true);
    const wires = [w('w1', 'a', 'a', 'b', 'b')];
    expect(validateWire(wires, { uid: 'a', t: 'a' }, { uid: 'b', t: 'b' }).ok).toBe(false);
    expect(validateWire(wires, { uid: 'b', t: 'b' }, { uid: 'a', t: 'a' }).ok).toBe(false);
    expect(validateWire(wires, { uid: 'a', t: 'b' }, { uid: 'b', t: 'a' }).ok).toBe(true);
  });

  it('classifyCircuit 识别各电学元件类型', () => {
    expect(classifyCircuit(pick('电池组'))).toBe('source');
    expect(classifyCircuit(pick('学生电源'))).toBe('source');
    expect(classifyCircuit(pick('小灯泡'))).toBe('bulb');
    expect(classifyCircuit(pick('滑动变阻器'))).toBe('rheostat');
    expect(classifyCircuit(pick('电阻箱'))).toBe('resistor');
    expect(classifyCircuit(pick('开关'))).toBe('switch');
    expect(classifyCircuit(pick('导线'))).toBe('wire');
    expect(classifyCircuit(pick('电流表'))).toBe('ammeter');
    expect(classifyCircuit(pick('电压表'))).toBe('voltmeter');
    expect(classifyCircuit(pick('灵敏电流计'))).toBe('galvanometer');
    expect(classifyCircuit(pick('多用电表'))).toBe('multimeter');
    expect(classifyCircuit(pick('电动机'))).toBe('motor');
    expect(classifyCircuit(pick('电容器'))).toBe('capacitor');
    expect(classifyCircuit(pick('电感线圈'))).toBe('inductor');
    expect(classifyCircuit(pick('二极管'))).toBe('diode');
    expect(classifyCircuit(pick('三极管'))).toBe('transistor');
    expect(classifyCircuit(pick('变压器'))).toBe('transformer');
  });
});

describe('电学实验室：导线连接后的直流电路求解', () => {
  it('串联回路：I≈U/(R+内阻+导线)，灯泡发光、电流表读数与电源输出电流一致', () => {
    const items = seriesItems();
    const { nets, wireCurrents } = solveCircuit(items, equipMap, seriesWires());
    const I = 6 / 20.64;
    expect(nets.bulb.I).toBeCloseTo(I, 2);
    expect(nets.amm.I).toBeCloseTo(I, 2);
    expect(nets.bat.I).toBeCloseTo(I, 2);
    expect(nets.bulb.U).toBeCloseTo(I * 20, 1);
    expect(nets.bulb.U / nets.bulb.I).toBeCloseTo(20, 6);
    expect(nets.bulb.P).toBeCloseTo(I * I * 20, 2);
    expect(nets.bulb.live).toBe(true);
    expect(nets.bulb.connected).toBe(true);
    expect(nets.sw.live).toBe(true);
    for (const id of ['w1', 'w2', 'w3', 'w4']) expect(wireCurrents[id]).toBeCloseTo(I, 3);
  });

  it('断开开关：整条回路无电流，灯泡熄灭但仍是完整连接', () => {
    const items = seriesItems();
    items[1] = mk('sw', '开关', { on: false });
    const { nets, wireCurrents } = solveCircuit(items, equipMap, seriesWires());
    expect(nets.bulb.I).toBeLessThan(1e-6);
    expect(nets.bulb.live).toBe(false);
    expect(nets.bulb.connected).toBe(true);
    expect(nets.sw.on).toBe(false);
    expect(nets.bat.I).toBeLessThan(1e-6);
    for (const id of ['w1', 'w2', 'w3', 'w4']) expect(wireCurrents[id]).toBeLessThan(1e-6);
  });

  it('少接一根导线（断路）：没有电流，未接线的元件显示未闭合', () => {
    const items = seriesItems();
    const wires = seriesWires().slice(0, 3);
    const { nets } = solveCircuit(items, equipMap, wires);
    expect(nets.bulb.I).toBeLessThan(1e-6);
    expect(nets.bulb.live).toBe(false);
    expect(nets.amm.connected).toBe(false);
    expect(nets.amm.wired).toBe(1);
  });

  it('并联两个小灯泡：总电流约为各支路电流之和，端电压相同', () => {
    const items = [
      mk('bat', '电池组', { a: 6 }),
      mk('l1', '小灯泡', { b: 20 }),
      mk('l2', '小灯泡', { b: 20 }),
    ];
    const wires = [
      w('w1', 'bat', 'a', 'l1', 'a'),
      w('w2', 'l1', 'b', 'bat', 'b'),
      w('w3', 'bat', 'a', 'l2', 'a'),
      w('w4', 'l2', 'b', 'bat', 'b'),
    ];
    const { nets } = solveCircuit(items, equipMap, wires);
    expect(nets.l1.I).toBeGreaterThan(0.25);
    expect(nets.l1.I).toBeCloseTo(nets.l2.I, 5);
    expect(nets.l1.U).toBeCloseTo(nets.l2.U, 5);
    expect(nets.bat.I).toBeCloseTo(nets.l1.I + nets.l2.I, 3);
  });

  it('电压表并联在灯泡两端：示数≈灯泡电压，几乎不分流', () => {
    const items = [...seriesItems(), mk('volt', '电压表')];
    const wires = [...seriesWires(), w('w5', 'bulb', 'a', 'volt', 'b'), w('w6', 'bulb', 'b', 'volt', 'a')];
    const { nets } = solveCircuit(items, equipMap, wires);
    expect(nets.volt.U).toBeCloseTo(nets.bulb.U, 2);
    expect(nets.volt.U).toBeGreaterThan(5);
    expect(nets.volt.I).toBeLessThan(1e-4);
    expect(nets.bulb.I).toBeGreaterThan(0.28);
  });

  it('小灯泡电阻越小电流越大、功率越大（调参数实时影响电路）', () => {
    const small = solveCircuit(seriesItems(), equipMap, seriesWires()).nets.bulb;
    const items = seriesItems();
    items[2] = mk('bulb', '小灯泡', { b: 10 });
    const big = solveCircuit(items, equipMap, seriesWires()).nets.bulb;
    expect(big.I).toBeGreaterThan(small.I);
    expect(big.P).toBeGreaterThan(small.P);
  });

  it('电容器串联在回路中隔直流：灯泡不亮，电容两端电压≈电源电压', () => {
    const items = [
      mk('bat', '电池组', { a: 6 }),
      mk('cap', '电容器'),
      mk('bulb', '小灯泡', { b: 20 }),
    ];
    const wires = [
      w('w1', 'bat', 'a', 'cap', 'a'),
      w('w2', 'cap', 'b', 'bulb', 'a'),
      w('w3', 'bulb', 'b', 'bat', 'b'),
    ];
    const { nets } = solveCircuit(items, equipMap, wires);
    expect(nets.bulb.I).toBeLessThan(1e-6);
    expect(nets.bulb.live).toBe(false);
    expect(nets.cap.U).toBeCloseTo(6, 1);
    expect(nets.cap.connected).toBe(true);
  });

  it('滑动变阻器：接一个上接线柱和一个下接线柱时接入一半电阻；接两个下接线柱时接入全部电阻', () => {
    const half = solveCircuit(
      [mk('bat', '电池组', { a: 6 }), mk('rheo', '滑动变阻器', { b: 20 })],
      equipMap,
      [w('w1', 'bat', 'a', 'rheo', 'TL'), w('w2', 'rheo', 'BL', 'bat', 'b')],
    ).nets.rheo;
    const full = solveCircuit(
      [mk('bat', '电池组', { a: 6 }), mk('rheo', '滑动变阻器', { b: 20 })],
      equipMap,
      [w('w1', 'bat', 'a', 'rheo', 'BL'), w('w2', 'rheo', 'BR', 'bat', 'b')],
    ).nets.rheo;
    expect(half.I).toBeCloseTo(6 / (0.5 + 10 + 0.04 + 0.04), 1);
    expect(full.I).toBeCloseTo(6 / (0.5 + 20 + 0.04), 1);
    expect(half.I).toBeGreaterThan(full.I * 1.5);
  });

  it('二极管反向接入（on=false）截止，正向接入且闭合时导通', () => {
    const base = () => [
      mk('bat', '电池组', { a: 6 }),
      mk('dio', '二极管', { b: 20, on: true }),
    ];
    const wires = [w('w1', 'bat', 'a', 'dio', 'a'), w('w2', 'dio', 'b', 'bat', 'b')];
    const fwd = solveCircuit(base(), equipMap, wires).nets.dio;
    const items = base();
    items[1] = mk('dio', '二极管', { b: 20, on: false });
    const rev = solveCircuit(items, equipMap, wires).nets.dio;
    expect(fwd.I).toBeGreaterThan(0.25);
    expect(fwd.live).toBe(true);
    expect(rev.I).toBeLessThan(1e-6);
    expect(rev.live).toBe(false);
  });

  it('未接线或没有导线时返回空结果；三极管/变压器按直流断路处理', () => {
    expect(solveCircuit(seriesItems(), equipMap, [])).toEqual({ nets: {}, wireCurrents: {} });
    const tr = solveCircuit(
      [mk('bat', '电池组', { a: 6 }), mk('tri', '三极管')],
      equipMap,
      [w('w1', 'bat', 'a', 'tri', 'c'), w('w2', 'tri', 'e', 'bat', 'b')],
    ).nets.tri;
    expect(tr.I).toBe(0);
    expect(tr.connected).toBe(true);
  });

  it('属性面板读数与滑杆在接线后切换为电路实测值', () => {
    const items = seriesItems();
    const { nets } = solveCircuit(items, equipMap, seriesWires());
    const bulbEq = pick('小灯泡');
    const bulbSim = resolveSim(bulbEq);
    const ro = circuitReadouts(bulbEq, bulbSim, nets.bulb);
    expect(ro).toHaveLength(3);
    expect(ro[0].label).toContain('实际电流');
    expect(parseFloat(ro[0].value)).toBeCloseTo(nets.bulb.I, 2);
    expect(ro[2].label).toContain('实际功率');

    const swRo = circuitReadouts(pick('开关'), resolveSim(pick('开关')), nets.sw);
    expect(swRo[2].value).toBe('闭合 · 导通');
    const ampRo = circuitReadouts(pick('电流表'), resolveSim(pick('电流表')), nets.amm);
    expect(parseFloat(ampRo[0].value)).toBeCloseTo(nets.amm.I, 2);

    expect(circuitControlKeys(pick('学生电源'))).toEqual(['a']);
    expect(circuitControlKeys(pick('小灯泡'))).toEqual(['b']);
    expect(circuitControlKeys(pick('开关'))).toEqual([]);
    expect(circuitUsesToggle(pick('开关'))).toBe(true);
    expect(circuitUsesToggle(pick('二极管'))).toBe(true);
    expect(circuitUsesToggle(pick('小灯泡'))).toBe(false);
  });
});
