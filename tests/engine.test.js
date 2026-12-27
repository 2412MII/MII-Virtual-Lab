import { describe, it, expect } from 'vitest';
import { thinLens, reflectionRefraction, resonanceState, idealGas, inclineCollision, pendulumStep, pendulumPeriod } from '../src/engine/physics.js';
import { ohmCircuit, capacitorStep, inductionAC, transformerState } from '../src/engine/electricity.js';
import { fieldAt, lorentzOrbit, cyclotronState, ampereForce, hallState } from '../src/engine/electromagnetism.js';
import { createMixture, addReagent, getMixtureSummary, titrationPH, titrationCurve, esterificationModel, solutionPrep } from '../src/engine/chemistry.js';
import { INDUSTRY_PROCESSES } from '../src/engine/chemicalEngineering.js';
import { punnettData, crossDistribution, selectionStep, SPECIES, sampleField, phenotypeOf, fieldPhenotypeStats, formatRatio, mutateGenotypeForTest } from '../src/engine/genetics.js';
import { microscopeState, plasmolysisStep, plasmolysisTarget, enzymeModel, photosynthesisModel, dnaExtractModel, pcrModel, microbeModel } from '../src/engine/biology.js';

describe('physics', () => {
  it('thin lens: u>2f gives inverted reduced real image', () => {
    const r = thinLens(30, 10, 6);
    expect(r.v).toBeCloseTo(15, 5);
    expect(r.real).toBe(true);
    expect(r.inverted).toBe(true);
    expect(r.m).toBeCloseTo(0.5, 5);
  });
  it('thin lens: u<f virtual magnified; concave always virtual reduced', () => {
    const r = thinLens(5, 10, 6);
    expect(r.v).toBeLessThan(0); expect(r.real).toBe(false); expect(r.inverted).toBe(false); expect(r.m).toBeCloseTo(2, 5);
    const c = thinLens(20, -10, 6); expect(c.v).toBeLessThan(0); expect(c.m).toBeLessThan(1); expect(c.inverted).toBe(false);
  });
  it('refraction snell and total internal reflection', () => {
    const r = reflectionRefraction(1, 1.33, 30); expect(r.theta2).toBeCloseTo(22.08, 1); expect(r.totalInternal).toBe(false);
    const t = reflectionRefraction(1.5, 1, 50); expect(t.totalInternal).toBe(true); expect(t.reflectance).toBe(1); expect(t.critical).toBeCloseTo(41.8, 1);
  });
  it('resonance peaks at lambda/4', () => {
    const r = resonanceState(440, 340 / 440 / 4, 60); expect(r.db).toBeGreaterThan(70); expect(r.gain).toBeCloseTo(1, 2);
    expect(resonanceState(440, 0.9, 60).db).toBeLessThan(r.db);
  });
  it('ideal gas pV = nRT', () => { const g = idealGas({ n: 0.2, V: 10, T: 300 }); expect(g.p).toBeCloseTo(49.884, 2); });
  it('incline collision conserves momentum', () => { const res = inclineCollision({ angleDeg: 30, mu: 0.1, height: 0.27, m1: 1, m2: 2, e: 0.6 }); expect(res.u1).toBeGreaterThan(0); expect(res.pAfter).toBeCloseTo(res.pBefore, 6); });
  it('pendulum period and stable step', () => { expect(pendulumPeriod(1, 9.8)).toBeCloseTo(2.006, 2); let s = { th: 0.2, om: 0 }; for (let i = 0; i < 1000; i++) s = pendulumStep(s, 0.005, { L: 1, g: 9.8, damping: 0 }); expect(Math.abs(s.th)).toBeLessThan(0.2); });
});

