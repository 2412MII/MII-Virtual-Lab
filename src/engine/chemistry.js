// 基础化学反应规则引擎：支持自由混合、沉淀、气体、颜色、pH、电导率、温度与指示剂。
import { clamp, round } from './physics.js';

// ------------------------ 试剂定义 ------------------------
export const REAGENTS = [
  { id: 'HCl', name: '稀盐酸', formula: 'HCl', icon: 'reagent-acid', color: '#DDECF8', kind: 'acid', dose: 4, volume: 4, ionWeight: 2, note: '强酸，有刺激性气味' },
  { id: 'H2SO4', name: '稀硫酸', formula: 'H2SO4', icon: 'reagent-acid', color: '#DDECF8', kind: 'acid', dose: 4, volume: 4, ionWeight: 3, note: '二元强酸' },
  { id: 'HNO3', name: '稀硝酸', formula: 'HNO3', icon: 'reagent-acid', color: '#E4EEF8', kind: 'acid', dose: 4, volume: 4, ionWeight: 2, note: '强氧化性酸' },
  { id: 'NaOH', name: '氢氧化钠溶液', formula: 'NaOH', icon: 'reagent-base', color: '#DCEBFA', kind: 'base', dose: 4, volume: 4, ionWeight: 2, note: '强碱，有腐蚀性' },
  { id: 'CuSO4', name: '硫酸铜溶液', formula: 'CuSO4', icon: 'reagent-salt', color: '#2E93E6', kind: 'salt', dose: 4, volume: 4, ionWeight: 2.2, note: '蓝色溶液' },
  { id: 'FeCl3', name: '氯化铁溶液', formula: 'FeCl3', icon: 'reagent-salt', color: '#C78827', kind: 'salt', dose: 4, volume: 4, ionWeight: 4, note: '棕黄色溶液' },
  { id: 'AgNO3', name: '硝酸银溶液', formula: 'AgNO3', icon: 'reagent-salt', color: '#E6EEF5', kind: 'salt', dose: 4, volume: 4, ionWeight: 2, note: '见光易分解' },
  { id: 'Na2CO3', name: '碳酸钠溶液', formula: 'Na2CO3', icon: 'reagent-salt', color: '#E3EEF4', kind: 'salt', dose: 4, volume: 4, ionWeight: 3, note: '纯碱，溶液显碱性' },
  { id: 'NaHCO3', name: '碳酸氢钠溶液', formula: 'NaHCO3', icon: 'reagent-salt', color: '#E3EEF4', kind: 'salt', dose: 4, volume: 4, ionWeight: 2, note: '小苏打' },
  { id: 'BaCl2', name: '氯化钡溶液', formula: 'BaCl2', icon: 'reagent-salt', color: '#E6EEF5', kind: 'salt', dose: 4, volume: 4, ionWeight: 3, note: '可溶性钡盐，有毒' },
  { id: 'KI', name: '碘化钾溶液', formula: 'KI', icon: 'reagent-salt', color: '#E6EEF5', kind: 'salt', dose: 4, volume: 4, ionWeight: 2, note: '还原性盐' },
  { id: 'KSCN', name: '硫氰化钾溶液', formula: 'KSCN', icon: 'reagent-salt', color: '#E6EEF5', kind: 'salt', dose: 4, volume: 4, ionWeight: 2, note: '检验 Fe3+' },
  { id: 'CH3COOH', name: '乙酸', formula: 'CH3COOH', icon: 'reagent-organic', color: '#EFF1EC', kind: 'weakAcid', dose: 4, volume: 4, ionWeight: 0.08, note: '弱酸，有刺激性气味' },
  { id: 'C2H5OH', name: '乙醇', formula: 'C2H5OH', icon: 'reagent-organic', color: '#F1F2ED', kind: 'organic', dose: 4, volume: 4, ionWeight: 0.01, note: '易挥发、易燃' },
  { id: 'H2O2', name: '过氧化氢溶液', formula: 'H2O2', icon: 'reagent-acid', color: '#E4F2F6', kind: 'oxidizer', dose: 4, volume: 4, ionWeight: 0.03, note: '3%–10%，遇催化剂分解' },
  { id: 'Zn', name: '锌粒', formula: 'Zn', icon: 'reagent-solid', color: '#A8AFB5', kind: 'solid', dose: 4, volume: 0.3, ionWeight: 0.005, note: '银灰色金属颗粒' },
  { id: 'MnO2', name: '二氧化锰', formula: 'MnO2', icon: 'reagent-solid', color: '#3D3A36', kind: 'catalyst', dose: 4, volume: 0.3, ionWeight: 0.01, note: '黑色粉末，催化剂' },
  { id: 'phenolphthalein', name: '酚酞', formula: '酚酞', icon: 'reagent-indicator', color: '#F4E8F1', kind: 'indicator', dose: 0, volume: 1, ionWeight: 0, note: 'pH 8.2–10.0，无色→粉红' },
  { id: 'methylOrange', name: '甲基橙', formula: '甲基橙', icon: 'reagent-indicator', color: '#F4E2C8', kind: 'indicator', dose: 0, volume: 1, ionWeight: 0, note: 'pH 3.1–4.4，红→橙→黄' },
  { id: 'litmus', name: '石蕊', formula: '石蕊', icon: 'reagent-indicator', color: '#E7E3F2', kind: 'indicator', dose: 0, volume: 1, ionWeight: 0, note: '酸红碱蓝' },
  { id: 'H2O', name: '蒸馏水', formula: 'H2O', icon: 'reagent-base', color: '#EAF3FA', kind: 'water', dose: 0, volume: 10, ionWeight: 0, note: '稀释与溶解' },
];
export const REAGENT_MAP = Object.fromEntries(REAGENTS.map((r) => [r.id, r]));

