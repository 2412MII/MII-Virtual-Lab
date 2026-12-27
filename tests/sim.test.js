import { describe, it, expect } from 'vitest';
import { EQUIPMENT } from '../src/data/equipment.js';
import {
  resolveSim, SIM_SPECS, defaultParams, sanitizeParams, simulate, getControls, getToggle, simHint,
} from '../src/engine/simRegistry.js';

describe('器材互动仿真注册表', () => {
  it('178 件器材全部映射到已注册装置，参数与读数有效且可互动', () => {
    expect(EQUIPMENT.length).toBe(178);
    for (const eq of EQUIPMENT) {
      const sim = resolveSim(eq);
      expect(SIM_SPECS[sim.kind], `${eq.name} -> ${sim.kind}`).toBeTruthy();
      const controls = getControls(sim);
      expect(controls.length, eq.name).toBeGreaterThanOrEqual(1);
      expect(controls.length, eq.name).toBeLessThanOrEqual(2);
      for (const c of controls) {
        expect(c.max, `${eq.name} ${c.label}`).toBeGreaterThan(c.min);
        expect(c.def).toBeGreaterThanOrEqual(c.min);
        expect(c.def).toBeLessThanOrEqual(c.max);
      }
      const p = defaultParams(sim.kind, sim.variant);
      for (const c of controls) expect(Number.isFinite(p[c.key]), `${eq.name} ${c.key}`).toBe(true);
      const tg = getToggle(sim);
      if (tg) expect(typeof p[tg.key]).toBe('boolean');

      const out = simulate(sim, p);
      expect(Array.isArray(out.readouts)).toBe(true);
      expect(out.readouts.length, eq.name).toBeGreaterThanOrEqual(2);
      for (const r of out.readouts) {
        expect(r.label, eq.name).toBeTruthy();
        expect(String(r.value), `${eq.name} / ${r.label}`).not.toContain('NaN');
        expect(String(r.value), eq.name).not.toContain('undefined');
        expect(String(r.value).length).toBeGreaterThan(0);
      }
      expect(typeof simHint(sim, out)).toBe('string');

      // 拖动任一滑杆到两端，至少一个极端值应让读数发生变化（确有互动反馈）
      const first = controls[0];
      const base = JSON.stringify(out.readouts);
      const altMax = simulate(sim, { ...p, [first.key]: first.max });
      const altMin = simulate(sim, { ...p, [first.key]: first.min });
      const changed = JSON.stringify(altMax.readouts) !== base || JSON.stringify(altMin.readouts) !== base;
      expect(changed, `${eq.name}：调节「${first.label}」后读数应变化`).toBe(true);
    }
  });

  it('sanitizeParams 夹取越界值并忽略非法类型', () => {
    const sim = resolveSim(EQUIPMENT.find((e) => e.name === '音叉'));
    const p = sanitizeParams(sim, { a: 99999, b: -50, on: 'yes' });
    expect(p.a).toBe(1000);
    expect(p.b).toBe(1);
    expect(p.on).toBe(true);
    expect(sanitizeParams(sim, null)).toEqual(defaultParams(sim.kind, sim.variant));
  });

  it('关键公式抽样正确', () => {
    // 凸透镜：u=30cm, f=10cm → v=15cm，倒立缩小实像
    const lens = simulate({ kind: 'optics', variant: 'lens', tag: '凸透镜' }, { a: 30, b: 10 });
    expect(lens.readouts[0].value).toBe('15.0');
    expect(lens.readouts[2].value).toBe('倒立缩小实像');

    // 凹透镜：始终正立缩小虚像
    const concave = simulate({ kind: 'optics', variant: 'concave', tag: '凹透镜' }, { a: 30, b: 10 });
    expect(concave.readouts[2].value).toBe('正立缩小虚像');

    // 欧姆定律 I = U / R
    const ohm = simulate({ kind: 'circuit', variant: 'bulb', tag: '小灯泡' }, { a: 6, b: 20, on: true });
    expect(ohm.readouts[0].value).toBe('0.30');
    const off = simulate({ kind: 'circuit', variant: 'bulb', tag: '小灯泡' }, { a: 6, b: 20, on: false });
    expect(off.readouts[0].value).toBe('0.00');

    // 单摆周期 T = 2π√(L/g)
    const pend = simulate({ kind: 'oscillator', variant: 'pendulum', tag: '单摆' }, { a: 1, b: 9.8, on: true });
    expect(pend.readouts[0].value).toBe('2.01');

    // 酚酞在碱性溶液中变红
    const ph = simulate({ kind: 'reagent', variant: 'indicator', tag: '酚酞指示剂' }, { a: 10, b: 3, on: false });
    expect(ph.colorName).toBe('红色');

    // 单基因杂交 p = q = 0.5 → 显性 75%，隐性 25%
    const g = simulate({ kind: 'genetics', variant: 'pea', tag: '豌豆' }, { a: 50, b: 50, on: true });
    expect(g.readouts[0].value).toBe('75');
    expect(g.readouts[2].value).toBe('25');
  });

  it('同一件器材的装置类型稳定（重名器材也能区分）', () => {
    const phPhys = resolveSim(EQUIPMENT.find((e) => e.name === '温度计' && e.lab === 'phys-wave'));
    const phChem = resolveSim(EQUIPMENT.find((e) => e.name === '温度计' && e.lab === 'chem-basic'));
    expect(phPhys.kind).toBe('thermal');
    expect(phChem.kind).toBe('thermal');
    expect(resolveSim(EQUIPMENT.find((e) => e.name === '酒精灯' && e.lab === 'chem-basic'))).toMatchObject({ kind: 'thermal', variant: 'flame' });
    expect(resolveSim(EQUIPMENT.find((e) => e.name === '酒精灯' && e.lab === 'bio-micro'))).toMatchObject({ kind: 'thermal', variant: 'flame' });
    expect(resolveSim(EQUIPMENT.find((e) => e.name === '电子天平' && e.lab === 'chem-basic'))).toMatchObject({ kind: 'scale', variant: 'digital' });
    expect(resolveSim(EQUIPMENT.find((e) => e.name === '电子分析天平' && e.lab === 'bio-micro'))).toMatchObject({ kind: 'scale', variant: 'digital' });
  });
});
