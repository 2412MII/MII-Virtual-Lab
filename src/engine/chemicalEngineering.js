// 化工生产引擎：简化物料衡算 + 单元操作稳态模型。所有模型接受 (controls, ramp)，ramp 为开车趋稳系数。
import { clamp } from './physics.js';

const nf = (v, d = 1) => (Number.isFinite(v) ? v.toFixed(d) : '—');

export function ammoniaModel(c, ramp = 1) {
  const { T, P, ratio, flow, catalyst } = c;
  const xEq = 0.47 * Math.pow(P / 200, 0.36) * Math.exp(-0.0030 * (T - 450));
  const ratioFactor = Math.exp(-(((ratio - 3) / 0.72) ** 2));
  const catFactor = catalyst ? 0.97 : 0.18;
  const xSteady = clamp(xEq * ratioFactor * catFactor, 0, 0.9);
  const xNow = xSteady * ramp;
  const production = 0.385 * flow * xNow; // kg/h
  const tpd = (production * 24) / 1000;
  const recycle = flow * (1 - xNow) * 0.82;
  const energy = 0.55 + 0.3 * (P / 200) + 0.22 * ((T - 380) / 170) + (catalyst ? 0 : 0.12);
  return {
    tau: 2.0,
    raw: { conversion: xNow * 100, production: tpd, energy: energy, recycle },
    xEq: xEq * 100,
    kpis: [
      { label: '单程转化率', value: nf(xNow * 100, 1), unit: '%', sub: `平衡限制 ${nf(xEq * 100, 1)}%` },
      { label: '氨产量', value: nf(tpd, 2), unit: 't/d', sub: `${nf(production, 0)} kg/h` },
      { label: '循环气量', value: nf(recycle, 0), unit: 'Nm³/h', sub: '未反应气分离后循环' },
      { label: '能耗指数', value: nf(energy, 2), unit: '', sub: '越低越优（相对值）' },
    ],
    flows: { feed: `${flow} Nm³/h`, recycle: `${nf(recycle, 0)} Nm³/h`, product: `${nf(tpd, 2)} t/d`, purge: `${nf(flow * 0.08, 0)} Nm³/h` },
    notes: catalyst ? '铁触媒已装填：低温下仍有足够反应速率，但温度过低会使速率下降。' : '未装填催化剂：反应速率极慢，单程转化率显著下降。',
    chartSpec: { sweep: 'T', title: '反应温度 — 单程转化率', yKey: 'conversion', yLabel: '转化率 / %' },
  };
}

export function sulfuricAcidModel(c, ramp = 1) {
  const { T, air, sulfurFeed, catalyst } = c;
  const xEq = 0.985 * Math.exp(-(((T - 450) / 185) ** 2)) * (1 + 0.07 * (air - 1.0));
  const xSteady = clamp(xEq * (catalyst ? 0.975 : 0.28), 0, 0.988);
  const xNow = xSteady * ramp;
  const productionTH = sulfurFeed * (98 / 32) * xNow * 0.996;
  const tpd = productionTH * 24;
  const tailSO2 = (1 - xNow) * 2600 + 95;
  const energy = 0.42 + 0.28 * ((T - 400) / 200) + 0.18 * (air - 1) + 0.12;
  return {
    tau: 2.2,
    raw: { conversion: xNow * 100, production: tpd, energy, tailSO2 },
    kpis: [
      { label: 'SO₂ 转化率', value: nf(xNow * 100, 2), unit: '%', sub: `平衡转化率约 ${nf(xEq * 97.5, 1)}%` },
      { label: '硫酸产量', value: nf(tpd, 1), unit: 't/d', sub: `100% H₂SO₄ 折算` },
      { label: '尾气 SO₂', value: nf(tailSO2, 0), unit: 'ppm', sub: '需吸收/排放控制' },
      { label: '能耗指数', value: nf(energy, 2), unit: '', sub: '焙烧+转化+吸收' },
    ],
    flows: { feed: `${sulfurFeed} t/h 硫磺`, air: `空气过量 ${nf(air, 2)} 倍`, product: `${nf(productionTH, 2)} t/h H₂SO₄`, tail: `${nf(tailSO2, 0)} ppm SO₂` },
    notes: catalyst ? 'V₂O₅ 催化剂处于活性温度区间（约 420–520 °C）。' : '未填装 V₂O₅ 催化剂：SO₂ 氧化速率很低，转化率大幅下降。',
    chartSpec: { sweep: 'T', title: '接触室温度 — SO₂ 转化率', yKey: 'conversion', yLabel: '转化率 / %' },
  };
}

