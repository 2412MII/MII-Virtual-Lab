// 器材互动仿真注册表（纯函数，无 JSX）：把 177 件器材映射为可操作的微型仿真装置。
// 每个装置：参数滑杆（键固定为 a / b）+ 一个开关（键固定为 on）+ 即时读数。
// React 渲染见 src/components/sims/* 与 src/components/SimStage.jsx。

const clamp = (v, min, max) => Math.min(Math.max(v, min), max);
const rad = (d) => (d * Math.PI) / 180;
const deg = (r) => (r * 180) / Math.PI;
const num = (v, d = 1) => (Number.isFinite(v) ? Number(v).toFixed(d) : '—');

const fmtSci = (v) => {
  if (!Number.isFinite(v) || v <= 0) return '0';
  const exp = Math.floor(Math.log10(v));
  const mant = v / 10 ** exp;
  return `${mant.toFixed(1)}×10^${exp}`;
};

// ---------------------------------------------------------------------------
// 器材 → 装置映射
// ---------------------------------------------------------------------------
export function resolveSim(equip) {
  const name = String(equip?.name || '').replace(/\s+/g, '');
  const lab = equip?.lab || '';
  const has = (...keys) => keys.some((k) => name.includes(k));
  let kind = 'vessel';
  let variant = 'liquid';

  if (lab === 'phys-wave') {
    if (has('桌子')) { kind = 'table'; variant = 'bench'; }
    else if (has('托盘天平')) { kind = 'scale'; variant = 'pan'; }
    else if (has('砝码')) { kind = 'scale'; variant = 'weights'; }
    else if (has('弹簧测力计')) { kind = 'scale'; variant = 'springscale'; }
    else if (has('力传感器')) { kind = 'scale'; variant = 'forcer'; }
    else if (has('游标卡尺')) { kind = 'measure'; variant = 'caliper'; }
    else if (has('螺旋测微器')) { kind = 'measure'; variant = 'micrometer'; }
    else if (has('刻度尺')) { kind = 'measure'; variant = 'ruler'; }
    else if (has('音叉')) { kind = 'wave'; variant = 'fork'; }
    else if (has('共鸣箱')) { kind = 'wave'; variant = 'box'; }
    else if (has('示波器')) { kind = 'wave'; variant = 'oscilloscope'; }
    else if (has('信号发生器')) { kind = 'wave'; variant = 'generator'; }
    else if (has('麦克风')) { kind = 'wave'; variant = 'mic'; }
    else if (has('声级计')) { kind = 'wave'; variant = 'slm'; }
    else if (has('数据采集器')) { kind = 'wave'; variant = 'collector'; }
    else if (has('凹透镜')) { kind = 'optics'; variant = 'concave'; }
    else if (has('凸透镜')) { kind = 'optics'; variant = 'convex'; }
    else if (has('三棱镜')) { kind = 'optics'; variant = 'prism'; }
    else if (has('光栅')) { kind = 'optics'; variant = 'grating'; }
    else if (has('偏振片')) { kind = 'optics'; variant = 'polar'; }
    else if (has('光具座')) { kind = 'optics'; variant = 'bench'; }
    else if (has('光屏')) { kind = 'optics'; variant = 'screen'; }
    else if (has('光源')) { kind = 'optics'; variant = 'source'; }
    else if (has('激光笔')) { kind = 'optics'; variant = 'laser'; }
    else if (has('弹簧')) { kind = 'oscillator'; variant = 'spring'; }
    else if (has('单摆')) { kind = 'oscillator'; variant = 'pendulum'; }
    else if (has('铁架台')) { kind = 'stand'; variant = 'stand'; }
    else if (has('气体注射器')) { kind = 'thermal'; variant = 'gas'; }
    else if (has('气压计')) { kind = 'meter'; variant = 'barometer'; }
    else if (has('温度计')) { kind = 'thermal'; variant = 'thermo'; }
    else if (has('量热器')) { kind = 'thermal'; variant = 'calorimeter'; }
    else if (has('加热器')) { kind = 'thermal'; variant = 'heater'; }
    else if (has('光电门')) { kind = 'photogate'; variant = 'gate'; }
    else if (has('打点计时器')) { kind = 'ticker'; variant = 'ticker'; }
    else if (has('气垫导轨')) { kind = 'airtrack'; variant = 'airtrack'; }
    else if (has('小车')) { kind = 'cart'; variant = 'cart'; }
    else if (has('斜面')) { kind = 'incline'; variant = 'incline'; }
    else if (has('滑轮')) { kind = 'pulley'; variant = 'pulley'; }
    else { kind = 'incline'; variant = 'incline'; }
  } else if (lab === 'phys-electric') {
    if (has('电容器')) { kind = 'circuit'; variant = 'capacitor'; }
    else if (has('电动机')) { kind = 'circuit'; variant = 'motor'; }
    else if (has('变压器', '电感线圈')) { kind = 'circuit'; variant = 'coil'; }
    else if (has('二极管', '三极管')) { kind = 'circuit'; variant = 'diode'; }
    else if (has('开关', '导线')) { kind = 'circuit'; variant = 'switch'; }
    else if (has('学生电源', '电池组')) { kind = 'circuit'; variant = 'source'; }
    else if (has('电流表', '电压表', '多用电表', '灵敏电流计')) { kind = 'circuit'; variant = 'meter'; }
    else if (has('小灯泡')) { kind = 'circuit'; variant = 'bulb'; }
    else { kind = 'circuit'; variant = 'resistor'; }
  } else if (lab === 'phys-em') {
    if (has('洛伦兹', '带电粒子', '回旋加速器', '霍尔', '通电导线')) { kind = 'magnet'; variant = 'force'; }
    else { kind = 'magnet'; variant = 'field'; }
  } else if (lab === 'chem-basic') {
    if (has('pH计')) { kind = 'meter'; variant = 'ph'; }
    else if (has('电导率仪')) { kind = 'meter'; variant = 'ec'; }
    else if (has('电子天平')) { kind = 'scale'; variant = 'digital'; }
    else if (has('电源电极', '电解池', '原电池')) { kind = 'circuit'; variant = 'electro'; }
    else if (has('离心机')) { kind = 'vessel'; variant = 'spin'; }
    else if (has('磁力搅拌器')) { kind = 'vessel'; variant = 'stir'; }
    else if (has('通风橱')) { kind = 'process'; variant = 'hood'; }
    else if (has('安全淋浴')) { kind = 'process'; variant = 'shower'; }
    else if (has('洗眼器')) { kind = 'process'; variant = 'eyewash'; }
    else if (has('滴定管', '移液管', '滴管', '漏斗', '冷凝管')) { kind = 'vessel'; variant = 'drip'; }
    else if (has('洗气瓶', '干燥管', '启普发生器', '集气瓶')) { kind = 'vessel'; variant = 'gas'; }
    else if (has('指示剂', '石蕊')) { kind = 'reagent'; variant = 'indicator'; }
    else if (has('酒精灯', '本生灯')) { kind = 'thermal'; variant = 'flame'; }
    else if (has('坩埚', '蒸发皿', '水浴锅', '石棉网', '温度计')) { kind = 'thermal'; variant = 'thermo'; }
    else if (has('铁架台', '试管架', '坩埚钳', '药匙', '玻璃棒', '试管', '烧杯', '烧瓶', '锥形瓶', '量筒', '容量瓶')) { kind = 'vessel'; variant = 'liquid'; }
    else if (has('锌粒', '二氧化锰')) { kind = 'reagent'; variant = 'solid'; }
    else { kind = 'reagent'; variant = 'base'; }
  } else if (lab === 'chem-industry') {
    kind = 'process';
    if (has('电解槽')) variant = 'electrolyzer';
    else if (has('精馏塔')) variant = 'column';
    else if (has('吸收塔')) variant = 'absorber';
    else if (has('换热器')) variant = 'exchanger';
    else if (has('压缩机')) variant = 'compressor';
    else if (has('泵', '阀门')) variant = 'pump';
    else if (has('储罐', '原料罐')) variant = 'tank';
    else if (has('控制台')) variant = 'console';
    else variant = 'reactor';
  } else if (lab === 'bio-micro') {
    if (has('光学显微镜')) { kind = 'scope'; variant = 'micro'; }
    else if (has('载玻片', '盖玻片', '解剖刀剪镊')) { kind = 'scope'; variant = 'prep'; }
    else if (has('血细胞计数板')) { kind = 'scope'; variant = 'count'; }
    else if (has('紫色洋葱', '水绵', '酵母菌', '大肠杆菌')) { kind = 'scope'; variant = 'specimen'; }
    else if (has('酒精灯')) { kind = 'thermal'; variant = 'flame'; }
    else if (has('高压蒸汽灭菌锅')) { kind = 'culture'; variant = 'sterilize'; }
    else if (has('冰箱')) { kind = 'culture'; variant = 'fridge'; }
    else if (has('恒温培养箱', '恒温摇床', '植物培养箱')) { kind = 'culture'; variant = 'incubator'; }
    else if (has('培养皿', '生物试管', '超净工作台', '无菌接种环', '接种铲', '涂布器')) { kind = 'culture'; variant = 'petri'; }
    else if (has('PCR仪')) { kind = 'gel'; variant = 'pcr'; }
    else if (has('凝胶成像仪')) { kind = 'gel'; variant = 'imager'; }
    else if (has('电泳仪')) { kind = 'gel'; variant = 'gel'; }
    else if (has('分光光度计')) { kind = 'meter'; variant = 'spectro'; }
    else if (has('pH计')) { kind = 'meter'; variant = 'ph'; }
    else if (has('电子分析天平')) { kind = 'scale'; variant = 'digital'; }
    else if (has('台式离心机')) { kind = 'vessel'; variant = 'spin'; }
    else { kind = 'vessel'; variant = 'drip'; }
  } else if (lab === 'bio-farm') {
    if (has('豌豆')) { kind = 'genetics'; variant = 'pea'; }
    else if (has('玉米')) { kind = 'genetics'; variant = 'corn'; }
    else if (has('果蝇')) { kind = 'genetics'; variant = 'fly'; }
    else if (has('诱变处理箱')) { kind = 'garden'; variant = 'mutagen'; }
    else if (has('滴灌系统')) { kind = 'garden'; variant = 'drip'; }
    else if (has('温室')) { kind = 'garden'; variant = 'greenhouse'; }
    else if (has('育苗盘')) { kind = 'garden'; variant = 'tray'; }
    else { kind = 'garden'; variant = 'tools'; }
  }

  return { kind, variant, title: SIM_TITLES[kind] || '互动装置', tag: equip?.name || '' };
}

