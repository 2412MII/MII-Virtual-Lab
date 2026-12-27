// 力学元件碰撞箱（局部坐标：以元件左上角为原点的设备像素，宽 224 × 高 106 的舞台区域，不含名称行）。
// 坐标换算自渲染器使用的 320×152 viewBox；碰撞箱与画面外形对应，供 physics2d 引擎与“显示碰撞箱”叠加层共用。
import { DEVICE_STAGE_H, DEVICE_W } from '../utils/workbench.js';

export const T = {
  SX: DEVICE_W / 320,
  SY: DEVICE_STAGE_H / 152,
};

const clampN = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

const boxVB = (x, y, w, h) => ({
  type: 'poly',
  pts: [
    { x: x * T.SX, y: y * T.SY },
    { x: (x + w) * T.SX, y: y * T.SY },
    { x: (x + w) * T.SX, y: (y + h) * T.SY },
    { x: x * T.SX, y: (y + h) * T.SY },
  ],
});

const circleVB = (cx, cy, r) => ({ type: 'circle', x: cx * T.SX, y: cy * T.SY, r: r * T.SX });

const polyVB = (pts) => ({ type: 'poly', pts: pts.map(([x, y]) => ({ x: x * T.SX, y: y * T.SY })) });

// 实验桌几何（viewBox 单位）：桌面长度随控制项 a（60–160 cm）变化，供渲染器与碰撞箱共用
export function tableGeometry(v = {}) {
  const len = clampN(Number.isFinite(v.a) ? v.a : 120, 60, 160);
  const topW = 150 + ((len - 60) / 100) * 72;
  const topH = 13;
  const topY = 56;
  const legW = 15;
  const legTop = topY + topH;
  const legBottom = 140;
  const left = 160 - topW / 2;
  const right = 160 + topW / 2;
  return {
    len,
    topX: left,
    topY,
    topW,
    topH,
    legW,
    legTop,
    legBottom,
    leftLegX: left + 16,
    rightLegX: right - 16 - legW,
  };
}

// 斜面楔形（三角形）碰撞体：倾角随控制项 a 变化，外形与 InclineSim 的 polygon 完全一致
export function rampGeometry(v = {}) {
  const theta = ((Number.isFinite(v.a) ? v.a : 25) * Math.PI) / 180;
  const run = 298 - 24;
  const rise = Math.min(102, Math.max(22, Math.tan(theta) * run));
  return { x0: 24, x1: 298, baseY: 132, rise, angleDeg: Number.isFinite(v.a) ? v.a : 25 };
}

/**
 * 某件物理实验室器材的碰撞体列表（局部 px，可多个：如桌子的桌面 + 两条桌腿）。
 * @param {object} equip 器材数据
 * @param {object} sim   resolveSim 结果
 * @param {object} p     当前参数
 * @returns {Array<{type:'poly', pts:Array<{x:number,y:number}>}|{type:'circle', x:number, y:number, r:number}>}
 */
