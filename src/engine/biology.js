// 生物引擎：显微成像、质壁分离、酶活性、光合/呼吸、DNA 提取、PCR 电泳与微生物生长计数。
import { clamp, round } from './physics.js';

// ---------------- 显微镜 ----------------
export const SPECIMENS = {
  onion: { id: 'onion', name: '洋葱鳞片叶内表皮', cellSize: [180, 70], stain: '碘液染色', structures: ['细胞壁', '细胞核', '细胞质', '液泡'], note: '长方形细胞排列紧密，细胞核被染成深色。' },
  oral: { id: 'oral', name: '人口腔上皮细胞', cellSize: [62, 48], stain: '生理盐水+甲基绿吡罗红', structures: ['细胞膜', '细胞核', '细胞质'], note: '形状不规则，无细胞壁，细胞核位于中央。' },
  spirogyra: { id: 'spirogyra', name: '水绵', cellSize: [320, 42], stain: '清水装片', structures: ['细胞壁', '带状叶绿体', '细胞核', '液泡'], note: '丝状体，带状叶绿体呈螺旋状分布。' },
  blood: { id: 'blood', name: '人血涂片', cellSize: [8, 8], stain: '瑞氏染液', structures: ['红细胞', '白细胞', '血小板'], note: '红细胞呈两面凹圆饼状，数量最多；白细胞有细胞核。' },
};

export function microscopeState({ specimen = 'onion', objective = 10, coarse = 0, fine = 0, brightness = 70 }) {
  const sp = SPECIMENS[specimen];
  const eyepiece = 10;
  const total = eyepiece * objective;
  const fieldMm = 18 / total; // 视场数 18 mm
  const fieldUm = fieldMm * 1000;
  const quality = Math.exp(-((coarse / 24) ** 2) - ((fine / 11) ** 2));
  const blurPx = (1 - quality) * 7;
  const [w, h] = sp.cellSize;
  const visibleCells = Math.max(1, Math.round(((fieldUm * fieldUm * 0.5) / (w * h)) * 1.0));
  return { sp, total, fieldUm, quality, blurPx, visibleCells, eyepiece, fieldMm, brightness, dim: brightness < 28, focusLabel: quality > 0.88 ? '清晰' : quality > 0.55 ? '略模糊' : '模糊，请调焦' };
}

// ---------------- 质壁分离与复原 ----------------
export function plasmolysisTarget({ concentration = 0, solution = 'sucrose' }) {
  if (solution === 'water' || concentration <= 0.05) return 1.02;
  const c = clamp(concentration, 0, 1.2);
  return clamp(1 - 0.55 * Math.max(0, c - 0.25) / 0.95, 0.45, 1);
}
export function plasmolysisStep(v, params, dt) {
  const target = plasmolysisTarget(params);
  const k = params.solution === 'water' ? 0.55 : 0.7;
  const next = v + (target - v) * (1 - Math.exp(-k * dt));
  const separation = clamp((1 - next) / 0.55, 0, 1) * 100;
  let status;
  if (params.solution === 'water') status = next < 0.97 ? '吸水复原中' : '吸水饱和，细胞恢复正常';
  else if (params.concentration <= 0.22) status = '低渗溶液，细胞吸水';
  else if (params.concentration <= 0.34) status = '等渗附近，水分进出平衡';
  else status = next > 0.94 ? '开始失水，质壁分离准备' : Math.abs(next - target) < 0.015 ? '质壁分离达到动态平衡' : '失水收缩，质壁分离中';
  const flux = (target - next) * 18; // 相对失水/吸水速率
  return { v: next, target, separation, status, flux };
}