export function chlorAlkaliModel(c, ramp = 1) {
  const { current, voltage, brineFlow, membrane } = c;
  const F = 96485;
  const flowFactor = 0.86 + 0.14 * Math.min(1, brineFlow / 10);
  const ce = clamp((membrane ? 0.965 : 0.71) * flowFactor, 0, 0.98) * ramp;
  const nE = (current * 1000 * 86400) / F; // mol e / day
  const naohT = (nE * ce * 40) / 1e6;
  const cl2T = (nE * ce * 35.45) / 1e6;
  const h2T = (nE * ce * 1.008) / 1e6;
  const energy = (voltage * current * 1000 * 24) / Math.max(naohT * 1000, 1e-6);
  const purity = clamp((membrane ? 99.2 : 82.5) - (brineFlow < 6 ? 1.5 : 0), 0, 99.9);
  return {
    tau: 2.4,
    raw: { conversion: ce * 100, production: naohT, energy, purity },
    kpis: [
      { label: 'NaOH 产量', value: nf(naohT, 2), unit: 't/d', sub: '折 100% NaOH' },
      { label: 'Cl₂ / H₂ 产量', value: `${nf(cl2T, 2)} / ${nf(h2T, 3)}`, unit: 't/d', sub: '阳极氯气、阴极氢气' },
      { label: '电流效率', value: nf(ce * 100, 1), unit: '%', sub: membrane ? '离子膜法' : '无隔膜，副反应明显' },
      { label: '直流电耗', value: nf(energy, 0), unit: 'kWh/t', sub: '折每吨 NaOH' },
    ],
    flows: { brine: `${brineFlow} m³/h 精制盐水`, power: `${current} kA × ${voltage} V`, product: `${nf(naohT, 2)} t/d NaOH`, gas: `${nf(cl2T, 2)} t/d Cl₂` },
    notes: membrane ? '阳离子交换膜只允许 Na⁺ 通过，阻止 Cl⁻ 进入阴极室，NaOH 纯度高。' : '未使用离子膜：Cl₂ 与 NaOH 接触生成 NaClO 等副产物，电流效率与产品纯度下降。',
    chartSpec: { sweep: 'current', title: '电流负荷 — NaOH 产量', yKey: 'production', yLabel: 'NaOH / (t/d)' },
  };
}

export function crudeDistillationModel(c, ramp = 1) {
  const { furnaceTemp, topTemp, reflux, feed } = c;
  const f = clamp((furnaceTemp - 330) / 90, 0, 1);
  const topShift = (topTemp - 115) / 35;
  const refluxBoost = clamp((reflux - 1.5) / 2.5, 0, 1);
  const gas = 3.0 + 1.5 * f + 1.1 * topShift;
  const gasoline = 21.5 + 3.0 * f + 2.4 * topShift * (0.65 + 0.35 * refluxBoost);
  const kerosene = 17.0 + 1.5 * f + 1.7 * topShift * (0.65 + 0.35 * refluxBoost);
  const diesel = 22.0 + 3.8 * f + 1.3 * topShift;
  const residue = clamp(100 - gas - gasoline - kerosene - diesel, 10, 50);
  const sum = gas + gasoline + kerosene + diesel + residue;
  const yields = [gas, gasoline, kerosene, diesel, residue].map((v) => (v / sum) * 100);
  const throughput = (feed * 24) / 1000;
  const production = throughput * ramp;
  const lightYield = (yields[0] + yields[1] + yields[2] + yields[3]) * ramp;
  const purity = clamp(84 + refluxBoost * 12 + 0.03 * (topTemp - 115), 80, 99);
  const energy = 0.48 + 0.3 * f + 0.18 * refluxBoost + 0.08;
  const names = ['石油气', '汽油', '煤油', '柴油', '重油'];
  const colors = ['#7BC8F2', '#E8A34A', '#8E7CC3', '#E4C65A', '#5E6B78'];
  return {
    tau: 2.3,
    raw: { conversion: lightYield, production, energy, purity },
    kpis: [
      { label: '轻质油收率', value: nf(lightYield, 1), unit: '%', sub: '石油气+汽油+煤油+柴油' },
      { label: '加工量', value: nf(production, 0), unit: 't/d', sub: `${feed} t/h 原油` },
      { label: '分离清晰度', value: nf(purity, 1), unit: '%', sub: '回流比越大，馏分切割越清晰' },
      { label: '能耗指数', value: nf(energy, 2), unit: '', sub: '加热炉+塔底再沸' },
    ],
    fractions: names.map((name, i) => ({ name, yield: yields[i] * ramp, tpd: production * yields[i] / 100, color: colors[i] })),
    flows: { feed: `${feed} t/h 原油`, top: `${topTemp} °C 塔顶`, bottom: `${furnaceTemp} °C 进料`, product: `${nf(production, 0)} t/d 总馏分` },
    notes: `回流比 ${nf(reflux, 1)} 提高分离清晰度但增加再沸能耗；炉温 ${furnaceTemp} °C 影响汽化深度，塔顶 ${topTemp} °C 影响轻组分切割。`,
    chartSpec: { sweep: 'furnaceTemp', title: '加热炉温度 — 轻质油收率', yKey: 'conversion', yLabel: '轻质油收率 / %' },
  };
}