export function collidersFor(equip, sim, p = {}) {
  const name = equip?.name || '';
  const kind = sim?.kind || '';
  const variant = sim?.variant || '';
  const has = (...keys) => keys.some((k) => name.includes(k));

  if (kind === 'table' || has('桌子')) {
    const g = tableGeometry(p);
    return [
      boxVB(g.topX, g.topY, g.topW, g.topH),
      boxVB(g.leftLegX, g.legTop, g.legW, g.legBottom - g.legTop),
      boxVB(g.rightLegX, g.legTop, g.legW, g.legBottom - g.legTop),
    ];
  }

  if (kind === 'wave') {
    if (variant === 'box') return [boxVB(56, 86, 198, 50)];
    if (variant === 'oscilloscope') return [boxVB(64, 16, 192, 124)];
    if (variant === 'generator') return [boxVB(50, 42, 168, 92)];
    if (variant === 'mic') return [boxVB(134, 28, 56, 116)];
    if (variant === 'slm') return [boxVB(120, 54, 80, 86)];
    if (variant === 'collector') return [boxVB(54, 36, 212, 100)];
    // 音叉主体
    return [boxVB(46, 34, 48, 104)];
  }

  if (kind === 'optics') {
    if (variant === 'prism') return [polyVB([[150, 28], [200, 118], [100, 118]])];
    if (variant === 'grating') return [boxVB(130, 24, 18, 104)];
    if (variant === 'polar') return [circleVB(96, 78, 40), circleVB(224, 78, 40)];
    if (variant === 'bench') return [boxVB(22, 112, 276, 24)];
    if (variant === 'screen') return [boxVB(118, 28, 30, 110)];
    if (variant === 'source') return [boxVB(116, 56, 88, 88)];
    if (variant === 'laser') return [boxVB(42, 62, 144, 42)];
    if (variant === 'convex' || variant === 'concave') return [boxVB(131, 34, 38, 88)];
    // 兼容旧的 lens 变体
    return [boxVB(44, 28, 164, 96)];
  }

  if (kind === 'oscillator') {
    if (variant === 'spring') return [boxVB(124, 6, 72, 118)];
    if (variant === 'pendulum') {
      const len = Math.max(44, Math.min(102, 30 + (Number.isFinite(p.a) ? p.a : 1) * 46));
      return [boxVB(120, 6, 80, 14), circleVB(160, 18 + len, 12)];
    }
    return [boxVB(110, 6, 100, 112)];
  }

  if (kind === 'stand') {
    const hPx = (Math.max(30, Math.min(80, Number.isFinite(p.a) ? p.a : 50)) / 80) * 104;
    const rodTop = 134 - hPx;
    const armPx = 18 + ((Math.max(10, Math.min(40, Number.isFinite(p.b) ? p.b : 25)) - 10) / 30) * 70;
    return [
      boxVB(52, 128, 212, 14),
      boxVB(162, rodTop, 22, 134 - rodTop),
      boxVB(184, rodTop + 4, 24 + armPx, 18),
    ];
  }

  if (kind === 'cart') return [boxVB(88, 78, 144, 56)];

  if (kind === 'incline') {
    const g = rampGeometry(p);
    return [polyVB([[g.x0, g.baseY], [g.x1, g.baseY], [g.x1, g.baseY - g.rise]])];
  }

  if (kind === 'airtrack') {
    return [polyVB([[20, 132], [40, 100], [280, 100], [300, 132]])];
  }

  if (kind === 'pulley') {
    return [boxVB(132, 28, 56, 56), boxVB(112, 76, 42, 66), boxVB(166, 76, 42, 66)];
  }

  if (kind === 'ticker') return [boxVB(54, 32, 130, 92)];

  if (kind === 'photogate') {
    return [boxVB(106, 28, 22, 104), boxVB(194, 28, 22, 104), boxVB(88, 126, 142, 16), boxVB(222, 26, 86, 76)];
  }

  if (kind === 'measure') {
    return [boxVB(36, 28, 240, 96)];
  }

  if (kind === 'scale') {
    if (variant === 'pan') return [boxVB(78, 46, 164, 96)];
    if (variant === 'weights') return [boxVB(88, 62, 144, 72)];
    if (variant === 'springscale') return [boxVB(128, 6, 64, 140)];
    if (variant === 'forcer') return [boxVB(86, 42, 128, 104)];
    return [boxVB(88, 8, 126, 114)];
  }

  if (kind === 'thermal') {
    if (variant === 'gas') return [boxVB(38, 52, 202, 56), circleVB(282, 80, 23)];
    if (variant === 'calorimeter') return [boxVB(96, 52, 128, 88)];
    if (variant === 'heater') return [boxVB(36, 24, 200, 112)];
    if (has('温度计')) return [boxVB(144, 14, 32, 130)];
    // 化学热学器具 / 其它 thermo
    return [boxVB(110, 18, 156, 114)];
  }

  if (kind === 'meter') {
    // 气压计：机箱 + 表盘
    return [boxVB(20, 32, 132, 98), circleVB(212, 82, 47)];
  }

  return [boxVB(72, 28, 176, 88)];
}