// ------------------------ 物种元数据 ------------------------
const META = {
  HCl: { ion: 2, color: null }, H2SO4: { ion: 3, color: null }, HNO3: { ion: 2, color: null },
  NaOH: { ion: 2, color: null }, CH3COOH: { ion: 0.08, color: null }, C2H5OH: { ion: 0.01, color: null },
  H2O2: { ion: 0.03, color: null }, H2O: { ion: 0, color: null },
  CuSO4: { ion: 2.2, color: '#2E93E6', tint: 1.15 }, CuCl2: { ion: 2.6, color: '#2C9CC4', tint: 0.95 }, 'Cu(NO3)2': { ion: 2.6, color: '#2E93E6', tint: 1.1 },
  FeCl3: { ion: 4, color: '#C4862A', tint: 1.05 }, 'Fe(NO3)3': { ion: 4, color: '#C4862A', tint: 1.05 }, FeCl2: { ion: 3, color: '#8BC0A0', tint: 0.75 },
  I2: { ion: 0.05, color: '#9C672B', tint: 2.6 }, 'Fe(SCN)3': { ion: 0.8, color: '#B0141D', tint: 9 },
  NaCl: { ion: 2 }, KCl: { ion: 2 }, NaNO3: { ion: 2 }, KNO3: { ion: 2 }, Na2SO4: { ion: 3 }, K2SO4: { ion: 3 }, ZnSO4: { ion: 2.4 }, ZnCl2: { ion: 3 }, 'Zn(NO3)2': { ion: 3 },
  Na2CO3: { ion: 3 }, NaHCO3: { ion: 2 }, AgNO3: { ion: 2 }, BaCl2: { ion: 3 }, KI: { ion: 2 }, KSCN: { ion: 2 },
  CH3COONa: { ion: 1.8 }, 'Ba(NO3)2': { ion: 3 }, Cu: { ion: 0 }, Ag: { ion: 0 },
};
export const SOLIDS = {
  AgCl: { name: '氯化银', color: '#F1EEE2', desc: '白色沉淀，不溶于稀酸' },
  BaSO4: { name: '硫酸钡', color: '#F3F0E6', desc: '白色沉淀，不溶于稀酸' },
  'Cu(OH)2': { name: '氢氧化铜', color: '#3D97E2', desc: '蓝色絮状沉淀' },
  'Fe(OH)3': { name: '氢氧化铁', color: '#A6532A', desc: '红褐色沉淀' },
  BaCO3: { name: '碳酸钡', color: '#EFEADB', desc: '白色沉淀，溶于酸并放出 CO2' },
  AgI: { name: '碘化银', color: '#E6C84A', desc: '黄色沉淀' },
  Ag2CO3: { name: '碳酸银', color: '#E8DFA9', desc: '淡黄色沉淀，溶于酸' },
  Cu: { name: '铜', color: '#C2744B', desc: '红色固体析出' },
  Ag: { name: '银', color: '#C9CDD2', desc: '银白色固体析出' },
  Zn: { name: '锌', color: '#A8AFB5', desc: '剩余的银灰色锌粒' },
  MnO2: { name: '二氧化锰', color: '#3D3A36', desc: '黑色粉末催化剂' },
};
const PPT_FORMULAS = ['AgCl', 'BaSO4', 'Cu(OH)2', 'Fe(OH)3', 'BaCO3', 'AgI', 'Ag2CO3', 'Cu', 'Ag'];