const SIM_TITLES = {
  wave: '声波与振动装置', optics: '光学光路装置', oscillator: '振动与摆动装置', incline: '斜面运动装置', table: '力学实验平台',
  cart: '运动小车装置', pulley: '滑轮组装置', ticker: '打点计时装置', airtrack: '气垫导轨装置', photogate: '光电门计时装置', stand: '铁架台装置',
  measure: '长度测量量具', scale: '称量与测力装置', thermal: '热学装置', circuit: '电路实验装置',
  magnet: '磁场与带电粒子装置', vessel: '玻璃仪器与反应容器', reagent: '试剂与试液', meter: '数字测量仪表',
  process: '化工单元设备', scope: '显微观察装置', culture: '培养与温控装置', gel: '分子生物学装置',
  genetics: '遗传杂交模型', garden: '农场培育装置',
};

// ---------------------------------------------------------------------------
// 装置规格
// ---------------------------------------------------------------------------
const REAGENT_LOOKS = [
  { keys: ['硫酸铜'], color: '#3D8FE0', look: '蓝色溶液', phase: 'liquid' },
  { keys: ['氯化铁'], color: '#D29B3C', look: '棕黄色溶液', phase: 'liquid' },
  { keys: ['酚酞'], color: '#EFEAF2', look: '无色试液', phase: 'liquid' },
  { keys: ['甲基橙'], color: '#F08A3C', look: '橙色试液', phase: 'liquid' },
  { keys: ['石蕊'], color: '#8E6BC9', look: '紫色试液', phase: 'liquid' },
  { keys: ['乙酸乙酯'], color: '#F3EFD8', look: '无色油状液体', phase: 'liquid' },
  { keys: ['乙醇', '乙酸'], color: '#D7EAF4', look: '无色液体', phase: 'liquid' },
  { keys: ['锌粒'], color: '#9AA3AD', look: '银灰色固体颗粒', phase: 'solid' },
  { keys: ['二氧化锰'], color: '#2E3138', look: '黑色固体粉末', phase: 'solid' },
  { keys: ['硫酸', '盐酸', '硝酸', '氢氧化钠', '碳酸钠', '碳酸氢钠', '氯化钡', '硝酸银', '碘化钾', '硫氰化钾', '过氧化氢', '蒸馏水'], color: '#C9E4F3', look: '无色液体', phase: 'liquid' },
];
const lookOf = (tag) => REAGENT_LOOKS.find((r) => r.keys.some((k) => String(tag).includes(k))) || { color: '#C9E4F3', look: '无色液体', phase: 'liquid' };
// 供设备联动（胶头滴管从试剂瓶吸液）读取试剂外观
export const reagentLook = (name) => lookOf(name);