export function ethylAcetateModel(c, ramp = 1) {
  const { ratio, T, catalyst, reflux, feed } = c;
  const xEq = clamp(0.62 + 0.19 * ((ratio - 1) / 3) + 0.05 * (reflux - 1) / 3, 0, 0.9);
  const kinetics = clamp((T - 50) / 45, 0.1, 1) * (T > 112 ? clamp(1 - (T - 112) / 80, 0.75, 1) : 1);
  const catF = 0.52 + 0.48 * Math.min(1, catalyst / 1.4);
  const approach = clamp(kinetics * catF, 0.18, 0.98);
  const conversion = xEq * approach * ramp;
  const selectivity = clamp(0.985 - Math.max(0, T - 100) * 0.0018 - Math.max(0, ratio - 2.6) * 0.008, 0.86, 0.99);
  const purity = clamp(90.5 + (reflux - 1) * 2.2 + (catalyst - 0.4) * 1.2, 88, 99.6);
  const production = (feed * 1000 * 0.45 / 60.05) * 88.11 * conversion * selectivity / 1000; // t/h
  const tpd = production * 24;
  const energy = 0.38 + 0.26 * ((T - 60) / 60) + 0.22 * ((reflux - 1) / 3) + 0.12;
  return {
    tau: 2.4,
    raw: { conversion: conversion * 100, production: tpd, energy, purity },
    xEqPct: xEq * 100,
    kpis: [
      { label: '乙酸转化率', value: nf(conversion * 100, 1), unit: '%', sub: `平衡限制 ${nf(xEq * 100, 1)}%` },
      { label: '乙酸乙酯产量', value: nf(tpd, 1), unit: 't/d', sub: `${nf(production * 1000, 0)} kg/h` },
      { label: '产品纯度', value: nf(purity * ramp, 1), unit: '%', sub: '精馏塔顶采出' },
      { label: '能耗指数', value: nf(energy, 2), unit: '', sub: '反应精馏耦合' },
    ],
    flows: { feed: `${feed} t/h 混合进料`, recycle: `乙醇/乙酸循环比 ${nf(ratio, 1)}`, product: `${nf(tpd, 1)} t/d 乙酸乙酯`, column: `回流比 ${nf(reflux, 1)}` },
    notes: `乙醇/乙酸比 ${nf(ratio, 1)}，反应温度 ${T} °C，催化剂 ${nf(catalyst, 1)}%；过量乙醇拉动平衡正向移动，反应精馏及时移走产物。`,
    chartSpec: { sweep: 'T', title: '反应温度 — 乙酸转化率', yKey: 'conversion', yLabel: '转化率 / %' },
  };
}

export function ureaModel(c, ramp = 1) {
  const { co2Feed, ratio, P, T } = c;
  const xEq = clamp(0.7 * Math.pow(P / 18, 0.32) * Math.exp(-(((T - 190) / 58) ** 2)) + 0.045 * clamp(ratio - 2.0, 0, 2.2), 0.2, 0.82);
  const approach = clamp(0.9 + 0.04 * clamp((ratio - 2.5) / 1.5, 0, 1), 0.86, 0.95);
  const xNow = xEq * approach * ramp;
  const production = co2Feed * (60.06 / 44.01) * xNow; // t/h
  const tpd = production * 24;
  const purity = clamp(99.6 - Math.max(0, T - 198) * 0.06, 95, 99.7);
  const energy = 0.45 + 0.25 * (P / 18) + 0.16 * Math.abs(T - 188) / 25 + 0.1;
  return {
    tau: 2.3,
    raw: { conversion: xNow * 100, production: tpd, energy, purity },
    kpis: [
      { label: 'CO₂ 转化率', value: nf(xNow * 100, 1), unit: '%', sub: `平衡限制 ${nf(xEq * approach * 100, 1)}%` },
      { label: '尿素产量', value: nf(tpd, 0), unit: 't/d', sub: `${nf(production, 1)} t/h 颗粒尿素` },
      { label: '产品纯度', value: nf(purity * ramp, 1), unit: '%', sub: T > 198 ? '温度偏高，缩二脲增加' : '缩二脲含量合格' },
      { label: '吨尿能耗', value: nf(energy * 0.82, 2), unit: 't 蒸汽', sub: '汽提+浓缩系统' },
    ],
    flows: { co2: `${co2Feed} t/h CO₂`, nh3: `NH₃/CO₂ = ${nf(ratio, 2)}`, product: `${nf(tpd, 0)} t/d 尿素`, recycle: '未反应 NH₃、CO₂ 循环' },
    notes: `NH₃/CO₂ = ${nf(ratio, 2)}，压力 ${nf(P, 1)} MPa，温度 ${T} °C。适当过量氨与较高压力有利于 CO₂ 转化。`,
    chartSpec: { sweep: 'T', title: '合成塔温度 — CO₂ 转化率', yKey: 'conversion', yLabel: '转化率 / %' },
  };
}