// ------------------------ 反应规则（按优先级排列） ------------------------
const rule = (id, cls, equation, reactants, products = {}, extra = {}) => ({ id, cls, equation, reactants, products, ...extra });
export const REACTION_RULES = [
  // 1. 中和反应
  rule('neutralize-hcl', '中和反应', 'HCl + NaOH = NaCl + H2O', { HCl: 1, NaOH: 1 }, { NaCl: 1 }, { heat: 1.2, note: '强酸与强碱中和，放热' }),
  rule('neutralize-h2so4', '中和反应', 'H2SO4 + 2NaOH = Na2SO4 + 2H2O', { H2SO4: 1, NaOH: 2 }, { Na2SO4: 1 }, { heat: 2.1, note: '二元酸中和，放热更明显' }),
  rule('neutralize-hno3', '中和反应', 'HNO3 + NaOH = NaNO3 + H2O', { HNO3: 1, NaOH: 1 }, { NaNO3: 1 }, { heat: 1.2, note: '强酸与强碱中和' }),
  rule('neutralize-acetic', '中和反应', 'CH3COOH + NaOH = CH3COONa + H2O', { CH3COOH: 1, NaOH: 1 }, { CH3COONa: 1 }, { heat: 1.0, note: '弱酸中和，放热略少' }),
  // 2. 沉淀反应
  rule('agcl', '沉淀反应', 'HCl + AgNO3 = AgCl↓ + HNO3', { HCl: 1, AgNO3: 1 }, { AgCl: 1, HNO3: 1 }, { heat: 0.15, note: '生成白色 AgCl 沉淀' }),
  rule('baso4', '沉淀反应', 'H2SO4 + BaCl2 = BaSO4↓ + 2HCl', { H2SO4: 1, BaCl2: 1 }, { BaSO4: 1, HCl: 2 }, { heat: 0.2, note: '生成白色 BaSO4 沉淀' }),
  rule('cuoh2', '沉淀反应', 'CuSO4 + 2NaOH = Cu(OH)2↓ + Na2SO4', { CuSO4: 1, NaOH: 2 }, { 'Cu(OH)2': 1, Na2SO4: 1 }, { heat: 0.15, note: '生成蓝色 Cu(OH)2 沉淀' }),
  rule('feoh3', '沉淀反应', 'FeCl3 + 3NaOH = Fe(OH)3↓ + 3NaCl', { FeCl3: 1, NaOH: 3 }, { 'Fe(OH)3': 1, NaCl: 3 }, { heat: 0.15, note: '生成红褐色 Fe(OH)3 沉淀' }),
  rule('baco3', '沉淀反应', 'Na2CO3 + BaCl2 = BaCO3↓ + 2NaCl', { Na2CO3: 1, BaCl2: 1 }, { BaCO3: 1, NaCl: 2 }, { heat: 0.1, note: '生成白色 BaCO3 沉淀' }),
  rule('agi', '沉淀反应', 'KI + AgNO3 = AgI↓ + KNO3', { KI: 1, AgNO3: 1 }, { AgI: 1, KNO3: 1 }, { heat: 0.1, note: '生成黄色 AgI 沉淀' }),
  rule('ag2co3', '沉淀反应', 'Na2CO3 + 2AgNO3 = Ag2CO3↓ + 2NaNO3', { Na2CO3: 1, AgNO3: 2 }, { Ag2CO3: 1, NaNO3: 2 }, { heat: 0.1, note: '生成淡黄色 Ag2CO3 沉淀' }),
  rule('cu-baso4', '沉淀反应', 'CuSO4 + BaCl2 = BaSO4↓ + CuCl2', { CuSO4: 1, BaCl2: 1 }, { BaSO4: 1, CuCl2: 1 }, { heat: 0.15, note: '白色沉淀，溶液由蓝色变为蓝绿色' }),
  // 3. 碳酸盐与酸（气体）
  rule('co2-hcl', '气体生成', 'Na2CO3 + 2HCl = 2NaCl + H2O + CO2↑', { Na2CO3: 1, HCl: 2 }, { NaCl: 2 }, { gas: { formula: 'CO2', name: '二氧化碳' }, heat: 0.45, note: '产生大量无色气泡' }),
  rule('co2-h2so4', '气体生成', 'Na2CO3 + H2SO4 = Na2SO4 + H2O + CO2↑', { Na2CO3: 1, H2SO4: 1 }, { Na2SO4: 1 }, { gas: { formula: 'CO2', name: '二氧化碳' }, heat: 0.45, note: '产生大量无色气泡' }),
  rule('co2-hno3', '气体生成', 'Na2CO3 + 2HNO3 = 2NaNO3 + H2O + CO2↑', { Na2CO3: 1, HNO3: 2 }, { NaNO3: 2 }, { gas: { formula: 'CO2', name: '二氧化碳' }, heat: 0.45, note: '产生大量无色气泡' }),
  rule('co2-nahco3-hcl', '气体生成', 'NaHCO3 + HCl = NaCl + H2O + CO2↑', { NaHCO3: 1, HCl: 1 }, { NaCl: 1 }, { gas: { formula: 'CO2', name: '二氧化碳' }, heat: 0.35, note: '迅速产生无色气泡' }),
  rule('co2-nahco3-h2so4', '气体生成', '2NaHCO3 + H2SO4 = Na2SO4 + 2H2O + 2CO2↑', { NaHCO3: 2, H2SO4: 1 }, { Na2SO4: 1 }, { gas: { formula: 'CO2', name: '二氧化碳' }, heat: 0.5, note: '迅速产生无色气泡' }),
  rule('co2-nahco3-hno3', '气体生成', 'NaHCO3 + HNO3 = NaNO3 + H2O + CO2↑', { NaHCO3: 1, HNO3: 1 }, { NaNO3: 1 }, { gas: { formula: 'CO2', name: '二氧化碳' }, heat: 0.35, note: '迅速产生无色气泡' }),
  rule('co2-acetic-na2co3', '气体生成', 'Na2CO3 + 2CH3COOH = 2CH3COONa + H2O + CO2↑', { Na2CO3: 1, CH3COOH: 2 }, { CH3COONa: 2 }, { gas: { formula: 'CO2', name: '二氧化碳' }, heat: 0.3, note: '弱酸与碳酸盐反应，气泡较慢' }),
  rule('co2-acetic-nahco3', '气体生成', 'NaHCO3 + CH3COOH = CH3COONa + H2O + CO2↑', { NaHCO3: 1, CH3COOH: 1 }, { CH3COONa: 1 }, { gas: { formula: 'CO2', name: '二氧化碳' }, heat: 0.3, note: '产生无色气泡' }),
  // 4. 酸溶解沉淀
  rule('dissolve-cuoh2-hcl', '沉淀溶解', 'Cu(OH)2 + 2HCl = CuCl2 + 2H2O', { 'Cu(OH)2': 1, HCl: 2 }, { CuCl2: 1 }, { heat: 0.8, note: '蓝色沉淀溶解，溶液变蓝绿色' }),
  rule('dissolve-cuoh2-h2so4', '沉淀溶解', 'Cu(OH)2 + H2SO4 = CuSO4 + 2H2O', { 'Cu(OH)2': 1, H2SO4: 1 }, { CuSO4: 1 }, { heat: 0.8, note: '蓝色沉淀溶解，溶液变蓝' }),
  rule('dissolve-cuoh2-hno3', '沉淀溶解', 'Cu(OH)2 + 2HNO3 = Cu(NO3)2 + 2H2O', { 'Cu(OH)2': 1, HNO3: 2 }, { 'Cu(NO3)2': 1 }, { heat: 0.8, note: '蓝色沉淀溶解' }),
  rule('dissolve-feoh3-hcl', '沉淀溶解', 'Fe(OH)3 + 3HCl = FeCl3 + 3H2O', { 'Fe(OH)3': 1, HCl: 3 }, { FeCl3: 1 }, { heat: 0.9, note: '红褐色沉淀溶解，溶液变棕黄' }),
  rule('dissolve-feoh3-hno3', '沉淀溶解', 'Fe(OH)3 + 3HNO3 = Fe(NO3)3 + 3H2O', { 'Fe(OH)3': 1, HNO3: 3 }, { 'Fe(NO3)3': 1 }, { heat: 0.9, note: '红褐色沉淀溶解' }),
  rule('dissolve-baco3-hcl', '沉淀溶解', 'BaCO3 + 2HCl = BaCl2 + H2O + CO2↑', { BaCO3: 1, HCl: 2 }, { BaCl2: 1 }, { gas: { formula: 'CO2', name: '二氧化碳' }, heat: 0.4, note: '白色沉淀溶解并放出气泡' }),
  rule('dissolve-baco3-hno3', '沉淀溶解', 'BaCO3 + 2HNO3 = Ba(NO3)2 + H2O + CO2↑', { BaCO3: 1, HNO3: 2 }, { 'Ba(NO3)2': 1 }, { gas: { formula: 'CO2', name: '二氧化碳' }, heat: 0.4, note: '白色沉淀溶解并放出气泡' }),
  rule('dissolve-baco3-h2so4', '沉淀溶解', 'BaCO3 + H2SO4 = BaSO4↓ + H2O + CO2↑', { BaCO3: 1, H2SO4: 1 }, { BaSO4: 1 }, { gas: { formula: 'CO2', name: '二氧化碳' }, heat: 0.3, note: '白色沉淀转化为更难溶的 BaSO4，并放出气泡' }),
  rule('dissolve-ag2co3-hcl', '沉淀溶解', 'Ag2CO3 + 2HCl = 2AgCl↓ + H2O + CO2↑', { Ag2CO3: 1, HCl: 2 }, { AgCl: 2 }, { gas: { formula: 'CO2', name: '二氧化碳' }, heat: 0.3, note: '沉淀转化为白色 AgCl，并放出气泡' }),
  rule('dissolve-ag2co3-hno3', '沉淀溶解', 'Ag2CO3 + 2HNO3 = 2AgNO3 + H2O + CO2↑', { Ag2CO3: 1, HNO3: 2 }, { AgNO3: 2 }, { gas: { formula: 'CO2', name: '二氧化碳' }, heat: 0.35, note: '沉淀溶解并放出气泡' }),
  // 5. 配位显色
  rule('fescn', '配位显色', 'FeCl3 + 3KSCN = Fe(SCN)3 + 3KCl', { FeCl3: 1, KSCN: 3 }, { 'Fe(SCN)3': 1, KCl: 3 }, { heat: 0.1, note: '溶液立即变为血红色' }),
  // 6. 氧化还原与置换
  rule('zn-cuso4', '置换反应', 'CuSO4 + Zn = ZnSO4 + Cu', { CuSO4: 1, Zn: 1 }, { ZnSO4: 1, Cu: 1 }, { heat: 1.0, note: '锌粒表面析出红色铜，蓝色逐渐变浅' }),
  rule('zn-agno3', '置换反应', '2AgNO3 + Zn = Zn(NO3)2 + 2Ag', { AgNO3: 2, Zn: 1 }, { 'Zn(NO3)2': 1, Ag: 2 }, { heat: 0.8, note: '锌表面析出银白色银，溶液颜色变浅' }),
  rule('h2-zn-hcl', '气体生成', 'Zn + 2HCl = ZnCl2 + H2↑', { Zn: 1, HCl: 2 }, { ZnCl2: 1 }, { gas: { formula: 'H2', name: '氢气' }, heat: 0.6, note: '锌粒表面产生无色气泡（H2）' }),
  rule('h2-zn-h2so4', '气体生成', 'Zn + H2SO4 = ZnSO4 + H2↑', { Zn: 1, H2SO4: 1 }, { ZnSO4: 1 }, { gas: { formula: 'H2', name: '氢气' }, heat: 0.6, note: '锌粒表面产生无色气泡（H2）' }),
  rule('i2-ki-h2o2', '氧化还原', '2KI + H2O2 + H2SO4 = I2 + K2SO4 + 2H2O', { KI: 2, H2O2: 1, H2SO4: 1 }, { I2: 1, K2SO4: 1 }, { heat: 0.5, note: '无色溶液变为棕黄色（生成 I2）' }),
  rule('o2-h2o2', '分解反应', '2H2O2 --MnO2--> 2H2O + O2↑', { H2O2: 2 }, {}, { catalysts: { MnO2: 1 }, gas: { formula: 'O2', name: '氧气' }, heat: 0.4, note: '黑色 MnO2 催化下迅速产生大量气泡（O2）' }),
];