export const SIM_SPECS = {
  // ======================= 物理 =======================
  wave: {
    controls: (variant) => {
      if (variant === 'box') return [
        { key: 'a', label: '声源频率 f', min: 200, max: 800, step: 10, unit: 'Hz', def: 440 },
        { key: 'b', label: '箱体长度 L', min: 20, max: 60, step: 5, unit: 'cm', def: 40 },
      ];
      if (variant === 'oscilloscope') return [
        { key: 'a', label: '输入频率 f', min: 100, max: 1000, step: 10, unit: 'Hz', def: 440 },
        { key: 'b', label: '信号幅度 U', min: 0.5, max: 10, step: 0.5, unit: 'V', def: 4 },
      ];
      if (variant === 'generator') return [
        { key: 'a', label: '输出频率 f', min: 100, max: 1000, step: 10, unit: 'Hz', def: 440 },
        { key: 'b', label: '输出电压 U', min: 0.5, max: 10, step: 0.5, unit: 'V', def: 5 },
      ];
      if (variant === 'mic') return [
        { key: 'a', label: '声压级 L', min: 40, max: 100, step: 2, unit: 'dB', def: 70 },
        { key: 'b', label: '声波频率 f', min: 100, max: 1000, step: 10, unit: 'Hz', def: 440 },
      ];
      if (variant === 'slm') return [
        { key: 'a', label: '声源声压级 L', min: 40, max: 100, step: 2, unit: 'dB', def: 70 },
        { key: 'b', label: '测量距离 r', min: 0.5, max: 5, step: 0.5, unit: 'm', def: 1 },
      ];
      if (variant === 'collector') return [
        { key: 'a', label: '采样率 fs', min: 100, max: 2000, step: 100, unit: 'Hz', def: 1000 },
        { key: 'b', label: '记录时长 t', min: 0.1, max: 2, step: 0.1, unit: 's', def: 0.5 },
      ];
      return [
        { key: 'a', label: '频率 f', min: 100, max: 1000, step: 10, unit: 'Hz', def: 440 },
        { key: 'b', label: '振幅 A', min: 1, max: 10, step: 1, unit: '', def: 6 },
      ];
    },
    toggle: (variant) => {
      if (variant === 'oscilloscope') return { key: 'on', label: '电源', on: '显示波形', off: '关闭', def: true };
      if (variant === 'generator') return { key: 'on', label: '输出', on: '输出中', off: '停止', def: true };
      if (variant === 'mic') return { key: 'on', label: '收音', on: '开启', off: '关闭', def: true };
      if (variant === 'slm') return { key: 'on', label: '电源', on: '测量中', off: '关闭', def: true };
      if (variant === 'collector') return { key: 'on', label: '采集', on: '采集中', off: '待机', def: true };
      return { key: 'on', label: '振动', on: '振动中', off: '静止', def: true };
    },
    compute: (variant, v) => {
      if (variant === 'box') {
        const f0 = 340 / (4 * (v.b / 100));
        const gain = v.on ? 1 / (1 + Math.abs(v.a - f0) / 20) : 0;
        const ampGain = 1 + gain * 9;
        const state = !v.on ? '静止' : Math.abs(v.a - f0) <= 15 ? '共振' : '失谐';
        return { f0, gain, ampGain, f: v.a, L: v.b, readouts: [
          { label: '共振频率 f₀', value: num(f0, 0), unit: 'Hz' },
          { label: '振幅增强', value: num(ampGain, 1), unit: '×' },
          { label: '状态', value: state },
        ] };
      }
      if (variant === 'oscilloscope') {
        return { freq: v.a, amp: v.b, on: v.on, readouts: [
          { label: '周期 T', value: num(1000 / Math.max(v.a, 1), 2), unit: 'ms' },
          { label: '峰峰值 Up-p', value: num(2 * v.b, 1), unit: 'V' },
          { label: '波形', value: v.on ? '正弦波' : '关闭' },
        ] };
      }
      if (variant === 'generator') {
        return { freq: v.a, U: v.b, on: v.on, readouts: [
          { label: '周期 T', value: num(1000 / Math.max(v.a, 1), 2), unit: 'ms' },
          { label: '输出幅值 U', value: num(v.b, 1), unit: 'V' },
          { label: '状态', value: v.on ? '输出中' : '停止' },
        ] };
      }
      if (variant === 'mic') {
        const p = 2e-5 * 10 ** (v.a / 20);
        const mV = p * 50;
        return { p, mV, readouts: [
          { label: '输出电压', value: num(v.on ? mV : 0, 1), unit: 'mV' },
          { label: '声压 p', value: num(p, 3), unit: 'Pa' },
          { label: '声波频率', value: String(v.a), unit: 'Hz' },
        ] };
      }
      if (variant === 'slm') {
        const r = Math.max(0.5, v.b);
        const Lr = v.a - 20 * Math.log10(r);
        const p = 2e-5 * 10 ** (Lr / 20);
        return { dB: Lr, p, readouts: [
          { label: '声压级读数', value: num(v.on ? Lr : v.a, 1), unit: 'dB' },
          { label: '声压 p', value: num(p, 3), unit: 'Pa' },
          { label: '测量距离', value: num(r, 1), unit: 'm' },
        ] };
      }
      if (variant === 'collector') {
        const points = Math.max(1, Math.round(v.a * v.b));
        return { points, readouts: [
          { label: '采样点数', value: String(points) },
          { label: '奈奎斯特频率', value: num(v.a / 2, 0), unit: 'Hz' },
          { label: '数据量', value: num((points * 2) / 1024, 1), unit: 'kB' },
        ] };
      }
      return {
        lambda: 340 / Math.max(v.a, 1),
        db: Math.round(18 + v.b * 3.2),
        readouts: [
          { label: '波长 λ', value: num(340 / Math.max(v.a, 1), 2), unit: 'm' },
          { label: '响度', value: String(Math.round(18 + v.b * 3.2)), unit: 'dB' },
          { label: '状态', value: v.on ? '发声' : '静止' },
        ],
      };
    },
    hint: (variant) => {
      if (variant === 'box') return '共鸣箱是闭管：f₀ = v / (4L)。声源频率接近 f₀ 时发生共振，振幅显著增强。';
      if (variant === 'oscilloscope') return '示波器把声音转成波形显示：频率决定周期数，幅度决定波形高度。';
      if (variant === 'generator') return '信号发生器输出固定频率的正弦交流信号，改变频率或电压可驱动发声器件。';
      if (variant === 'mic') return '麦克风把声压转换成电压信号：声压级越大，输出电压越高。';
      if (variant === 'slm') return '声级计测量声压级：距离每增大一倍，声压级约衰减 20lg2 ≈ 6 dB。';
      if (variant === 'collector') return '数据采集器把传感器信号离散采样：采样率越高、时长越长，采样点数越多。';
      return '调节频率改变音调与波形疏密，调节振幅改变响度；波长 λ = v / f（声速取 340 m/s）。';
    },
  },

  optics: {
    controls: (variant) => {
      if (variant === 'prism') return [
        { key: 'a', label: '入射角', min: 20, max: 70, step: 1, unit: '°', def: 45 },
        { key: 'b', label: '折射率 n', min: 1.3, max: 1.9, step: 0.01, unit: '', def: 1.52 },
      ];
      if (variant === 'grating') return [
        { key: 'a', label: '缝距 d', min: 2, max: 12, step: 0.5, unit: 'µm', def: 6 },
        { key: 'b', label: '波长 λ', min: 400, max: 700, step: 10, unit: 'nm', def: 550 },
      ];
      if (variant === 'polar') return [
        { key: 'a', label: '偏振夹角 θ', min: 0, max: 90, step: 1, unit: '°', def: 30 },
        { key: 'b', label: '入射光强 I₀', min: 10, max: 100, step: 5, unit: '%', def: 80 },
      ];
      if (variant === 'bench') return [
        { key: 'a', label: '物距 u', min: 5, max: 80, step: 1, unit: 'cm', def: 30 },
        { key: 'b', label: '轨道长度 L', min: 60, max: 120, step: 5, unit: 'cm', def: 100 },
      ];
      if (variant === 'screen') return [
        { key: 'a', label: '物距 u', min: 5, max: 80, step: 1, unit: 'cm', def: 30 },
        { key: 'b', label: '光屏位置 v', min: 5, max: 90, step: 1, unit: 'cm', def: 20 },
      ];
      if (variant === 'source') return [
        { key: 'a', label: '亮度', min: 10, max: 100, step: 5, unit: '%', def: 60 },
        { key: 'b', label: '色温', min: 2700, max: 6500, step: 100, unit: 'K', def: 5000 },
      ];
      if (variant === 'laser') return [
        { key: 'a', label: '波长 λ', min: 400, max: 700, step: 10, unit: 'nm', def: 650 },
        { key: 'b', label: '输出功率 P', min: 1, max: 5, step: 0.5, unit: 'mW', def: 3 },
      ];
      return [
        { key: 'a', label: '物距 u', min: 5, max: 80, step: 1, unit: 'cm', def: 30 },
        { key: 'b', label: variant === 'concave' ? '焦距 |f|' : '焦距 f', min: 5, max: 25, step: 1, unit: 'cm', def: 10 },
      ];
    },
    toggle: () => null,
    compute: (variant, v) => {
      if (variant === 'prism') {
        const r = deg(Math.asin(clamp(Math.sin(rad(v.a)) / v.b, -1, 1)));
        return { r, delta: v.a - r, readouts: [
          { label: '折射角 r', value: num(r, 1), unit: '°' },
          { label: '偏向角 δ', value: num(v.a - r, 1), unit: '°' },
          { label: '折射率 n', value: num(v.b, 2) },
        ] };
      }
      if (variant === 'grating') {
        const theta = deg(Math.asin(clamp((v.b * 1e-9) / (v.a * 1e-6), -1, 1)));
        return { theta, dx: v.b / v.a, readouts: [
          { label: '条纹间距 Δx', value: num(v.b / v.a, 1), unit: 'mm' },
          { label: '衍射角 θ₁', value: num(theta, 1), unit: '°' },
          { label: '波长 λ', value: String(v.b), unit: 'nm' },
        ] };
      }
      if (variant === 'polar') {
        const I = v.b * Math.cos(rad(v.a)) ** 2;
        return { I, readouts: [
          { label: '透射光强 I', value: num(I, 1), unit: '%' },
          { label: '偏振夹角 θ', value: String(v.a), unit: '°' },
          { label: '相对强度', value: num((I / Math.max(v.b, 1)) * 100, 0), unit: '%' },
        ] };
      }
      if (variant === 'bench') {
        return { u: v.a, L: v.b, readouts: [
          { label: '物距 u', value: num(v.a, 0), unit: 'cm' },
          { label: '轨道长度 L', value: num(v.b, 0), unit: 'cm' },
          { label: '光屏余量', value: num(Math.max(0, v.b - v.a - 20), 0), unit: 'cm' },
        ] };
      }
      if (variant === 'screen') {
        const f = 10;
        const u = v.a;
        const vi = Math.abs(u - f) < 0.05 ? Infinity : (u * f) / (u - f);
        const sharp = Number.isFinite(vi) ? Math.exp(-Math.abs(v.b - vi) / 3) : 0;
        return { vi, vs: v.b, sharp, u, readouts: [
          { label: '理论像距 v', value: Number.isFinite(vi) ? num(vi, 1) : '∞', unit: Number.isFinite(vi) ? 'cm' : '' },
          { label: '光屏位置', value: num(v.b, 0), unit: 'cm' },
          { label: '清晰度', value: num(sharp * 100, 0), unit: '%' },
        ] };
      }
      if (variant === 'source') {
        const label = v.b < 3300 ? '暖白光' : v.b < 5300 ? '自然白' : '冷白光';
        return { brightness: v.a, K: v.b, label, readouts: [
          { label: '相对光强', value: String(v.a), unit: '%' },
          { label: '色温', value: String(v.b), unit: 'K' },
          { label: '光色', value: label },
        ] };
      }
      if (variant === 'laser') {
        return { lambda: v.a, P: v.b, E: 1240 / v.a, readouts: [
          { label: '频率 f', value: num(3e8 / (v.a * 1e-9) / 1e14, 2), unit: '×10¹⁴ Hz' },
          { label: '光子能量', value: num(1240 / v.a, 2), unit: 'eV' },
          { label: '光斑功率', value: num(v.b, 1), unit: 'mW' },
        ] };
      }
      const u = v.a;
      const f = variant === 'concave' ? -v.b : v.b;
      if (Math.abs(u - f) < 0.05) {
        return { noImage: true, w: Infinity, mag: 0, nature: '不成像（平行光）', readouts: [
          { label: '像距 v', value: '—', unit: 'cm' },
          { label: '放大率', value: '—', unit: '×' },
          { label: '成像性质', value: '不成像' },
        ] };
      }
      const w = (u * f) / (u - f);
      const mag = -w / u;
      let nature;
      if (f < 0) nature = '正立缩小虚像';
      else if (w > 0) nature = Math.abs(mag) > 1 ? '倒立放大实像' : '倒立缩小实像';
      else nature = '正立放大虚像';
      return { w, mag, f, u, nature, readouts: [
        { label: '像距 v', value: num(w, 1), unit: 'cm' },
        { label: '放大率 |m|', value: num(Math.abs(mag), 2), unit: '×' },
        { label: '成像性质', value: nature },
      ] };
    },
    hint: (variant, out) => {
      if (variant === 'prism') return '改变入射角与折射率，观察折射角与色散程度的变化。';
      if (variant === 'grating') return 'Δx = λL / d（L 取 1 m）：缝距越小、波长越长，条纹越宽。';
      if (variant === 'polar') return '马吕斯定律 I = I₀cos²θ：两偏振片夹角为 90° 时透射光强为 0。';
      if (variant === 'bench') return '光具座把光源、透镜、光屏固定在同一条轨道上，便于读出物距与像距。';
      if (variant === 'screen') return '光屏移到像距位置（约 15 cm）时像最清晰；偏离像距会变得模糊。';
      if (variant === 'source') return '改变亮度与色温：色温越低光色越暖，越高越接近冷白。';
      if (variant === 'laser') return '激光单色性好：波长越短频率越高，单个光子能量 E = hc / λ 越大。';
      if (variant === 'concave') return '凹透镜始终成正立、缩小的虚像；拖动滑块改变物距与焦距。';
      return out?.noImage ? '物距等于焦距时折射光平行射出，不成像。' : '1/u + 1/v = 1/f：拖动滑块，观察实像与虚像的转换。';
    },
  },

  oscillator: {
    controls: (variant) => (variant === 'spring'
      ? [{ key: 'a', label: '质量 m', min: 0.1, max: 2, step: 0.1, unit: 'kg', def: 0.5 }, { key: 'b', label: '劲度系数 k', min: 5, max: 100, step: 5, unit: 'N/m', def: 20 }]
      : [{ key: 'a', label: '摆长 L', min: 0.2, max: 1.5, step: 0.05, unit: 'm', def: 1 }, { key: 'b', label: '重力加速度 g', min: 1.6, max: 12, step: 0.1, unit: 'm/s²', def: 9.8 }]),
    toggle: () => ({ key: 'on', label: '振动', on: '振动中', off: '静止', def: true }),
    compute: (variant, v) => {
      const T = variant === 'spring' ? 2 * Math.PI * Math.sqrt(Math.max(v.a, 0.01) / Math.max(v.b, 1)) : 2 * Math.PI * Math.sqrt(Math.max(v.a, 0.05) / Math.max(v.b, 0.1));
      return { T, readouts: [
        { label: '周期 T', value: num(T, 2), unit: 's' },
        { label: '频率 f', value: num(1 / T, 2), unit: 'Hz' },
        { label: '状态', value: v.on ? '振动中' : '静止' },
      ] };
    },
    hint: (variant) => (variant === 'spring' ? '弹簧振子周期 T = 2π√(m/k)，与振幅无关。' : '单摆周期 T = 2π√(L/g)，与摆球质量无关。'),
  },

  stand: {
    controls: () => [
      { key: 'a', label: '立杆高度 h', min: 30, max: 80, step: 5, unit: 'cm', def: 50 },
      { key: 'b', label: '横杆长度 L', min: 10, max: 40, step: 5, unit: 'cm', def: 25 },
    ],
    toggle: () => ({ key: 'on', label: '铁夹', on: '锁紧', off: '松开', def: true }),
    compute: (_variant, v) => ({
      readouts: [
        { label: '立杆高度', value: num(v.a, 0), unit: 'cm' },
        { label: '横杆长度', value: num(v.b, 0), unit: 'cm' },
        { label: '铁夹状态', value: v.on ? '锁紧' : '松开' },
      ],
    }),
    hint: () => '铁架台由底座、立杆和十字夹组成：调节立杆高度与横杆伸出长度可固定烧瓶、漏斗或单摆。',
  },

  incline: {
    controls: () => [
      { key: 'a', label: '斜面倾角 θ', min: 5, max: 45, step: 1, unit: '°', def: 25 },
      { key: 'b', label: '动摩擦因数 μ', min: 0, max: 0.6, step: 0.05, unit: '', def: 0.15 },
    ],
    toggle: () => ({ key: 'on', label: '释放小车', on: '下滑中', off: '按住静止', def: true }),
    compute: (_variant, v) => {
      const a0 = 9.8 * (Math.sin(rad(v.a)) - v.b * Math.cos(rad(v.a)));
      const a = a0 > 0 ? a0 : 0;
      const state = a0 <= 0 ? '静止（摩擦力足够大）' : a0 < 0.3 ? '匀速下滑' : '加速下滑';
      return { a, readouts: [
        { label: '加速度 a', value: num(a, 2), unit: 'm/s²' },
        { label: '1 s 末速度 v', value: num(a * 1, 2), unit: 'm/s' },
        { label: '运动状态', value: v.on ? state : '静止' },
      ] };
    },
    hint: () => 'a = g(sinθ − μcosθ)：减小摩擦或增大倾角，观察小车下滑加速度的变化。',
  },

  cart: {
    controls: () => [
      { key: 'a', label: '质量 m', min: 0.2, max: 2, step: 0.1, unit: 'kg', def: 0.5 },
      { key: 'b', label: '初速度 v₀', min: 0, max: 4, step: 0.2, unit: 'm/s', def: 1.2 },
    ],
    toggle: () => ({ key: 'on', label: '运动', on: '运动', off: '静止', def: true }),
    compute: (_variant, v) => {
      const speed = v.on ? v.b : 0;
      return { v: speed, readouts: [
        { label: '速度 v', value: num(speed, 2), unit: 'm/s' },
        { label: '动能 Ek', value: num(0.5 * v.a * speed * speed, 2), unit: 'J' },
        { label: '动量 p', value: num(v.a * speed, 2), unit: 'kg·m/s' },
      ] };
    },
    hint: () => '小车质量越大惯性越大：动能 Ek = ½mv²，动量 p = mv。',
  },

  pulley: {
    controls: () => [
      { key: 'a', label: '左侧质量 m₁', min: 0.1, max: 2, step: 0.1, unit: 'kg', def: 0.6 },
      { key: 'b', label: '右侧质量 m₂', min: 0.1, max: 2, step: 0.1, unit: 'kg', def: 0.4 },
    ],
    toggle: () => ({ key: 'on', label: '释放', on: '运动', off: '锁定', def: true }),
    compute: (_variant, v) => {
      const g = 9.8;
      const diff = v.a - v.b;
      const a = v.on ? (Math.abs(diff) / (v.a + v.b)) * g : 0;
      const T = (2 * v.a * v.b * g) / (v.a + v.b);
      const state = !v.on ? '锁定' : Math.abs(diff) < 0.001 ? '平衡静止' : diff > 0 ? '左盘下降' : '右盘下降';
      return { a, T, readouts: [
        { label: '加速度 a', value: num(a, 2), unit: 'm/s²' },
        { label: '绳张力 T', value: num(T, 2), unit: 'N' },
        { label: '运动状态', value: state },
      ] };
    },
    hint: () => '定滑轮两端：a = (m₁ − m₂)g / (m₁ + m₂)，绳张力 T = 2m₁m₂g / (m₁ + m₂)。',
  },

  ticker: {
    controls: () => [
      { key: 'a', label: '电源频率 f', min: 10, max: 60, step: 5, unit: 'Hz', def: 50 },
      { key: 'b', label: '纸带速度 v', min: 0.2, max: 2, step: 0.1, unit: 'm/s', def: 0.8 },
    ],
    toggle: () => ({ key: 'on', label: '打点', on: '打点中', off: '停止', def: true }),
    compute: (_variant, v) => {
      const T = 1 / Math.max(v.a, 1);
      const dx = v.b * T;
      return { T, dx, readouts: [
        { label: '打点间隔 T', value: num(T, 3), unit: 's' },
        { label: '相邻点距 Δx', value: num(dx * 100, 1), unit: 'cm' },
        { label: '电源频率 f', value: num(v.a, 0), unit: 'Hz' },
      ] };
    },
    hint: () => '打点计时器每隔 1/f 打一个点：T = 1/f，相邻点距 Δx = vT；点距越大速度越大。',
  },

  airtrack: {
    controls: () => [
      { key: 'a', label: '气源开度', min: 30, max: 100, step: 5, unit: '%', def: 70 },
      { key: 'b', label: '滑块速度 v', min: 0.2, max: 2, step: 0.1, unit: 'm/s', def: 0.8 },
    ],
    toggle: () => ({ key: 'on', label: '气源', on: '通气', off: '关闭', def: true }),
    compute: (_variant, v) => {
      const h = 15 + v.a * 0.55;
      const fric = v.on ? 0.002 + (100 - v.a) * 0.0002 : 0.35;
      return { film: h, friction: fric, readouts: [
        { label: '气膜厚度', value: num(h, 1), unit: 'µm' },
        { label: '滑块速度', value: num(v.b, 2), unit: 'm/s' },
        { label: '阻力系数', value: num(fric, 3) },
      ] };
    },
    hint: () => '气源在导轨与滑块间形成气膜，几乎消除摩擦，滑块近似做匀速直线运动。',
  },

  photogate: {
    controls: () => [
      { key: 'a', label: '挡光片宽度 d', min: 0.5, max: 10, step: 0.5, unit: 'cm', def: 2 },
      { key: 'b', label: '挡光时间 Δt', min: 0.005, max: 0.2, step: 0.005, unit: 's', def: 0.025 },
    ],
    toggle: () => ({ key: 'on', label: '红外光源', on: '发光', off: '关闭', def: true }),
    compute: (_variant, v) => {
      const vel = v.on ? (v.a / 100) / Math.max(v.b, 0.001) : 0;
      return { v: vel, readouts: [
        { label: '速度 v', value: num(vel, 2), unit: 'm/s' },
        { label: '挡光时间', value: num(v.b * 1000, 1), unit: 'ms' },
        { label: '挡光片宽度', value: num(v.a, 1), unit: 'cm' },
      ] };
    },
    hint: () => '光电门用挡光时间测瞬时速度：v = d / Δt，挡光片越窄测得的瞬时速度越准确。',
  },

  table: {
    controls: () => [
      { key: 'a', label: '桌面长度', min: 60, max: 160, step: 10, unit: 'cm', def: 120 },
      { key: 'b', label: '桌面摩擦系数 μ', min: 0.05, max: 0.8, step: 0.05, unit: '', def: 0.4 },
    ],
    toggle: () => null,
    compute: (_variant, v) => ({
      readouts: [
        { label: '桌面长度', value: num(v.a, 0), unit: 'cm' },
        { label: '桌面摩擦系数', value: num(v.b, 2), unit: 'μ' },
        { label: '桌面高度', value: '30', unit: 'cm' },
      ],
    }),
    hint: () => '实验桌是真实刚体平台：把元件拖到桌面上，它们会在重力与摩擦作用下落到桌面、堆叠或滑落；拖动「桌面长度」与「桌面摩擦系数」可实时改变碰撞箱宽度与桌面摩擦。',
  },

  measure: {
    controls: (variant) => {
      if (variant === 'caliper') return [{ key: 'a', label: '被测长度', min: 0, max: 60, step: 0.02, unit: 'mm', def: 23.46 }];
      if (variant === 'micrometer') return [{ key: 'a', label: '被测长度', min: 0, max: 10, step: 0.01, unit: 'mm', def: 4.72 }];
      return [{ key: 'a', label: '被测长度', min: 0, max: 100, step: 1, unit: 'mm', def: 37 }];
    },
    toggle: () => null,
    compute: (variant, v) => {
      if (variant === 'caliper') {
        const r = Math.round(v.a / 0.02) * 0.02;
        return { r, readouts: [{ label: '读数', value: r.toFixed(2), unit: 'mm' }, { label: '分度值', value: '0.02', unit: 'mm' }, { label: '量具', value: '50 分度游标卡尺' }] };
      }
      if (variant === 'micrometer') {
        const r = Math.round(v.a / 0.01) * 0.01;
        return { r, readouts: [{ label: '读数', value: r.toFixed(3), unit: 'mm' }, { label: '分度值', value: '0.01', unit: 'mm' }, { label: '量具', value: '螺旋测微器' }] };
      }
      const r = Math.round(v.a);
      return { r, readouts: [{ label: '读数', value: r.toFixed(1), unit: 'mm' }, { label: '分度值', value: '1', unit: 'mm' }, { label: '量具', value: '毫米刻度尺（估读到 0.1 mm）' }] };
    },
    hint: (variant) => (variant === 'ruler' ? '刻度尺需估读到分度值的下一位。' : '读数 = 主尺读数 + 游标/可动刻度读数，注意估读位。'),
  },

  scale: {
    controls: (variant) => {
      if (variant === 'pan') return [{ key: 'a', label: '左盘物体质量', min: 0, max: 200, step: 1, unit: 'g', def: 86 }, { key: 'b', label: '右盘砝码质量', min: 0, max: 200, step: 1, unit: 'g', def: 80 }];
      if (variant === 'digital') return [{ key: 'a', label: '物体质量', min: 0, max: 200, step: 0.001, unit: 'g', def: 52.36 }, { key: 'b', label: '预热时间', min: 0, max: 30, step: 1, unit: 's', def: 15 }];
      if (variant === 'weights') return [{ key: 'a', label: '单个砝码质量', min: 10, max: 200, step: 10, unit: 'g', def: 100 }, { key: 'b', label: '数量 n', min: 1, max: 6, step: 1, unit: '个', def: 3 }];
      if (variant === 'springscale') return [{ key: 'a', label: '拉力 F', min: 0, max: 10, step: 0.5, unit: 'N', def: 2 }, { key: 'b', label: '劲度系数 k', min: 20, max: 200, step: 10, unit: 'N/m', def: 100 }];
      if (variant === 'forcer') return [{ key: 'a', label: '受力 F', min: 0, max: 20, step: 0.5, unit: 'N', def: 5 }, { key: 'b', label: '采样率 fs', min: 10, max: 200, step: 10, unit: 'Hz', def: 100 }];
      return [{ key: 'a', label: '悬挂质量 m', min: 0, max: 500, step: 5, unit: 'g', def: 150 }, { key: 'b', label: '劲度系数 k', min: 20, max: 200, step: 10, unit: 'N/m', def: 100 }];
    },
    toggle: (variant) => {
      if (variant === 'digital') return { key: 'on', label: '去皮（容器 20 g）', on: '已去皮', off: '未去皮', def: false };
      if (variant === 'forcer') return { key: 'on', label: '采集', on: '采集中', off: '待机', def: true };
      return { key: 'on', label: '读数单位', on: '牛顿 N', off: '克力 gf', def: true };
    },
    compute: (variant, v) => {
      if (variant === 'pan') {
        const diff = v.a - v.b;
        const state = Math.abs(diff) < 0.5 ? '平衡' : diff > 0 ? '左盘下沉' : '右盘下沉';
        return { diff, readouts: [{ label: '质量差', value: num(Math.abs(diff), 1), unit: 'g' }, { label: '天平状态', value: state }, { label: '物体质量', value: num(v.a, 1), unit: 'g' }] };
      }
      if (variant === 'digital') {
        const tare = v.on ? 20 : 0;
        const reading = Math.max(0, v.a - tare);
        return { reading, readouts: [{ label: '示数', value: reading.toFixed(3), unit: 'g' }, { label: '分度值', value: '0.001', unit: 'g' }, { label: '状态', value: v.b >= 10 ? '已稳定' : '预热中' }] };
      }
      if (variant === 'weights') {
        const total = v.a * v.b;
        const G = (total / 1000) * 9.8;
        return { total, G, readouts: [
          { label: '总质量', value: num(total, 0), unit: 'g' },
          { label: '总重力 G', value: v.on ? num(G, 2) : num(total, 0), unit: v.on ? 'N' : 'gf' },
          { label: '数量', value: String(v.b), unit: '个' },
        ] };
      }
      if (variant === 'springscale') {
        const x = (v.a / Math.max(v.b, 1)) * 100;
        return { F: v.a, x, readouts: [
          { label: '拉力 F', value: num(v.a, 1), unit: 'N' },
          { label: '弹簧伸长 x', value: num(x, 2), unit: 'cm' },
          { label: '测力计示数', value: v.on ? num(v.a, 1) : num(v.a * 100, 0), unit: v.on ? 'N' : 'gf' },
        ] };
      }
      if (variant === 'forcer') {
        const U = v.a * 0.5;
        return { U, readouts: [
          { label: '受力 F', value: num(v.a, 1), unit: 'N' },
          { label: '输出电压', value: num(v.on ? U : 0, 2), unit: 'V' },
          { label: '采样间隔', value: num(1000 / Math.max(v.b, 1), 1), unit: 'ms' },
        ] };
      }
      const F = (v.a / 1000) * 9.8;
      const x = (F / Math.max(v.b, 1)) * 100;
      const gf = (v.a / 1000) * 1000;
      return { F, x, readouts: [{ label: '重力 F', value: num(F, 2), unit: 'N' }, { label: '弹簧伸长 x', value: num(x, 1), unit: 'cm' }, { label: '测力计示数', value: v.on ? num(F, 2) : num(gf, 0), unit: v.on ? 'N' : 'gf' }] };
    },
    hint: (variant) => {
      if (variant === 'pan') return '托盘天平：左物右码，横梁平衡时物体质量等于砝码质量。';
      if (variant === 'digital') return '电子天平使用前需预热并去皮。';
      if (variant === 'weights') return '砝码是标准质量的物体：总质量 = 单个质量 × 数量，重力 G = mg（g 取 9.8 N/kg）。';
      if (variant === 'springscale') return '弹簧测力计：在弹性限度内，伸长量 x 与拉力 F 成正比（F = kx）。';
      if (variant === 'forcer') return '力传感器把受力转换为电压信号输出，采样率越高，数据点越密。';
      return '弹簧测力计：F = mg，伸长量与拉力成正比。';
    },
  },

  thermal: {
    controls: (variant) => {
      if (variant === 'flame') return [{ key: 'a', label: '火焰大小', min: 0, max: 100, step: 5, unit: '%', def: 55 }, { key: 'b', label: '加热时间', min: 0, max: 10, step: 0.5, unit: 'min', def: 3 }];
      if (variant === 'gas') return [{ key: 'a', label: '体积 V', min: 20, max: 100, step: 1, unit: 'mL', def: 50 }, { key: 'b', label: '温度 T', min: 250, max: 400, step: 5, unit: 'K', def: 300 }];
      if (variant === 'calorimeter') return [{ key: 'a', label: '水的质量 m', min: 50, max: 300, step: 10, unit: 'g', def: 100 }, { key: 'b', label: '加热时间 t', min: 1, max: 10, step: 0.5, unit: 'min', def: 3 }];
      if (variant === 'heater') return [{ key: 'a', label: '加热功率 P', min: 100, max: 1000, step: 50, unit: 'W', def: 400 }, { key: 'b', label: '通电时间 t', min: 0.5, max: 10, step: 0.5, unit: 'min', def: 3 }];
      return [{ key: 'a', label: '设定温度 T', min: -20, max: 120, step: 1, unit: '°C', def: 60 }, { key: 'b', label: '液体质量 m', min: 50, max: 500, step: 10, unit: 'g', def: 200 }];
    },
    toggle: (variant) => {
      if (variant === 'flame') return { key: 'on', label: '点燃', on: '燃烧中', off: '熄灭', def: true };
      if (variant === 'gas') return { key: 'on', label: '密封', on: '已密封', off: '漏气', def: true };
      if (variant === 'calorimeter') return { key: 'on', label: '加热', on: '加热中', off: '停止', def: true };
      if (variant === 'heater') return { key: 'on', label: '电源', on: '通电', off: '断电', def: true };
      return { key: 'on', label: '加热', on: '加热中', off: '恒温', def: true };
    },
    compute: (variant, v) => {
      if (variant === 'flame') {
        const temp = v.on ? 25 + (v.a / 100) * v.b * 22 : 25;
        return { temp, readouts: [{ label: '被加热液体温度', value: num(temp, 1), unit: '°C' }, { label: '加热时间', value: num(v.b, 1), unit: 'min' }, { label: '状态', value: v.on ? '加热中' : '熄灭' }] };
      }
      if (variant === 'gas') {
        const p = v.on ? (33.256 * v.b) / Math.max(v.a, 1) : 0;
        return { p, readouts: [{ label: '压强 p', value: num(p, 1), unit: 'kPa' }, { label: '体积 V', value: num(v.a, 0), unit: 'mL' }, { label: '温度 T', value: num(v.b, 0), unit: 'K' }] };
      }
      if (variant === 'calorimeter') {
        const Q = v.on ? 6 * v.b : 0; // kJ（加热器功率 100 W）
        const dT = (Q * 1000) / (4.2 * Math.max(v.a, 1));
        const temp = Math.min(100, 25 + dT);
        return { Q, dT: temp - 25, temp, readouts: [
          { label: '末温', value: num(temp, 1), unit: '°C' },
          { label: '升温 ΔT', value: num(temp - 25, 1), unit: '°C' },
          { label: '热量 Q', value: num(Q, 1), unit: 'kJ' },
        ] };
      }
      if (variant === 'heater') {
        const Q = v.on ? (v.a * v.b * 60) / 1000 : 0;
        const I = v.a / 220;
        return { Q, I, readouts: [
          { label: '放出热量 Q', value: num(Q, 1), unit: 'kJ' },
          { label: '工作电流 I', value: num(I, 2), unit: 'A' },
          { label: '状态', value: v.on ? '通电加热' : '断电' },
        ] };
      }
      const Q = (4.2 * v.b * (v.a - 25)) / 1000;
      const state = v.a <= 0 ? '结冰 / 低温' : v.a >= 100 ? '沸腾' : v.on && v.a > 25 ? '加热中' : '恒温';
      return { Q, readouts: [{ label: '温度', value: num(v.a, 0), unit: '°C' }, { label: '热量 Q', value: num(Q, 1), unit: 'kJ' }, { label: '状态', value: state }] };
    },
    hint: (variant) => {
      if (variant === 'flame') return '火焰越大、加热越久，被加热液体温度越高。';
      if (variant === 'gas') return '注射器内气体的压强与体积成反比（pV = nRT）。';
      if (variant === 'calorimeter') return '量热器能减少热量散失：Q = cmΔT，水的质量越小、加热越久，升温越明显。';
      if (variant === 'heater') return '电加热器把电能转化为内能：Q = Pt = UIt，功率越大、时间越长放热越多。';
      return 'Q = cmΔT：热量与质量、温度变化量成正比。';
    },
  },

  circuit: {
    controls: () => [
      { key: 'a', label: '电源电压 U', min: 0, max: 12, step: 0.5, unit: 'V', def: 6 },
      { key: 'b', label: '电阻 R', min: 2, max: 100, step: 2, unit: 'Ω', def: 20 },
    ],
    toggle: () => ({ key: 'on', label: '开关', on: '闭合', off: '断开', def: true }),
    compute: (variant, v) => {
      const U = v.a;
      const R = v.b;
      const I = v.on ? U / R : 0;
      const P = U * I;
      if (variant === 'capacitor') {
        const Q = v.on ? 0.47 * U : 0;
        const E = v.on ? 0.235 * U * U : 0;
        return { I, P, Q, E, bright: clamp(U / 8, 0, 1), readouts: [{ label: '电压 U', value: num(U, 1), unit: 'V' }, { label: '电荷量 Q', value: num(Q, 2), unit: 'mC' }, { label: '储能 E', value: num(E, 2), unit: 'mJ' }] };
      }
      if (variant === 'motor') {
        const n = v.on ? Math.round(U * 180) : 0;
        return { I, P, n, bright: clamp(U / 8, 0, 1), readouts: [{ label: '电流 I', value: num(I, 2), unit: 'A' }, { label: '转速 n', value: String(n), unit: 'r/min' }, { label: '功率 P', value: num(P, 2), unit: 'W' }] };
      }
      if (variant === 'meter') {
        return { I, P, bright: clamp(I / 1.2, 0, 1), readouts: [{ label: '电流 I', value: num(I, 3), unit: 'A' }, { label: '电压 U', value: num(U, 1), unit: 'V' }, { label: '电阻 R', value: num(R, 0), unit: 'Ω' }] };
      }
      if (variant === 'diode') {
        return { I, P, bright: v.on ? 1 : 0, readouts: [{ label: '电流 I', value: num(I, 2), unit: 'A' }, { label: '电压 U', value: num(U, 1), unit: 'V' }, { label: '状态', value: v.on ? '正向导通' : '反向截止' }] };
      }
      if (variant === 'electro') {
        return { I, P, bright: clamp(I / 0.8, 0, 1), readouts: [{ label: '电流 I', value: num(I, 2), unit: 'A' }, { label: '电压 U', value: num(U, 1), unit: 'V' }, { label: '电极现象', value: v.on && I > 0.02 ? '有气泡 / 析出' : '无明显现象' }] };
      }
      if (variant === 'coil') {
        return { I, P, bright: clamp(U / 8, 0, 1), readouts: [{ label: '电流 I', value: num(I, 2), unit: 'A' }, { label: '电压 U', value: num(U, 1), unit: 'V' }, { label: '功率 P', value: num(P, 2), unit: 'W' }] };
      }
      return { I, P, bright: clamp(I / 0.6, 0, 1), readouts: [{ label: '电流 I', value: num(I, 2), unit: 'A' }, { label: '电压 U', value: num(U, 1), unit: 'V' }, { label: '功率 P', value: num(P, 2), unit: 'W' }] };
    },
    hint: (variant) => (variant === 'capacitor' ? '电容器充电后极板带电，Q = CU，储能 E = ½CU²。' : variant === 'motor' ? '通电线圈在磁场中受力转动，电压越高转速越快。' : variant === 'diode' ? '二极管具有单向导电性：正向导通、反向截止。' : '欧姆定律 I = U / R：闭合开关后调节电压与电阻，观察电流与功率变化。'),
  },

  magnet: {
    controls: (variant) => (variant === 'field'
      ? [{ key: 'a', label: '磁感应强度 B', min: 0, max: 0.6, step: 0.05, unit: 'T', def: 0.25 }, { key: 'b', label: '励磁电流 I', min: 1, max: 10, step: 0.5, unit: 'A', def: 4 }]
      : [{ key: 'a', label: '磁感应强度 B', min: 0, max: 0.6, step: 0.05, unit: 'T', def: 0.25 }, { key: 'b', label: '粒子速度 v', min: 0.5, max: 4, step: 0.1, unit: '×10⁶ m/s', def: 2 }]),
    toggle: () => ({ key: 'on', label: '磁场方向', on: '向里', off: '向外', def: false }),
    compute: (variant, v) => {
      if (variant === 'field') {
        return { phi: v.a * 20, readouts: [{ label: '磁感应强度 B', value: num(v.a, 2), unit: 'T' }, { label: '磁通 Φ', value: num(v.a * 20, 1), unit: 'mWb' }, { label: '方向', value: v.on ? '垂直纸面向里' : '垂直纸面向外' }] };
      }
      const F = 1.6 * v.b * v.a;
      const r = v.a > 0.001 ? (1.044 * v.b) / v.a : Infinity;
      return { F, r, readouts: [{ label: '洛伦兹力 F', value: num(F, 2), unit: '×10⁻¹³ N' }, { label: '回旋半径 r', value: Number.isFinite(r) ? num(r, 1) : '∞', unit: 'cm' }, { label: '方向', value: v.on ? '向里' : '向外' }] };
    },
    hint: (variant) => (variant === 'field' ? '改变磁感应强度与方向，观察磁感线疏密与方向的变化。' : 'F = qvB，r = mv / (qB)：B 越大半径越小；切换方向可改变偏转方向。'),
  },

  // ======================= 化学 =======================
  vessel: {
    controls: (variant) => {
      if (variant === 'drip') return [{ key: 'a', label: '滴速', min: 1, max: 10, step: 1, unit: '滴/s', def: 4 }, { key: 'b', label: '漏斗内液面', min: 0, max: 100, step: 5, unit: '%', def: 60 }];
      if (variant === 'gas') return [{ key: 'a', label: '通气量', min: 0, max: 100, step: 5, unit: '%', def: 55 }, { key: 'b', label: '液体体积', min: 0, max: 100, step: 5, unit: '%', def: 50 }];
      if (variant === 'spin' || variant === 'stir') return [{ key: 'a', label: '转速', min: 0, max: 100, step: 5, unit: '%', def: 65 }, { key: 'b', label: '时间', min: 0, max: 10, step: 1, unit: 'min', def: 3 }];
      return [{ key: 'a', label: '液体体积', min: 0, max: 100, step: 1, unit: '%', def: 45 }, { key: 'b', label: '加热档位', min: 0, max: 100, step: 10, unit: '%', def: 0 }];
    },
    toggle: (variant) => (variant === 'drip' ? { key: 'on', label: '活塞', on: '打开', off: '关闭', def: true }
      : variant === 'gas' ? { key: 'on', label: '反应', on: '进行中', off: '停止', def: true }
        : variant === 'spin' || variant === 'stir' ? { key: 'on', label: '开关', on: '运行', off: '停止', def: true }
          : { key: 'on', label: '加热', on: '加热中', off: '常温', def: false }),
    compute: (variant, v) => {
      if (variant === 'drip') {
        return { rate: v.on ? v.a * 3 : 0, readouts: [{ label: '流量', value: num(v.on ? v.a * 3 : 0, 1), unit: 'mL/min' }, { label: '滴速', value: String(v.a), unit: '滴/s' }, { label: '状态', value: v.on ? '滴加中' : '活塞关闭' }] };
      }
      if (variant === 'gas') {
        return { rate: v.on ? Math.round(v.a * 0.8) : 0, readouts: [{ label: '气泡速率', value: String(v.on ? Math.round(v.a * 0.8) : 0), unit: '个/s' }, { label: '10 s 收集', value: num(v.on ? v.a * 0.6 : 0, 1), unit: 'mL' }, { label: '状态', value: v.on ? '通气反应中' : '停止' }] };
      }
      if (variant === 'spin') {
        const rpm = v.on ? Math.round(v.a * 120) : 0;
        return { rpm, readouts: [{ label: '转速', value: String(rpm), unit: 'r/min' }, { label: '相对离心力', value: num((rpm / 1000) ** 2 * 11.18, 1), unit: '×g' }, { label: '状态', value: v.on ? '离心分离中' : '停止' }] };
      }
      if (variant === 'stir') {
        const rpm = v.on ? Math.round(v.a * 18) : 0;
        return { rpm, readouts: [{ label: '转速', value: String(rpm), unit: 'r/min' }, { label: '搅拌时间', value: String(v.b), unit: 'min' }, { label: '状态', value: v.on ? '搅拌中' : '停止' }] };
      }
      const ml = Math.round(v.a * 2);
      const temp = v.on ? Math.round(25 + v.b * 0.75) : 25;
      return { ml, temp, readouts: [{ label: '液体体积', value: String(ml), unit: 'mL' }, { label: '温度', value: String(temp), unit: '°C' }, { label: '状态', value: temp >= 100 ? '沸腾' : v.on ? '加热中' : '常温' }] };
    },
    hint: (variant) => (variant === 'drip' ? '调节活塞与滴速，观察滴加流量变化。' : variant === 'gas' ? '气体通过洗气瓶/干燥管时鼓泡，通气量越大气泡越密。' : variant === 'spin' ? '转速越高，相对离心力越大，固液分离越快。' : variant === 'stir' ? '磁力搅拌子随磁场旋转，转速越快混合越充分。' : '调节液体体积与加热档位，观察液面、气泡与温度变化。'),
  },

  reagent: {
    controls: (variant) => {
      if (variant === 'indicator') return [{ key: 'a', label: '溶液 pH', min: 0, max: 14, step: 0.1, unit: '', def: 7 }, { key: 'b', label: '滴数', min: 1, max: 10, step: 1, unit: '滴', def: 3 }];
      if (variant === 'solid') return [{ key: 'a', label: '加入量', min: 0, max: 20, step: 0.5, unit: 'g', def: 5 }, { key: 'b', label: '温度', min: 0, max: 100, step: 1, unit: '°C', def: 25 }];
      return [{ key: 'a', label: '加入量', min: 0, max: 50, step: 1, unit: 'mL', def: 20 }, { key: 'b', label: '温度', min: 0, max: 100, step: 1, unit: '°C', def: 25 }];
    },
    toggle: () => ({ key: 'on', label: '振荡', on: '振荡中', off: '静置', def: false }),
    compute: (variant, v, sim) => {
      if (variant === 'indicator') {
        const tag = sim?.tag || '';
        let color = '#8E6BC9'; let name = '紫色';
        if (tag.includes('酚酞')) { color = v.a > 8.2 ? '#E0457B' : '#E9E4F0'; name = v.a > 8.2 ? '红色' : '无色'; }
        else if (tag.includes('甲基橙')) { if (v.a < 3.1) { color = '#E04B3A'; name = '红色'; } else if (v.a <= 4.4) { color = '#F08A3C'; name = '橙色'; } else { color = '#F2C84B'; name = '黄色'; } }
        else if (v.a < 5) { color = '#D9534F'; name = '红色'; } else if (v.a <= 8) { color = '#8E6BC9'; name = '紫色'; } else { color = '#3F7FD9'; name = '蓝色'; }
        return { color, colorName: name, readouts: [{ label: '溶液 pH', value: num(v.a, 1) }, { label: '指示剂颜色', value: name }, { label: '滴数', value: String(v.b), unit: '滴' }] };
      }
      const look = lookOf(sim?.tag || '');
      const solid = variant === 'solid';
      return {
        color: look.color, look: look.look, phase: look.phase, amount: v.a, temp: v.b,
        readouts: solid
          ? [{ label: '加入量', value: num(v.a, 1), unit: 'g' }, { label: '温度', value: String(v.b), unit: '°C' }, { label: '状态', value: v.on ? '振荡 / 分散' : look.look }]
          : [{ label: '加入量', value: num(v.a, 0), unit: 'mL' }, { label: '温度', value: String(v.b), unit: '°C' }, { label: '试剂', value: look.look }],
      };
    },
    hint: (variant, _out, sim) => (variant === 'indicator' ? `改变溶液 pH，观察${sim?.tag || '指示剂'}的颜色变化（变色范围内才显色）。` : '拖动滑块改变加入量与温度，观察液体颜色、体积与状态变化。'),
  },

  meter: {
    controls: (variant) => {
      if (variant === 'ec') return [{ key: 'a', label: '溶液浓度', min: 0, max: 0.1, step: 0.005, unit: 'mol/L', def: 0.02 }, { key: 'b', label: '温度', min: 0, max: 60, step: 1, unit: '°C', def: 25 }];
      if (variant === 'spectro') return [{ key: 'a', label: '溶液浓度', min: 0, max: 10, step: 0.2, unit: 'mg/L', def: 4 }, { key: 'b', label: '光程', min: 0.5, max: 2, step: 0.5, unit: 'cm', def: 1 }];
      if (variant === 'barometer') return [{ key: 'a', label: '海拔', min: 0, max: 3000, step: 50, unit: 'm', def: 500 }, { key: 'b', label: '气温', min: -10, max: 40, step: 1, unit: '°C', def: 20 }];
      return [{ key: 'a', label: '溶液 pH', min: 0, max: 14, step: 0.1, unit: '', def: 4.5 }, { key: 'b', label: '温度', min: 0, max: 60, step: 1, unit: '°C', def: 25 }];
    },
    toggle: () => null,
    compute: (variant, v) => {
      if (variant === 'ec') {
        const k = v.a * 10000 * (1 + 0.02 * (v.b - 25));
        return { k, display: num(k, 0), readouts: [{ label: '电导率', value: num(k, 1), unit: 'µS/cm' }, { label: '温度', value: String(v.b), unit: '°C' }, { label: '浓度', value: num(v.a, 3), unit: 'mol/L' }] };
      }
      if (variant === 'spectro') {
        const A = 0.085 * v.a * v.b;
        const T = 10 ** (-A) * 100;
        return { A, T, display: num(A, 3), readouts: [{ label: '吸光度 A', value: num(A, 3) }, { label: '透光率 T', value: num(T, 1), unit: '%' }, { label: '浓度', value: num(v.a, 1), unit: 'mg/L' }] };
      }
      if (variant === 'barometer') {
        const p = 101.325 * (1 - 2.25577e-5 * v.a) ** 5.25588 * (1 + (v.b - 20) * 0.0004);
        return { p, mmHg: p * 7.50062, display: num(p, 2), readouts: [{ label: '气压 p', value: num(p, 2), unit: 'kPa' }, { label: '气压', value: num(p * 7.50062, 0), unit: 'mmHg' }, { label: '海拔', value: String(v.a), unit: 'm' }] };
      }
      const E = 0.1984 * (v.b + 273.15) * (7 - v.a);
      return { E, display: num(v.a, 2), readouts: [{ label: 'pH 读数', value: num(v.a, 2) }, { label: '电极电位', value: num(E, 1), unit: 'mV' }, { label: '温度', value: String(v.b), unit: '°C' }] };
    },
    hint: (variant) => (variant === 'ph' ? 'pH 计通过电极电位测定溶液酸碱度，温度会影响电极斜率。' : variant === 'ec' ? '电导率随离子浓度增大而升高，并随温度升高而增大。' : variant === 'spectro' ? '朗伯—比尔定律 A = εcl：吸光度与浓度、光程成正比。' : '海拔越高、气温越低，大气压越低。'),
  },

  process: {
    controls: (variant) => {
      if (variant === 'hood' || variant === 'shower' || variant === 'eyewash') return [{ key: 'a', label: variant === 'hood' ? '排风量' : '水流量', min: 10, max: 100, step: 5, unit: '%', def: 60 }];
      const opt = OPT_TEMP[variant] ?? 320;
      return [{ key: 'a', label: '负荷 / 阀门开度', min: 10, max: 100, step: 5, unit: '%', def: 65 }, { key: 'b', label: '操作温度', min: 20, max: 500, step: 5, unit: '°C', def: opt }];
    },
    toggle: () => ({ key: 'on', label: '运行', on: '运行中', off: '待机', def: true }),
    compute: (variant, v) => {
      if (variant === 'hood' || variant === 'shower' || variant === 'eyewash') {
        return { flow: (v.a * 0.6) / 10, display: num(v.a * 0.6, 1), readouts: [{ label: '流量 / 风量', value: num(v.a * 0.6, 1), unit: 'm³/h' }, { label: '状态', value: v.on ? '运行中' : '待机' }, { label: '压差', value: String(Math.round(40 + v.a * 0.8)), unit: 'Pa' }] };
      }
      const opt = OPT_TEMP[variant] ?? 320;
      const eff = clamp(98 - ((v.b - opt) / 14) ** 2 * 1.2 - ((v.a - 68) / 16) ** 2 * 1.6, 12, 99);
      return { eff, display: num(eff, 0), readouts: [{ label: '效率 / 转化率', value: num(eff, 1), unit: '%' }, { label: '流量', value: num(v.a * 12, 0), unit: 'm³/h' }, { label: '操作温度', value: String(v.b), unit: '°C' }] };
    },
    hint: (variant) => {
      if (variant === 'hood') return '通风橱排风量越大，柜内有害气体浓度越低。';
      if (variant === 'shower' || variant === 'eyewash') return '紧急冲淋/洗眼装置：打开后立即出水冲洗。';
      const opt = OPT_TEMP[variant] ?? 320;
      return `存在最佳操作温度（约 ${opt} °C）：偏离最佳温度或负荷过低，效率/转化率都会下降。`;
    },
  },

  // ======================= 生物 =======================
  scope: {
    controls: (variant) => {
      if (variant === 'prep') return [{ key: 'a', label: '染液滴数', min: 0, max: 5, step: 1, unit: '滴', def: 1 }, { key: 'b', label: '盖玻片角度', min: 0, max: 45, step: 1, unit: '°', def: 25 }];
      if (variant === 'specimen') return [{ key: 'a', label: '放大倍率', min: 40, max: 400, step: 10, unit: '×', def: 100 }, { key: 'b', label: '视野亮度', min: 0, max: 100, step: 5, unit: '%', def: 60 }];
      if (variant === 'count') return [{ key: 'a', label: '稀释倍数', min: 1, max: 100, step: 1, unit: '倍', def: 10 }, { key: 'b', label: '计数格数', min: 1, max: 25, step: 1, unit: '格', def: 5 }];
      return [{ key: 'a', label: '物镜倍率', min: 4, max: 100, step: 1, unit: '×', def: 40 }, { key: 'b', label: '调焦旋钮', min: 0, max: 100, step: 1, unit: '', def: 18 }];
    },
    toggle: (variant) => (variant === 'prep' ? { key: 'on', label: '盖上盖玻片', on: '已盖上', off: '未盖', def: false } : null),
    compute: (variant, v, sim) => {
      if (variant === 'prep') {
        const clarity = clamp((v.on ? 55 : 15) + v.a * 10 - Math.max(0, v.a - 3) * 18 - (v.on ? Math.abs(v.b - 25) * 0.5 : 0), 0, 100);
        return { clarity, readouts: [{ label: '临时装片清晰度', value: num(clarity, 0), unit: '%' }, { label: '染液', value: String(v.a), unit: '滴' }, { label: '盖玻片', value: v.on ? `已盖（${v.b}°）` : '未盖' }] };
      }
      if (variant === 'specimen') {
        const tag = sim?.tag || '';
        const structure = tag.includes('洋葱') ? '细胞壁 · 液泡 · 细胞核' : tag.includes('水绵') ? '带状叶绿体 · 细胞核' : tag.includes('酵母') ? '细胞壁 · 芽体 · 液泡' : '杆状菌体 · 鞭毛';
        return { zoom: v.a, bright: v.b, structure, readouts: [{ label: '放大倍率', value: String(v.a), unit: '×' }, { label: '可见结构', value: structure }, { label: '视野亮度', value: String(v.b), unit: '%' }] };
      }
      if (variant === 'count') {
        const dots = clamp(Math.round(28 / Math.sqrt(v.a)) + 2, 2, 40);
        const perGrid = (dots * v.b) / 25;
        const conc = perGrid * 25 * v.a * 1e4;
        return { dots, perGrid, conc, readouts: [{ label: '每格细胞数', value: num(perGrid, 1) }, { label: '估算浓度', value: fmtSci(conc), unit: '个/mL' }, { label: '稀释倍数', value: `${v.a} 倍` }] };
      }
      const clarity = clamp(1 - Math.abs(v.b - 55) / 40, 0, 1);
      return { clarity, zoom: v.a, readouts: [{ label: '放大倍率', value: `${v.a} × 10`, unit: '倍' }, { label: '清晰度', value: num(clarity * 100, 0), unit: '%' }, { label: '状态', value: clarity > 0.85 ? '清晰' : clarity > 0.45 ? '略模糊' : '模糊' }] };
    },
    hint: (variant) => (variant === 'micro' ? '转动调焦旋钮至约 55，视野会由模糊变清晰；物镜倍率越大视野越暗。' : variant === 'prep' ? '滴加染液并盖上盖玻片（约 25° 放下），可减少气泡、提高清晰度。' : variant === 'count' ? '估算浓度 = 每格平均细胞数 × 25 × 稀释倍数 × 10⁴。' : '调节放大倍率与视野亮度，观察细胞形态与结构。'),
  },

  culture: {
    controls: (variant) => {
      if (variant === 'sterilize') return [{ key: 'a', label: '灭菌温度', min: 100, max: 130, step: 1, unit: '°C', def: 121 }, { key: 'b', label: '灭菌时间', min: 0, max: 40, step: 1, unit: 'min', def: 20 }];
      if (variant === 'fridge') return [{ key: 'a', label: '冷藏温度', min: -10, max: 10, step: 1, unit: '°C', def: 4 }, { key: 'b', label: '保存时间', min: 0, max: 72, step: 1, unit: 'h', def: 24 }];
      return [{ key: 'a', label: '培养温度', min: 20, max: 45, step: 1, unit: '°C', def: 37 }, { key: 'b', label: '培养时间', min: 0, max: 48, step: 1, unit: 'h', def: 12 }];
    },
    toggle: () => ({ key: 'on', label: '启动', on: '运行中', off: '待机', def: true }),
    compute: (variant, v) => {
      if (variant === 'sterilize') {
        const kill = clamp(Math.round(100 * Math.exp(-(((v.a - 121) / 6) ** 2)) * (v.b / 20) * (v.on ? 1 : 0.1)), 0, 100);
        return { kill, readouts: [{ label: '灭菌率', value: String(kill), unit: '%' }, { label: '温度', value: String(v.a), unit: '°C' }, { label: '时间', value: String(v.b), unit: 'min' }] };
      }
      if (variant === 'fridge') {
        const fresh = clamp(Math.round(100 - v.b * 0.6 - Math.abs(v.a - 4) * 4), 10, 100);
        return { fresh, readouts: [{ label: '保鲜度', value: String(fresh), unit: '%' }, { label: '温度', value: String(v.a), unit: '°C' }, { label: '保存时间', value: String(v.b), unit: 'h' }] };
      }
      const f = Math.exp(-(((v.a - 37) / 10) ** 2)) * (v.b / 36) * (v.on ? 1 : 0);
      if (variant === 'incubator') {
        const growth = clamp(Math.round(100 * f), 0, 100);
        const temp = v.a;
        return { growth, colonies: Math.round(growth * 3.2), temp, readouts: [{ label: '生长指数', value: String(growth), unit: '%' }, { label: '培养时间', value: String(v.b), unit: 'h' }, { label: '温度', value: String(temp), unit: '°C' }] };
      }
      const colonies = clamp(Math.round(240 * f), 0, 420);
      return { colonies, readouts: [{ label: '菌落数', value: String(colonies), unit: '个' }, { label: '培养时间', value: String(v.b), unit: 'h' }, { label: '温度', value: String(v.a), unit: '°C' }] };
    },
    hint: (variant) => (variant === 'sterilize' ? '高压蒸汽灭菌：121 °C 维持 20 min 可达到最佳灭菌效果。' : variant === 'fridge' ? '冷藏温度约 4 °C 时保鲜效果最好，时间越长保鲜度越低。' : '最适培养温度约 37 °C、时间越长菌落越多；温度偏离最适值生长明显变慢。'),
  },

  gel: {
    controls: (variant) => {
      if (variant === 'pcr') return [{ key: 'a', label: '循环数', min: 1, max: 40, step: 1, unit: '次', def: 30 }, { key: 'b', label: '退火温度', min: 50, max: 70, step: 1, unit: '°C', def: 58 }];
      if (variant === 'imager') return [{ key: 'a', label: '曝光时间', min: 0.1, max: 5, step: 0.1, unit: 's', def: 1.5 }, { key: 'b', label: '对比度', min: 0, max: 100, step: 5, unit: '%', def: 60 }];
      return [{ key: 'a', label: '电压', min: 20, max: 150, step: 5, unit: 'V', def: 80 }, { key: 'b', label: '电泳时间', min: 0, max: 60, step: 1, unit: 'min', def: 25 }];
    },
    toggle: () => ({ key: 'on', label: '运行', on: '运行中', off: '停止', def: true }),
    compute: (variant, v) => {
      if (variant === 'pcr') {
        const eff = Math.exp(-(((v.b - 58) / 7) ** 2));
        const band = clamp(Math.round(100 * (v.a / 32) * eff * (v.on ? 1 : 0.2)), 0, 100);
        const copies = 2 ** Math.min(v.a, 30);
        return { band, copies, readouts: [{ label: '目标条带亮度', value: String(band), unit: '%' }, { label: '循环数', value: String(v.a), unit: '次' }, { label: '产物量', value: `${fmtSci(copies)} 倍` }] };
      }
      if (variant === 'imager') {
        const bright = clamp(Math.round((v.on ? 1 : 0) * (v.a / 3) * 100 * (0.5 + v.b / 200)), 0, 100);
        return { bright, readouts: [{ label: '条带亮度', value: String(bright), unit: '%' }, { label: '曝光时间', value: num(v.a, 1), unit: 's' }, { label: '对比度', value: String(v.b), unit: '%' }] };
      }
      const migrate = v.on ? clamp(v.a * v.b * 0.0009, 0, 6) : 0;
      return { migrate, readouts: [{ label: '迁移距离', value: num(migrate, 2), unit: 'cm' }, { label: '电压', value: String(v.a), unit: 'V' }, { label: '电泳时间', value: String(v.b), unit: 'min' }] };
    },
    hint: (variant) => (variant === 'pcr' ? '循环数越多产物量越大；退火温度约 58 °C 时扩增效率最高。' : variant === 'imager' ? '曝光时间越长、对比度越高，条带越亮，但背景也越深。' : '电压越高、时间越长，DNA 片段迁移距离越大，条带分得越开。'),
  },

  genetics: {
    controls: () => [
      { key: 'a', label: '亲本 A 显性配子比例 p', min: 0, max: 100, step: 5, unit: '%', def: 50 },
      { key: 'b', label: '亲本 B 显性配子比例 q', min: 0, max: 100, step: 5, unit: '%', def: 50 },
    ],
    toggle: () => ({ key: 'on', label: '显性表现', on: '完全显性', off: '不完全显性', def: true }),
    compute: (variant, v) => {
      const p = v.a / 100;
      const q = v.b / 100;
      const AA = p * q;
      const Aa = p * (1 - q) + (1 - p) * q;
      const aa = (1 - p) * (1 - q);
      const dom = v.on ? AA + Aa : AA;
      const inter = v.on ? 0 : Aa;
      return {
        AA, Aa, aa, dom, inter, p, q,
        readouts: [
          { label: '显性表型 A_', value: num(dom * 100, 0), unit: '%' },
          { label: v.on ? '中间型' : '中间型 Aa', value: num(inter * 100, 0), unit: '%' },
          { label: '隐性表型 aa', value: num(aa * 100, 0), unit: '%' },
        ],
      };
    },
    hint: (variant) => {
      const s = variant === 'pea' ? '豌豆（高茎 / 矮茎）' : variant === 'corn' ? '玉米（非甜 / 甜）' : '果蝇（红眼 / 白眼）';
      return `${s}：调节双亲配子中显性基因比例，实时计算后代基因型与表型概率；关闭“完全显性”可观察不完全显性时的中间型。`;
    },
  },

  garden: {
    controls: (variant) => (variant === 'mutagen'
      ? [{ key: 'a', label: '诱变剂量', min: 0, max: 100, step: 5, unit: '%', def: 40 }, { key: 'b', label: '处理时间', min: 0, max: 60, step: 5, unit: 'min', def: 20 }]
      : [{ key: 'a', label: variant === 'drip' ? '阀门开度' : '光照强度', min: 0, max: 100, step: 5, unit: '%', def: 65 }, { key: 'b', label: variant === 'drip' ? '土壤墒情' : '水分供给', min: 0, max: 100, step: 5, unit: '%', def: 55 }]),
    toggle: () => ({ key: 'on', label: '启动', on: '运行中', off: '待机', def: true }),
    compute: (variant, v) => {
      if (variant === 'drip') {
        return { flow: v.a * 0.12, moisture: clamp(Math.round(v.a * 0.5 + v.b * 0.5), 0, 100), readouts: [{ label: '滴灌流量', value: num(v.on ? v.a * 0.12 : 0, 1), unit: 'L/h' }, { label: '土壤湿度', value: String(clamp(Math.round(v.on ? v.a * 0.5 + v.b * 0.5 : 0), 0, 100)), unit: '%' }, { label: '状态', value: v.on ? '滴灌中' : '待机' }] };
      }
      if (variant === 'mutagen') {
        const mutation = clamp(Math.round(v.a * 0.03 * (v.b / 20)), 0, 60);
        const survival = clamp(Math.round(100 - v.a * 0.35), 10, 100);
        return { mutation, survival, readouts: [{ label: '突变率', value: String(mutation), unit: '%' }, { label: '存活率', value: String(survival), unit: '%' }, { label: '处理时间', value: String(v.b), unit: 'min' }] };
      }
      const growth = clamp(Math.round(100 * Math.exp(-(((v.a - 70) / 45) ** 2)) * Math.exp(-(((v.b - 60) / 50) ** 2)) * (v.on ? 1 : 0.25)), 0, 100);
      return { growth, readouts: [{ label: '生长指数', value: String(growth), unit: '%' }, { label: '光照强度', value: String(v.a), unit: '%' }, { label: '水分供给', value: String(v.b), unit: '%' }] };
    },
    hint: (variant) => (variant === 'mutagen' ? '剂量越大、时间越长，突变率越高，但幼苗存活率随之下降。' : variant === 'drip' ? '滴灌系统按阀门开度供水，流量越大土壤湿度越高。' : '光照与水分都在中等偏上水平时，幼苗生长指数最高。'),
  },
};

