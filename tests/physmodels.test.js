import { describe, it, expect } from 'vitest';
import { EQUIPMENT } from '../src/data/equipment.js';
import { resolveSim, defaultParams, getControls, simulate } from '../src/engine/simRegistry.js';
import { rideMetrics, rampRide, rampModeOf } from '../src/engine/workspaceLinks.js';

const phys = EQUIPMENT.filter((e) => e.lab === 'phys-wave');
const byName = (name) => {
  const eq = phys.find((e) => e.name === name);
  if (!eq) throw new Error(`missing ${name}`);
  return { eq, sim: resolveSim(eq) };
};

describe('声光热力实验室：每件器材独立模型', () => {
  it('38 件器材映射到 38 个互不相同的装置模型（不再多件共用一个外形）', () => {
    expect(phys).toHaveLength(38);
    const models = phys.map((eq) => {
      const sim = resolveSim(eq);
      return `${sim.kind}/${sim.variant}`;
    });
    expect(new Set(models).size).toBe(38);
  });

  it('截图中重复的力学器材已拆分为独立模型', () => {
    const want = {
      光电门: ['photogate', 'gate'],
      滑轮: ['pulley', 'pulley'],
      打点计时器: ['ticker', 'ticker'],
      气垫导轨: ['airtrack', 'airtrack'],
      小车: ['cart', 'cart'],
      斜面: ['incline', 'incline'],
      砝码: ['scale', 'weights'],
      弹簧测力计: ['scale', 'springscale'],
      力传感器: ['scale', 'forcer'],
      铁架台: ['stand', 'stand'],
      单摆: ['oscillator', 'pendulum'],
      托盘天平: ['scale', 'pan'],
      桌子: ['table', 'bench'],
    };
    for (const [name, [kind, variant]] of Object.entries(want)) {
      const { sim } = byName(name);
      expect([sim.kind, sim.variant], name).toEqual([kind, variant]);
    }
  });

  it('声学与光学器材也各自拥有独立模型', () => {
    const wave = ['音叉', '共鸣箱', '示波器', '信号发生器', '麦克风', '声级计', '数据采集器'].map((n) => byName(n).sim);
    expect(new Set(wave.map((s) => s.variant)).size).toBe(7);
    for (const s of wave) expect(s.kind).toBe('wave');

    const optics = ['凸透镜', '凹透镜', '三棱镜', '光栅', '偏振片', '光具座', '光屏', '光源', '激光笔'].map((n) => byName(n).sim);
    expect(new Set(optics.map((s) => s.variant)).size).toBe(9);
    for (const s of optics) expect(s.kind).toBe('optics');

    const thermal = ['温度计', '量热器', '加热器', '气体注射器'].map((n) => byName(n).sim);
    expect(new Set(thermal.map((s) => `${s.kind}/${s.variant}`)).size).toBe(4);
  });

  it('力学新模型的公式与读数抽样正确', () => {
    const cart = simulate(byName('小车').sim, { a: 0.5, b: 2, on: true });
    expect(cart.readouts[1].value).toBe('1.00'); // Ek = ½·0.5·2²

    const pulley = simulate(byName('滑轮').sim, { a: 0.6, b: 0.4, on: true });
    expect(pulley.readouts[0].value).toBe('1.96'); // a = (0.2/1.0)·9.8
    expect(pulley.readouts[1].value).toBe('4.70'); // T = 2·0.6·0.4·9.8/1.0

    const ticker = simulate(byName('打点计时器').sim, { a: 50, b: 0.8, on: true });
    expect(ticker.readouts[0].value).toBe('0.020');
    expect(ticker.readouts[1].value).toBe('1.6');

    const gate = simulate(byName('光电门').sim, { a: 2, b: 0.025, on: true });
    expect(gate.readouts[0].value).toBe('0.80');

    const weights = simulate(byName('砝码').sim, { a: 100, b: 3, on: true });
    expect(weights.readouts[0].value).toBe('300');
    expect(weights.readouts[1].value).toBe('2.94');

    const scale = simulate(byName('弹簧测力计').sim, { a: 2, b: 100, on: true });
    expect(scale.readouts[1].value).toBe('2.00');

    const force = simulate(byName('力传感器').sim, { a: 5, b: 100, on: true });
    expect(force.readouts[1].value).toBe('2.50');

    const stand = simulate(byName('铁架台').sim, { a: 50, b: 25, on: true });
    expect(stand.readouts[2].value).toBe('锁紧');

    const cal = simulate(byName('量热器').sim, { a: 100, b: 3, on: true });
    expect(cal.readouts[2].value).toBe('18.0');
    const heater = simulate(byName('加热器').sim, { a: 400, b: 3, on: true });
    expect(heater.readouts[0].value).toBe('72.0');
  });

  it('每件器材都有 1–2 个控制项、开关与可变化读数', () => {
    for (const eq of phys) {
      const sim = resolveSim(eq);
      const controls = getControls(sim);
      expect(controls.length, eq.name).toBeGreaterThanOrEqual(1);
      expect(controls.length, eq.name).toBeLessThanOrEqual(2);
      const p = defaultParams(sim.kind, sim.variant);
      const out = simulate(sim, p);
      for (const r of out.readouts) {
        expect(String(r.value), `${eq.name}/${r.label}`).not.toContain('NaN');
        expect(String(r.value), `${eq.name}/${r.label}`).not.toContain('undefined');
      }
      const c = controls[0];
      const alt = simulate(sim, { ...p, [c.key]: c.max === p[c.key] ? c.min : c.max });
      expect(JSON.stringify(alt.readouts), eq.name).not.toBe(JSON.stringify(out.readouts));
    }
  });
});

describe('气垫导轨上的小车联动', () => {
  it('气垫导轨使用 airtrack 模式：匀速通过 1.2 m', () => {
    const { eq } = byName('气垫导轨');
    expect(rampModeOf(eq)).toBe('airtrack');
    expect(rampModeOf(byName('斜面').eq)).toBe('incline');
    const m = rideMetrics(eq, { a: 70, b: 0.8, on: true });
    expect(m.uniform).toBe(true);
    expect(m.vEnd).toBeCloseTo(0.8, 5);
    expect(m.T).toBeCloseTo(1.2 / 0.8, 5);
    expect(rideMetrics(eq, { a: 70, b: 0.8, on: false }).moving).toBe(false);
    expect(rideMetrics(byName('斜面').eq, { a: 25, b: 0.15 })).toEqual(rampRide({ a: 25, b: 0.15 }));
  });
});