// ------------------------ 颜色工具 ------------------------
const hexToRgb = (hex) => { const h = hex.replace('#', ''); return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)); };
const rgbToHex = ([r, g, b]) => `#${[r, g, b].map((x) => Math.round(clamp(x, 0, 255)).toString(16).padStart(2, '0')).join('')}`;
const mixRgb = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

// ------------------------ 初始混合物 ------------------------
export function createMixture() {
  return { volume: 20, amounts: {}, indicators: {}, gasTotal: {}, temp: 25, events: [], step: 0, lastReagent: null, initialTemp: 25 };
}

// ------------------------ 反应执行 ------------------------
function fireRules(state) {
  const amounts = { ...state.amounts };
  const gasTotal = { ...state.gasTotal };
  const events = [];
  let temp = state.temp;
  let guard = 0;
  const RULE_EPS = 1e-6;
  while (guard < 80) {
    guard += 1;
    let fired = false;
    for (const r of REACTION_RULES) {
      const catsOk = !r.catalysts || Object.entries(r.catalysts).every(([k, v]) => (amounts[k] || 0) >= v - RULE_EPS);
      if (!catsOk) continue;
      const reactantsOk = Object.entries(r.reactants).every(([k, v]) => (amounts[k] || 0) >= v - RULE_EPS);
      if (!reactantsOk) continue;
      let extent = Infinity;
      for (const [k, v] of Object.entries(r.reactants)) extent = Math.min(extent, (amounts[k] || 0) / v);
      if (!(extent > RULE_EPS)) continue;
      for (const [k, v] of Object.entries(r.reactants)) {
        amounts[k] = Math.max(0, (amounts[k] || 0) - extent * v);
        if (amounts[k] < 1e-9) delete amounts[k];
      }
      for (const [k, v] of Object.entries(r.products || {})) {
        amounts[k] = (amounts[k] || 0) + extent * v;
      }
      let gas = null;
      if (r.gas) {
        gas = { formula: r.gas.formula, name: r.gas.name, mL: extent * 22.4 };
        gasTotal[r.gas.formula] = (gasTotal[r.gas.formula] || 0) + gas.mL;
      }
      const ppts = Object.entries(r.products || {}).filter(([k]) => SOLIDS[k]).map(([k, v]) => ({ formula: k, name: SOLIDS[k].name, color: SOLIDS[k].color, amount: extent * v }));
      const deltaT = extent * (r.heat || 0);
      temp = Math.min(98, temp + deltaT);
      events.push({
        ruleId: r.id, cls: r.cls, equation: r.equation, note: r.note || '', extent: round(extent, 3),
        gas, precipitates: ppts, deltaT: round(deltaT, 2), products: r.products,
      });
      fired = true;
      break; // 重新从最高优先级规则扫描
    }
    if (!fired) break;
  }
  return { amounts, gasTotal, temp, events };
}