export const INDUSTRY_PROCESSES = [
  {
    id: 'ammonia', name: '合成氨', subtitle: '哈伯—博施法', formula: 'N₂ + 3H₂ ⇌ 2NH₃  ΔH < 0', tone: '#2F6FED',
    model: ammoniaModel,
    defaults: { T: 450, P: 200, ratio: 3.0, flow: 1000, catalyst: true },
    controls: [
      { key: 'T', label: '反应温度', min: 350, max: 550, step: 5, unit: '°C' },
      { key: 'P', label: '反应压强', min: 100, max: 300, step: 5, unit: 'bar' },
      { key: 'ratio', label: '氢氮比 H₂/N₂', min: 2.4, max: 3.6, step: 0.05, unit: '' },
      { key: 'flow', label: '原料气流量', min: 400, max: 2000, step: 50, unit: 'Nm³/h' },
      { key: 'catalyst', label: '铁触媒', type: 'toggle' },
    ],
    flowLabels: { feed: '原料气', recycle: '循环气', product: '液氨', purge: '弛放气' },
    principle: '合成氨是放热、气体分子数减小的可逆反应：高压、低温有利于平衡，但温度过低速率太慢，工业上以铁触媒在 400–500 °C 兼顾速率与平衡。',
    unitOps: ['压缩机', '换热器', '合成塔', '冷却分离', '循环机'],
  },
  {
    id: 'sulfuric', name: '接触法制硫酸', subtitle: 'SO₂ 催化氧化', formula: '2SO₂ + O₂ ⇌ 2SO₃（V₂O₅ 催化）', tone: '#D95B36',
    model: sulfuricAcidModel,
    defaults: { T: 470, air: 1.2, sulfurFeed: 12, catalyst: true },
    controls: [
      { key: 'T', label: '接触室温度', min: 400, max: 600, step: 5, unit: '°C' },
      { key: 'air', label: '空气过量系数', min: 1.0, max: 1.7, step: 0.02, unit: '倍' },
      { key: 'sulfurFeed', label: '硫磺进料', min: 4, max: 24, step: 0.5, unit: 't/h' },
      { key: 'catalyst', label: 'V₂O₅ 催化剂', type: 'toggle' },
    ],
    flowLabels: { feed: '硫磺+空气', air: '过量空气', product: '硫酸产品', tail: '尾气' },
    principle: 'SO₂ 氧化为放热、放热且气体体积减小的可逆反应。工业上采用过量空气、多段催化床层与中间换热，兼顾高转化率与催化剂活性温度。',
    unitOps: ['沸腾炉', '净化干燥', '接触室', '吸收塔', '尾气处理'],
  },
  {
    id: 'chloralkali', name: '氯碱工业', subtitle: '离子膜电解食盐水', formula: '2NaCl + 2H₂O --电解--> 2NaOH + H₂↑ + Cl₂↑', tone: '#2FA8A0',
    model: chlorAlkaliModel,
    defaults: { current: 45, voltage: 3.2, brineFlow: 12, membrane: true },
    controls: [
      { key: 'current', label: '电解电流', min: 10, max: 100, step: 1, unit: 'kA' },
      { key: 'voltage', label: '槽电压', min: 2.6, max: 4.2, step: 0.05, unit: 'V' },
      { key: 'brineFlow', label: '精制盐水流量', min: 4, max: 20, step: 0.5, unit: 'm³/h' },
      { key: 'membrane', label: '阳离子交换膜', type: 'toggle' },
    ],
    flowLabels: { brine: '精制盐水', power: '直流电', product: 'NaOH 碱液', gas: 'Cl₂ / H₂' },
    principle: '阳极：2Cl⁻ − 2e⁻ = Cl₂↑；阴极：2H₂O + 2e⁻ = H₂↑ + 2OH⁻。阳离子交换膜阻止 Cl⁻ 进入阴极室，避免 Cl₂ 与 NaOH 反应。',
    unitOps: ['盐水精制', '离子膜电解槽', '氯气干燥', '氢气处理', '碱液浓缩'],
  },
  {
    id: 'crude', name: '石油分馏', subtitle: '常压精馏塔', formula: '按沸点差异切割原油馏分（物理过程）', tone: '#8E7CC3',
    model: crudeDistillationModel,
    defaults: { furnaceTemp: 360, topTemp: 115, reflux: 2.5, feed: 300 },
    controls: [
      { key: 'furnaceTemp', label: '加热炉出口温度', min: 330, max: 420, step: 2, unit: '°C' },
      { key: 'topTemp', label: '塔顶温度', min: 90, max: 150, step: 2, unit: '°C' },
      { key: 'reflux', label: '回流比', min: 1.5, max: 4.0, step: 0.1, unit: '' },
      { key: 'feed', label: '原油加工量', min: 100, max: 500, step: 10, unit: 't/h' },
    ],
    flowLabels: { feed: '原油', top: '塔顶油气', bottom: '塔底重油', product: '各馏分' },
    principle: '石油分馏利用各组分沸点不同进行物理分离。加热炉温度决定汽化深度，塔顶温度与回流比影响馏分切割与分离清晰度。',
    unitOps: ['加热炉', '常压精馏塔', '侧线汽提', '冷凝冷却', '回流系统'],
  },
  {
    id: 'ester', name: '乙酸乙酯生产', subtitle: '反应精馏耦合', formula: 'CH₃COOH + C₂H₅OH ⇌ CH₃COOC₂H₅ + H₂O', tone: '#E8874A',
    model: ethylAcetateModel,
    defaults: { ratio: 2.0, T: 90, catalyst: 1.0, reflux: 2.0, feed: 8 },
    controls: [
      { key: 'ratio', label: '醇酸摩尔比', min: 1.0, max: 4.0, step: 0.05, unit: '' },
      { key: 'T', label: '反应温度', min: 60, max: 120, step: 1, unit: '°C' },
      { key: 'catalyst', label: '催化剂加量', min: 0.2, max: 2.0, step: 0.05, unit: '%' },
      { key: 'reflux', label: '精馏回流比', min: 1.0, max: 4.0, step: 0.1, unit: '' },
      { key: 'feed', label: '混合进料量', min: 2, max: 15, step: 0.5, unit: 't/h' },
    ],
    flowLabels: { feed: '醇酸混合进料', recycle: '过量乙醇循环', product: '乙酸乙酯', column: '精馏塔' },
    principle: '酯化反应是可逆放热反应。过量乙醇提高乙酸转化率，反应精馏把产物及时移出平衡体系，同时回收未反应原料。',
    unitOps: ['预热器', '固定床反应器', '精馏塔', '分相器', '乙醇回收塔'],
  },
  {
    id: 'urea', name: '化肥生产（尿素）', subtitle: '氨与二氧化碳合成', formula: '2NH₃ + CO₂ ⇌ CO(NH₂)₂ + H₂O', tone: '#1D8A5B',
    model: ureaModel,
    defaults: { co2Feed: 30, ratio: 3.2, P: 18, T: 188 },
    controls: [
      { key: 'co2Feed', label: 'CO₂ 进料量', min: 10, max: 50, step: 1, unit: 't/h' },
      { key: 'ratio', label: '氨碳比 NH₃/CO₂', min: 2.0, max: 4.5, step: 0.1, unit: '' },
      { key: 'P', label: '合成压力', min: 14, max: 24, step: 0.5, unit: 'MPa' },
      { key: 'T', label: '合成塔温度', min: 170, max: 210, step: 1, unit: '°C' },
    ],
    flowLabels: { co2: 'CO₂ 原料', nh3: '液氨', product: '尿素熔融液', recycle: '未反应物循环' },
    principle: '由氨与二氧化碳合成尿素，是化肥工业的核心反应。适当过量氨、较高压力和适宜温度有利于提高 CO₂ 转化率并抑制缩二脲生成。',
    unitOps: ['CO₂ 压缩', '氨泵', '尿素合成塔', '汽提塔', '蒸发造粒'],
  },
];

export const PROCESS_MAP = Object.fromEntries(INDUSTRY_PROCESSES.map((p) => [p.id, p]));