describe('electricity', () => {
  it('ohm circuit', () => { const c = ohmCircuit({ E: 6, R: 10, R0: 5, closed: true }); expect(c.I).toBeGreaterThan(0); expect(c.U).toBeCloseTo(c.I * c.Rpar, 6); expect(ohmCircuit({ closed: false }).I).toBe(0); });
  it('capacitor charges toward E', () => { let s = { Vc: 0, I: 0, t: 0 }; for (let i = 0; i < 10000; i++) s = capacitorStep(s, { E: 6, R: 1000, C: 0.001, mode: 'charge' }, 0.01); expect(s.Vc).toBeCloseTo(6, 1); });
  it('induction AC period and polarity', () => { const a = inductionAC({ t: 0, polarity: 1 }); const b = inductionAC({ t: 0, polarity: -1 }); expect(a.emf).toBe(-b.emf); expect(a.emf).toBeCloseTo(a.peakEmf, 6); });
  it('transformer ratio', () => { const t = transformerState({ U1: 12, N1: 400, N2: 100, coupling: 1 }); expect(t.U2).toBeCloseTo(3, 5); expect(t.rmsRect).toBeCloseTo(2.7, 5); });
});

describe('electromagnetism', () => {
  const f = { B0: 0.5, dir: 'out', uniform: true, timeMode: 'constant', rate: 0 };
  it('fieldAt changes with direction and B', () => { const a = fieldAt(f, 0, .5); expect(a.bz).toBeCloseTo(0.5); const b = fieldAt({ ...f, dir: 'in' }, 0); expect(b.bz).toBeCloseTo(-0.5); });
  it('nonuniform field weakens left to right', () => { expect(fieldAt({ ...f, uniform: false }, 0, 0.9).B).toBeLessThan(fieldAt({ ...f, uniform: false }, 0, 0.1).B); });
  it('time modes', () => { expect(fieldAt({ ...f, timeMode: 'linear', rate: 0.2 }, 2).B).toBeCloseTo(0.9); });
  it('lorentz radius and direction', () => { const p = lorentzOrbit({ q: 1, m: 1.67, v: 1, B: 0.5, dir: 'out' }); expect(p.deflect).toBe(true); expect(p.clockwise).toBe(true); expect(p.radius).toBeCloseTo(0.02086, 4); const e = lorentzOrbit({ q: -1, m: 1.67, v: 1, B: 0.5, dir: 'out' }); expect(e.clockwise).toBe(false); expect(lorentzOrbit({ q: 1, m: 1.67, v: 1, B: 0.5, dir: 'up' }).deflect).toBe(false); });
  it('cyclotron scaling', () => { const c = cyclotronState({ B: 0.5, R: 0.5, U: 20 }); expect(c.eMeV).toBeGreaterThan(1); const c2 = cyclotronState({ B: 1, R: 0.5, U: 20 }); expect(c2.eMeV).toBeCloseTo(c.eMeV * 4, 5); });
  it('ampere force direction', () => { expect(ampereForce({ I: 2, L: 0.5, B: 0.5, dir: 'out' }).label).toBe('竖直向下'); expect(ampereForce({ I: 2, L: 0.5, B: 0.5, dir: 'in' }).label).toBe('竖直向上'); expect(ampereForce({ I: 2, L: 0.5, B: 0.5, dir: 'right' }).magnitude).toBe(0); });
  it('hall voltage and sign', () => { const h = hallState({ I: 10, B: 0.5, dir: 'out', d: 2, n: 5, carrier: 'electron' }); expect(h.UH).toBeCloseTo(0.0312, 4); expect(h.UHmV).toBeCloseTo(31.2, 1); expect(h.upperSign).toBe(1); expect(hallState({ I: 10, B: 0.5, dir: 'out', d: 2, n: 5, carrier: 'hole' }).upperSign).toBe(-1); expect(hallState({ I: 10, B: 0.5, dir: 'up' }).valid).toBe(false); });
});