function computePH(amounts, volume) {
  const V = Math.max(volume, 1);
  const acid = (amounts.HCl || 0) + 2 * (amounts.H2SO4 || 0) + (amounts.HNO3 || 0);
  const base = (amounts.NaOH || 0);
  if (base - acid > 1e-7) {
    const c = (base - acid) / V;
    return clamp(14 + Math.log10(c), 0.3, 13.8);
  }
  if (acid - base > 1e-7) {
    const c = (acid - base) / V;
    return clamp(-Math.log10(c), 0.3, 13.8);
  }
  const acetic = (amounts.CH3COOH || 0);
  const carbonate = (amounts.Na2CO3 || 0);
  const bicarb = (amounts.NaHCO3 || 0);
  if (acetic > 1e-7 && carbonate <= 1e-7 && bicarb <= 1e-7) {
    const c = acetic / V;
    return clamp(-Math.log10(Math.sqrt(1.8e-5 * c)), 0.5, 7);
  }
  if (carbonate > 1e-7 && acetic <= 1e-7) {
    const c = carbonate / V;
    const oh = Math.sqrt(1.8e-4 * c);
    return clamp(14 + Math.log10(oh), 7, 13.5);
  }
  if (bicarb > 1e-7) return 8.34;
  return 7.0;
}