// ---------------- 酶活性 ----------------
export function enzymeModel({ catalyst = 'enzyme', temp = 37, ph = 7, substrate = 6 }) {
  const fTempEnz = temp <= 37
    ? Math.exp(-(((temp - 37) / 13) ** 2))
    : Math.exp(-(((temp - 37) / 9) ** 2)) * clamp(1 - (temp - 45) / 24, 0, 1);
  const fPhEnz = Math.exp(-(((ph - 7) / 1.45) ** 2));
  const fSub = substrate / (substrate + 1.8);
  let rel; let rate; let label; let note;
  if (catalyst === 'enzyme') {
    rel = clamp(fTempEnz * fPhEnz, 0, 1);
    rate = 1.0 * rel * fSub;
    label = rel > 0.85 ? '接近最适条件' : rel > 0.4 ? '活性受抑' : temp > 55 ? '高温使酶变性失活' : ph < 4.5 ? '强酸使酶变性失活' : ph > 9.5 ? '强碱使酶变性失活' : '活性很低';
    note = '过氧化氢酶：最适温度约 37 °C、最适 pH 约 7；高温、强酸、强碱会破坏空间结构而失活。';
  } else if (catalyst === 'fecl3') {
    const t = 0.62 + 0.38 * clamp((temp - 15) / 40, 0, 1);
    const p = 0.55 + 0.45 * Math.exp(-(((ph - 7) / 4.2) ** 2));
    rel = clamp(t * p, 0, 1);
    rate = 0.25 * rel * fSub;
    label = temp > 55 ? '无机催化仍有效' : '无机催化剂催化';
    note = 'FeCl3 作为无机催化剂，催化效率低于过氧化氢酶，但受温度、pH 影响较小。';
  } else {
    rel = 0;
    rate = 0.012 * fSub * (1 + (temp - 25) / 120);
    label = '无催化剂，自然分解很慢';
    note = '不加催化剂时 H2O2 也会缓慢分解，但速率远低于酶催化。';
  }
  const o2Rate = rate * 12; // mL/s 简化显示
  return { rel, rate, o2Rate, fSub, fTempEnz, fPhEnz, label, note, catalyticType: catalyst === 'enzyme' ? '酶催化' : catalyst === 'fecl3' ? '无机催化' : '无催化' };
}

// ---------------- 光合作用与呼吸作用 ----------------
export function photosynthesisModel({ light = 60, co2 = 600, temp = 28 }) {
  const fLight = light / (light + 25);
  const fCo2 = co2 / (co2 + 360);
  const fTemp = Math.exp(-(((temp - 28) / 11) ** 2));
  const Pm = 30; // µmol·m⁻²·s⁻¹
  const gross = Pm * fLight * fCo2 * fTemp;
  const respiration = 3.2 * Math.pow(1.065, temp - 25);
  const net = gross - respiration;
  let status; let exchange;
  if (net > 0.25) { status = '光合作用大于呼吸作用'; exchange = '吸收 CO₂，释放 O₂'; }
  else if (net < -0.25) { status = '呼吸作用大于光合作用'; exchange = '吸收 O₂，释放 CO₂'; }
  else { status = '光合与呼吸速率相等（补偿点）'; exchange = '表观光合速率为 0'; }
  return { gross, respiration, net, fLight, fCo2, fTemp, status, exchange };
}
export function netLightCurve(co2 = 600, temp = 28) {
  return Array.from({ length: 21 }, (_, i) => {
    const light = i * 5;
    const m = photosynthesisModel({ light, co2, temp });
    return { light, net: m.net, gross: m.gross, resp: m.respiration };
  });
}

// ---------------- DNA 粗提取 ----------------
export function dnaExtractModel({ nacl = 1.2, alcohol = 20, temp = 8 }) {
  const fNacl = Math.exp(-(((nacl - 1.2) / 0.55) ** 2));
  const fAlcohol = clamp((alcohol - 3) / 17, 0, 1);
  const fTemp = clamp(1 - (temp - 4) / 48, 0.22, 1);
  const yieldMg = 1.4 * fNacl * fAlcohol * fTemp;
  const purity = clamp(55 + 40 * fNacl * fTemp, 0, 96);
  return {
    yieldMg, purity, fNacl, fAlcohol, fTemp,
    fibers: alcohol >= 10 && yieldMg > 0.25,
    status: alcohol < 8 ? '冷酒精不足，DNA 未充分析出' : fTemp < 0.4 ? '温度偏高，DNA 溶解度增大' : fNacl < 0.35 ? 'NaCl 浓度过低，DNA 溶解不充分' : yieldMg > 0.8 ? 'DNA 丝状物析出明显' : '有少量 DNA 丝状物析出',
    note: 'DNA 不溶于冷酒精而溶于 2 mol/L NaCl 溶液；低温降低溶解度，析出白色丝状 DNA。',
  };
}