describe('chemistry', () => {
  it('neutralization heat + phenolphthalein endpoint', () => {
    let m = createMixture(); m = addReagent(m, 'phenolphthalein'); m = addReagent(m, 'NaOH'); expect(getMixtureSummary(m).ph).toBeGreaterThan(12); m = addReagent(m, 'HCl'); m = addReagent(m, 'HCl'); let s = getMixtureSummary(m); expect(s.ph).toBeLessThan(3); expect(s.color).not.toBe('#e4478a');
  });
  it('CuSO4 + NaOH gives blue precipitate, dissolves in HCl', () => {
    let m = createMixture(); m = addReagent(m, 'CuSO4'); m = addReagent(m, 'NaOH'); let s = getMixtureSummary(m); expect(s.precipitates.some(p => p.formula === 'Cu(OH)2')).toBe(true);
    m = addReagent(m, 'HCl'); m = addReagent(m, 'HCl'); s = getMixtureSummary(m); expect(s.precipitates.some(p => p.formula === 'Cu(OH)2')).toBe(false);
  });
  it('carbonate + acid produces CO2', () => { let m = createMixture(); m = addReagent(m, 'Na2CO3'); m = addReagent(m, 'HCl'); m = addReagent(m, 'HCl'); m = addReagent(m, 'HCl'); const s = getMixtureSummary(m); expect(s.gases.some(g => g.formula === 'CO2')).toBe(true); expect(s.pH ?? s.ph).toBeLessThan(3); });
  it('FeCl3 + KSCN turns blood red', () => { let m = createMixture(); m = addReagent(m, 'FeCl3'); m = addReagent(m, 'KSCN'); const s = getMixtureSummary(m); expect(s.colorName).toContain('血红'); });
  it('AgCl white ppt and BaSO4', () => { let m = createMixture(); m = addReagent(m, 'AgNO3'); m = addReagent(m, 'HCl'); expect(getMixtureSummary(m).precipitates.map(p => p.formula)).toContain('AgCl'); let n = createMixture(); n = addReagent(n, 'BaCl2'); n = addReagent(n, 'H2SO4'); expect(getMixtureSummary(n).precipitates.map(p => p.formula)).toContain('BaSO4'); });
  it('Zn + acid produces H2 and displaces Cu', () => { let m = createMixture(); m = addReagent(m, 'Zn'); m = addReagent(m, 'H2SO4'); expect(getMixtureSummary(m).gases.some(g => g.formula === 'H2')).toBe(true); let n = createMixture(); n = addReagent(n, 'CuSO4'); n = addReagent(n, 'Zn'); expect(getMixtureSummary(n).precipitates.map(p => p.formula)).toContain('Cu'); });
  it('H2O2 decomposition catalyzed by MnO2', () => { let m = createMixture(); m = addReagent(m, 'MnO2'); m = addReagent(m, 'H2O2'); const s = getMixtureSummary(m); expect(s.gases.some(g => g.formula === 'O2')).toBe(true); expect(s.residues.some(p => p.formula === 'MnO2')).toBe(true); });
  it('titration equivalence and curve', () => { expect(titrationPH({ cb: 0.1, vb: 20, ca: 0.1, va: 20 })).toBeCloseTo(7, 5); const { eqVolume, curve } = titrationCurve({}); expect(eqVolume).toBe(20); expect(curve.length).toBeGreaterThan(100); expect(curve[curve.length - 1].ph).toBeGreaterThan(12); });
  it('esterification and solution prep', () => { const e = esterificationModel({ ethanolML: 8, aceticML: 6, sulfuricML: 2, temp: 115 }); expect(e.esterML).toBeGreaterThan(3); expect(e.conversionPct).toBeGreaterThan(30); const s = solutionPrep({ solute: 'NaCl', volumeML: 250, concentration: 0.5 }); expect(s.mass).toBeCloseTo(7.305, 2); });
});