function computeColor(amounts, indicators, ph) {
  let r = 234; let g = 243; let b = 250; let waterWeight = 9;
  const acc = [0, 0, 0];
  Object.entries(amounts).forEach(([sp, amt]) => {
    const info = META[sp];
    if (!info?.color || amt <= 1e-7) return;
    const w = amt * (info.tint || 1) * 2.2;
    const c = hexToRgb(info.color);
    acc[0] += c[0] * w; acc[1] += c[1] * w; acc[2] += c[2] * w; waterWeight += w;
  });
  // 沉淀/悬浮固体对液体颜色的轻微贡献
  PPT_FORMULAS.forEach((sp) => {
    const amt = amounts[sp] || 0;
    if (amt <= 1e-7) return;
    const w = amt * 0.55; const c = hexToRgb(SOLIDS[sp].color);
    acc[0] += c[0] * w; acc[1] += c[1] * w; acc[2] += c[2] * w; waterWeight += w;
  });
  const base = mixRgb([r, g, b], [acc[0] / Math.max(waterWeight - 9, 1e-6), acc[1] / Math.max(waterWeight - 9, 1e-6), acc[2] / Math.max(waterWeight - 9, 1e-6)], Math.min(1, (waterWeight - 9) / waterWeight));
  let rgb = base;
  if (indicators.phenolphthalein && ph >= 8.2) {
    const t = clamp(0.45 + (ph - 8.2) * 0.12, 0.45, 0.86);
    rgb = mixRgb(rgb, hexToRgb('#E4478A'), t);
  }
  if (indicators.methylOrange) {
    if (ph <= 3.1) rgb = mixRgb(rgb, hexToRgb('#D9483B'), 0.85);
    else if (ph >= 4.4) rgb = mixRgb(rgb, hexToRgb('#EDB43C'), 0.82);
    else { const t = (ph - 3.1) / 1.3; rgb = mixRgb(mixRgb(rgb, hexToRgb('#D9483B'), 0.85), hexToRgb('#EDB43C'), t); }
  }
  if (indicators.litmus) {
    if (ph <= 5) rgb = mixRgb(rgb, hexToRgb('#D65A52'), 0.68);
    else if (ph >= 8) rgb = mixRgb(rgb, hexToRgb('#3E6FD8'), 0.68);
    else rgb = mixRgb(rgb, hexToRgb('#8A6DB8'), 0.4);
  }
  return rgbToHex(rgb);
}