const OPT_TEMP = { reactor: 430, electrolyzer: 85, column: 120, absorber: 45, exchanger: 120, compressor: 60, tank: 30, console: 420 };

// ---------------------------------------------------------------------------
// 参数初始化 / 清洗 / 计算
// ---------------------------------------------------------------------------
export function getSpec(kind) {
  return SIM_SPECS[kind] || null;
}

export function getControls(sim) {
  const spec = SIM_SPECS[sim?.kind];
  return spec ? spec.controls(sim.variant) : [];
}

export function getToggle(sim) {
  const spec = SIM_SPECS[sim?.kind];
  return spec && spec.toggle ? spec.toggle(sim.variant) : null;
}

export function defaultParams(kind, variant) {
  const spec = SIM_SPECS[kind];
  if (!spec) return { a: 0 };
  const p = {};
  for (const c of spec.controls(variant)) p[c.key] = c.def;
  const tg = spec.toggle ? spec.toggle(variant) : null;
  if (tg) p[tg.key] = tg.def;
  return p;
}

export function sanitizeParams(sim, raw) {
  const base = defaultParams(sim.kind, sim.variant);
  if (!raw || typeof raw !== 'object') return base;
  const out = { ...base };
  for (const c of getControls(sim)) {
    const val = Number(raw[c.key]);
    if (Number.isFinite(val)) out[c.key] = clamp(val, c.min, c.max);
  }
  const tg = getToggle(sim);
  if (tg && typeof raw[tg.key] === 'boolean') out[tg.key] = raw[tg.key];
  return out;
}

export function simulate(sim, rawValues) {
  const spec = SIM_SPECS[sim.kind];
  if (!spec) {
    return { readouts: [{ label: '状态', value: '待扩展' }] };
  }
  const values = { ...defaultParams(sim.kind, sim.variant), ...(rawValues || {}) };
  return spec.compute(sim.variant, values, sim) || { readouts: [] };
}

export function simHint(sim, out) {
  const spec = SIM_SPECS[sim?.kind];
  if (!spec || !spec.hint) return '';
  return spec.hint(sim.variant, out, sim);
}

export { num as formatNumber };