describe('chemical engineering', () => {
  it('all six process models return finite KPIs', () => {
    for (const p of INDUSTRY_PROCESSES) {
      const out = p.model(p.defaults, 1);
      expect(Number.isFinite(out.raw.production)).toBe(true);
      expect(out.raw.production).toBeGreaterThan(0);
      expect(out.kpis.length).toBe(4);
      const sweep = [];
      const sw = p.controls.find(c => c.key === out.chartSpec.sweep);
      for (let i = 0; i <= 10; i++) sweep.push(p.model({ ...p.defaults, [sw.key]: sw.min + (sw.max - sw.min) * i / 10 }, 1).raw[out.chartSpec.yKey]);
      expect(sweep.every(Number.isFinite)).toBe(true);
    }
  });
  it('ammonia: pressure increases conversion, catalyst increases conversion', () => {
    const a = INDUSTRY_PROCESSES[0];
    expect(a.model({ ...a.defaults, P: 300 }).raw.conversion).toBeGreaterThan(a.model({ ...a.defaults, P: 100 }).raw.conversion);
    expect(a.model({ ...a.defaults, catalyst: true }).raw.conversion).toBeGreaterThan(a.model({ ...a.defaults, catalyst: false }).raw.conversion);
  });
});

describe('genetics', () => {
  it('dihybrid cross ratio is 9:3:3:1', () => {
    const p = punnettData('pea', 'DdRr', 'DdRr');
    expect(p.cells.length).toBe(4); expect(p.cells[0].length).toBe(4);
    expect(formatRatio(p.phenotypeSummary.map(x => x.prob))).toBe('9 : 3 : 3 : 1');
    const pm = Object.fromEntries(p.phenotypeSummary.map(x => [x.key, Math.round(x.percent)])); expect(pm).toEqual({ '高茎·圆粒': 56, '高茎·皱粒': 19, '矮茎·圆粒': 19, '矮茎·皱粒': 6 });
  });
  it('testcross ratio is 1:1:1:1', () => {
    const p = punnettData('pea', 'DdRr', 'ddrr');
    expect(formatRatio(p.phenotypeSummary.map(x => x.prob))).toBe('1 : 1 : 1 : 1');
  });
  it('x-linked cross Ww x WY gives red females, red/white males 2:1:1', () => {
    const p = punnettData('fly', 'Ww', 'WY');
    const map = Object.fromEntries(p.phenotypeSummary.map(x => [x.key, Math.round(x.percent)]));
    expect(map['雌·红眼']).toBe(50); expect(map['雄·红眼']).toBe(25); expect(map['雄·白眼']).toBe(25);
    expect(p.cells.length).toBe(2); expect(p.cells[0].length).toBe(2);
  });
  it('x-linked cross ww x WY gives all red daughters and white sons', () => {
    const d = crossDistribution('fly', 'ww', 'WY');
    const keys = Object.fromEntries(d.map(x => [x.phenotypeKey, x.prob]));
    expect(keys['雌·红眼']).toBeCloseTo(0.5, 6); expect(keys['雄·白眼']).toBeCloseTo(0.5, 6);
  });
  it('selection for recessive fixes allele and shifts next generation', () => {
    const dist = crossDistribution('pea', 'DdRr', 'DdRr');
    const sel = selectionStep(dist, SPECIES.pea.goals.find(g => g.id === 'rec0'), 'pea');
    expect(sel.selectionRate).toBeCloseTo(0.25, 5);
    expect(sel.alleleFreq.height.dom).toBeCloseTo(0, 5);
    const nextDwarf = sel.nextPhenotypeSummary.filter(x => x.key.startsWith('矮茎')).reduce((s, x) => s + x.prob, 0);
    expect(nextDwarf).toBeCloseTo(1, 5);
    expect(sel.nextPhenotypeSummary.find(x => x.key === '矮茎·圆粒').prob).toBeCloseTo(0.75, 5);
  });
  it('sampling is deterministic with seeded-like constant rng and stats add up', () => {
    let k = 0; const rng = () => { k = (k * 9301 + 49297) % 233280; return k / 233280; };
    const samples = sampleField(crossDistribution('pea', 'DdRr', 'DdRr'), 'pea', 240, 0, rng);
    const stats = fieldPhenotypeStats(samples);
    expect(stats.reduce((s, x) => s + x.count, 0)).toBe(240);
    expect(stats.find(x => x.key === '高茎·圆粒').count).toBeGreaterThan(100);
  });
  it('mutation flips allele but stays valid', () => { const g = mutateGenotypeForTest('DDRR', 'pea'); expect(g).not.toBe('DDRR'); expect(g.length).toBe(4); const fly = mutateGenotypeForTest('WY', 'fly'); expect(['WY', 'wY']).toContain(fly); });
});