function describeSolution(amounts, indicators, ph, precipitates) {
  const dominant = Object.entries(amounts)
    .filter(([sp, amt]) => META[sp]?.color && amt > 1e-6)
    .sort((a, b) => (b[1] * (META[b[0]].tint || 1)) - (a[1] * (META[a[0]].tint || 1)))[0];
  let colorName = '无色';
  if (dominant) {
    const sp = dominant[0];
    colorName = sp === 'CuSO4' || sp === 'Cu(NO3)2' ? '蓝色' : sp === 'CuCl2' ? '蓝绿色' : sp === 'FeCl3' || sp === 'Fe(NO3)3' ? '棕黄色' : sp === 'FeCl2' ? '浅绿色' : sp === 'I2' ? '棕黄色' : sp === 'Fe(SCN)3' ? '血红色' : '有色';
  }
  if (indicators.phenolphthalein && ph >= 8.2) colorName = '粉红色';
  if (indicators.methylOrange) colorName = ph <= 3.1 ? '红色' : ph >= 4.4 ? '黄色' : '橙色';
  if (indicators.litmus) colorName = ph <= 5 ? '红色' : ph >= 8 ? '蓝色' : '紫色';
  let tail = '';
  if (precipitates.length) tail += `，有${precipitates.map((p) => `${p.name}${p.colorName || ''}`).join('、')}`;
  return `${colorName}溶液${tail}`;
}

export function getMixtureSummary(state) {
  const amounts = state.amounts;
  const ph = computePH(amounts, state.volume);
  const color = computeColor(amounts, state.indicators, ph);
  const precipitates = PPT_FORMULAS
    .filter((sp) => (amounts[sp] || 0) > 1e-5)
    .map((sp) => ({ formula: sp, name: SOLIDS[sp].name, color: SOLIDS[sp].color, amount: round(amounts[sp], 3), desc: SOLIDS[sp].desc }));
  const residues = ['Zn', 'MnO2'].filter((sp) => (amounts[sp] || 0) > 1e-5).map((sp) => ({ formula: sp, name: SOLIDS[sp].name, color: SOLIDS[sp].color, amount: round(amounts[sp], 2) }));
  const gases = Object.entries(state.gasTotal || {}).filter(([, v]) => v > 0.01).map(([formula, mL]) => ({ formula, name: formula === 'CO2' ? '二氧化碳' : formula === 'H2' ? '氢气' : formula === 'O2' ? '氧气' : formula, mL: round(mL, 1) }));
  const ionSum = Object.entries(amounts).reduce((s, [sp, amt]) => s + amt * (META[sp]?.ion ?? 0.05), 0);
  const conductivity = round(0.05 + (45 * ionSum) / Math.max(state.volume, 1), 2);
  const colorName = describeSolution(amounts, state.indicators, ph, []);
  return { ph: round(ph, 2), color, colorName, precipitates, residues, gases, conductivity, temperature: round(state.temp, 1), volume: round(state.volume, 1), hasGas: gases.length > 0, summary: describeSolution(amounts, state.indicators, ph, precipitates) };
}

// ------------------------ 对外：加入试剂 ------------------------
export function addReagent(state, reagentId) {
  const r = REAGENT_MAP[reagentId];
  if (!r) return state;
  const base = { ...state, amounts: { ...state.amounts }, indicators: { ...state.indicators }, gasTotal: { ...state.gasTotal } };
  if (r.kind === 'indicator') {
    base.indicators[reagentId] = true;
    base.volume += r.volume;
    base.lastReagent = r.id;
    base.step += 1;
    base.events = [];
    return base;
  }
  if (r.kind === 'water') {
    base.volume += r.volume;
    base.lastReagent = r.id;
    base.step += 1;
    base.events = [];
    return base;
  }
  base.amounts[reagentId] = (base.amounts[reagentId] || 0) + r.dose;
  base.volume += r.volume;
  base.lastReagent = r.id;
  const fired = fireRules(base);
  base.amounts = fired.amounts;
  base.gasTotal = fired.gasTotal;
  base.temp = fired.temp;
  base.events = fired.events;
  base.step += 1;
  return base;
}