// ---------------- PCR 与电泳 ----------------
export function pcrModel({ cycles = 30, template = 2, primer = 0.5, anneal = 58 }) {
  const annealDev = Math.abs(anneal - 58);
  const primerDev = Math.max(0, Math.abs(primer - 0.5) - 0.28);
  let eff = 0.92 * clamp(1 - annealDev / 20, 0.12, 1) * clamp(1 - 1.4 * primerDev, 0.25, 1);
  if (template < 0.5) eff *= 0.82;
  const logCopies = Math.log10(Math.max(template, 0.01)) + cycles * Math.log10(1 + eff);
  const productNg = Math.max(0, Math.pow(10, logCopies - 6.2));
  const targetIntensity = clamp((logCopies - 2.5) / 7.5, 0, 1);
  const nonSpecific = anneal <= 53.5 || primer >= 0.88;
  const primerDimer = primer >= 0.85;
  const smears = cycles >= 38 && anneal <= 54;
  const notes = [];
  if (logCopies < 6) notes.push('扩增产物过少，条带微弱或不可见');
  else notes.push('目的条带清晰（约 320 bp）');
  if (nonSpecific) notes.push('退火温度偏低或引物过量：出现非特异性条带（约 560 bp）');
  if (primerDimer) notes.push('引物过量：底部出现引物二聚体');
  if (smears) notes.push('循环数过多：出现拖尾');
  return {
    eff, logCopies, logStart: Math.log10(Math.max(template, 0.01)), productNg, targetIntensity, nonSpecific, primerDimer, smears, notes,
    status: targetIntensity > 0.45 && !smears ? '扩增良好' : targetIntensity > 0.15 ? '扩增偏弱/条件待优化' : '扩增失败',
  };
}

// ---------------- 微生物培养与计数 ----------------
export function microbeGrowthEfficiency(temp, timeH) {
  const tf = temp <= 37 ? Math.exp(-(((temp - 37) / 13) ** 2)) : Math.exp(-(((temp - 37) / 7) ** 2));
  const timeEff = clamp((timeH - 2) / 14, 0, 1);
  const heatDeath = temp > 42 ? clamp(1 - (temp - 42) / 10, 0.05, 1) : 1;
  return clamp(tf * timeEff * heatDeath, 0, 1);
}
export function microbeModel({ dilutionExp = 5, volumeML = 0.1, temp = 37, timeH = 0 }, initialPerML = 2.5e7) {
  const tf = temp <= 37 ? Math.exp(-(((temp - 37) / 13) ** 2)) : Math.exp(-(((temp - 37) / 7) ** 2));
  const timeEff = clamp((timeH - 2) / 14, 0, 1);
  const heatDeath = temp > 42 ? clamp(1 - (temp - 42) / 10, 0.05, 1) : 1;
  const growthEff = clamp(tf * timeEff * heatDeath, 0, 1);
  const dilution = Math.pow(10, dilutionExp);
  const theoretical = (initialPerML / dilution) * volumeML; // 平板上理论菌落数（完全培养）
  const colonies = theoretical * growthEff;
  const cfuPerML = growthEff > 0.01 && timeH > 2 ? (colonies / (volumeML * Math.pow(10, -dilutionExp))) : 0;
  let category; let status;
  if (timeH < 4) { category = '培养初期'; status = '菌落尚未形成，继续培养'; }
  else if (colonies > 300) { category = 'TNTC'; status = '菌落过多不可计，应增大稀释倍数'; }
  else if (colonies < 30) { category = '少于30'; status = '菌落过少，误差较大，应减小稀释倍数'; }
  else { category = '适宜范围'; status = '30–300 CFU，适合计数'; }
  // 生长曲线（OD600）
  const odMax = 1.12 * tf * heatDeath;
  const k = 0.3 * (0.45 + tf);
  const tmid = 9.5 / (0.45 + tf);
  const od = 0.035 + odMax / (1 + Math.exp(-k * (timeH - tmid)));
  let phase = '延滞期';
  if (timeH > tmid + 2.6 / k) phase = '稳定期';
  else if (timeH > tmid - 2.6 / k) phase = '对数期';
  else if (timeH > 2.5) phase = '延滞期末';
  return { dilution, theoretical, colonies, colonyCount: Math.round(colonies), cfuPerML, growthEff, category, status, tCategory: category === 'TNTC' ? '多不可计' : category === '少于30' ? '< 30' : category === '适宜范围' ? '30–300' : category, od, phase, odMax, tf, heatDeath };
}
export function growthCurve(temp = 37) {
  const tf = temp <= 37 ? Math.exp(-(((temp - 37) / 13) ** 2)) : Math.exp(-(((temp - 37) / 7) ** 2));
  const odMax = 1.12 * tf; const k = 0.3 * (0.45 + tf); const tmid = 9.5 / (0.45 + tf);
  return Array.from({ length: 25 }, (_, i) => {
    const t = i * 2;
    return { t, od: 0.035 + odMax / (1 + Math.exp(-k * (t - tmid))) };
  });
}
export const roundBio = round;