describe('biology', () => {
  it('microscope magnification and focus', () => { const a = microscopeState({ specimen: 'onion', objective: 10, coarse: 0, fine: 0 }); const b = microscopeState({ specimen: 'onion', objective: 40, coarse: 0, fine: 0 }); expect(a.total).toBe(100); expect(b.fieldUm).toBeLessThan(a.fieldUm); expect(b.quality).toBeGreaterThan(0.99); expect(microscopeState({ coarse: 40 }).quality).toBeLessThan(0.2); });
  it('plasmolysis in hypertonic and recovery in water', () => { const t = plasmolysisTarget({ concentration: 0.8, solution: 'sucrose' }); expect(t).toBeLessThan(0.8); let s = { v: 1 }; for (let i = 0; i < 200; i++) s = plasmolysisStep(s.v, { concentration: 0.8, solution: 'sucrose' }, 0.05); expect(s.v).toBeCloseTo(t, 2); expect(s.separation).toBeGreaterThan(50); let r = { v: s.v }; for (let i = 0; i < 300; i++) r = plasmolysisStep(r.v, { concentration: 0, solution: 'water' }, 0.05); expect(r.v).toBeGreaterThan(0.98); });
  it('enzyme activity peaks near 37C pH7 and drops at high temp', () => { const opt = enzymeModel({ catalyst: 'enzyme', temp: 37, ph: 7, substrate: 6 }); const hot = enzymeModel({ catalyst: 'enzyme', temp: 70, ph: 7, substrate: 6 }); expect(opt.rel).toBeCloseTo(1, 2); expect(hot.rel).toBeLessThan(0.01); expect(enzymeModel({ catalyst: 'fecl3', temp: 37, ph: 7 }).rel).toBeGreaterThan(0); });
  it('photosynthesis net can be negative in dark', () => { const dark = photosynthesisModel({ light: 0, co2: 600, temp: 25 }); expect(dark.net).toBeLessThan(0); const bright = photosynthesisModel({ light: 80, co2: 800, temp: 28 }); expect(bright.net).toBeGreaterThan(0); expect(bright.gross).toBeGreaterThan(dark.respiration); });
  it('dna extraction needs cold alcohol', () => { expect(dnaExtractModel({ alcohol: 20, nacl: 1.2, temp: 6 }).yieldMg).toBeGreaterThan(0.6); expect(dnaExtractModel({ alcohol: 2, nacl: 1.2, temp: 6 }).yieldMg).toBe(0); });
  it('PCR product increases with cycles and drops with bad annealing', () => { const a = pcrModel({ cycles: 30, template: 2, primer: 0.5, anneal: 58 }); const b = pcrModel({ cycles: 20, template: 2, primer: 0.5, anneal: 58 }); const c = pcrModel({ cycles: 30, template: 2, primer: 0.5, anneal: 48 }); expect(a.logCopies).toBeGreaterThan(b.logCopies); expect(c.eff).toBeLessThan(a.eff); expect(a.targetIntensity).toBeGreaterThan(0.5); });
  it('microbe plate count depends on dilution and temperature', () => { const a = microbeModel({ dilutionExp: 5, volumeML: 0.1, temp: 37, timeH: 24 }); expect(a.colonies).toBeCloseTo(25, 3); expect(a.category).toBe('少于30'); const b = microbeModel({ dilutionExp: 4, volumeML: 0.1, temp: 37, timeH: 24 }); expect(b.categories ?? b.category).toBe('适宜范围'); expect(b.colonies).toBeCloseTo(250, 0); const c = microbeModel({ dilutionExp: 3, volumeML: 0.1, temp: 37, timeH: 24 }); expect(c.category).toBe('TNTC'); const cold = microbeModel({ dilutionExp: 4, volumeML: 0.1, temp: 25, timeH: 24 }); expect(cold.colonies).toBeLessThan(b.colonies); });
});