// ------------------------ 滴定模型 ------------------------
export function titrationPH({ ca = 0.1, va = 20, cb = 0.1, vb = 0 }) {
  const nAcid = ca * va;
  const nBase = cb * vb;
  const V = va + vb;
  const diff = (nBase - nAcid) / V; // mol/L
  const Kw = 1e-14;
  if (Math.abs(diff) < 1e-9) return 7;
  if (diff > 0) {
    // 强碱过量，考虑水的电离
    const oh = (diff + Math.sqrt(diff * diff + 4 * Kw)) / 2;
    return clamp(14 + Math.log10(oh), 0.5, 13.5);
  }
  const h = (-diff + Math.sqrt(diff * diff + 4 * Kw)) / 2;
  return clamp(-Math.log10(h), 0.5, 13.5);
}
export function titrationCurve({ ca = 0.1, va = 20, cb = 0.1, maxVB = 40, points = 160 }) {
  const eq = (ca * va) / cb;
  const out = [];
  for (let i = 0; i <= points; i += 1) {
    const vb = (maxVB * i) / points;
    out.push({ vb, ph: titrationPH({ ca, va, cb, vb }) });
  }
  return { curve: out, eqVolume: eq };
}
export const indicatorColorForPH = (indicator, ph) => {
  if (indicator === 'phenolphthalein') return ph >= 8.2 ? '#E4478A' : '#EAF3FA';
  if (indicator === 'methylOrange') return ph <= 3.1 ? '#D9483B' : ph >= 4.4 ? '#EDB43C' : '#E88B3C';
  return '#EAF3FA';
};

// ------------------------ 乙酸乙酯制备模型 ------------------------
export function esterificationModel({ ethanolML = 8, aceticML = 6, sulfuricML = 2, temp = 115 }) {
  const nE = (ethanolML * 0.789) / 46.07;
  const nA = (aceticML * 1.05) / 60.05;
  const limiting = Math.min(nE, nA);
  const excess = Math.max(nE, nA);
  const K = 4.0;
  // K = x^2 / ((nA - x)(nE - x))
  let lo = 0; let hi = limiting; let xEq = 0;
  for (let i = 0; i < 60; i += 1) {
    const mid = (lo + hi) / 2;
    const q = (mid * mid) / Math.max((nE - mid) * (nA - mid), 1e-12);
    if (q < K) lo = mid; else hi = mid;
  }
  xEq = (lo + hi) / 2;
  const eqConversion = limiting > 0 ? xEq / limiting : 0;
  const thermal = clamp((temp - 55) / 55, 0.05, 1) * (temp > 132 ? clamp(1 - (temp - 132) / 60, 0.72, 1) : 1);
  const catalyst = 0.5 + 0.5 * Math.min(1, sulfuricML / 2);
  const approach = clamp(thermal * catalyst + 0.12, 0.15, 0.97);
  const xActual = xEq * approach;
  const esterML = (xActual * 88.11) / 0.9;
  const remainingAcid = nA - xActual;
  const theoreticalMaxML = (xEq * 88.11) / 0.9;
  return { nE, nA, limiting, eqConversion, eqConversionPct: eqConversion * 100, approach, conversionPct: (xActual / Math.max(limiting, 1e-9)) * 100, esterML, theoreticalMaxML, yieldPct: eqConversion > 0 ? (xActual / xEq) * 100 : 0, remainingAcid, tempCond: temp > 118 ? '温度偏高，副反应增多' : temp < 70 ? '温度偏低，反应速率慢' : '温度适宜，速率与平衡兼顾' };
}

// ------------------------ 溶液配制模型 ------------------------
export const SOLUTES = {
  NaCl: { name: '氯化钠', formula: 'NaCl', molarMass: 58.44, note: '基准物质，直接称量' },
  NaOH: { name: '氢氧化钠', formula: 'NaOH', molarMass: 40.0, note: '易潮解，需在烧杯中快速称量' },
  CuSO4_5H2O: { name: '胆矾', formula: 'CuSO4·5H2O', molarMass: 250.0, note: '蓝色晶体，含结晶水' },
  Na2CO3: { name: '碳酸钠', formula: 'Na2CO3', molarMass: 106.0, note: '注意与十水碳酸钠区分' },
};
export function solutionPrep({ solute = 'NaCl', volumeML = 250, concentration = 0.5 }) {
  const s = SOLUTES[solute];
  const n = (concentration * volumeML) / 1000;
  return { solute: s, n, mass: n * s.molarMass, volumeML, concentration };
}
