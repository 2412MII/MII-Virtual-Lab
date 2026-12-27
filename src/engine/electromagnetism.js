// 电磁学引擎：可控磁场（大小/方向/均匀性/时变）、洛伦兹力、回旋加速器、安培力、霍尔效应。
import { clamp } from './physics.js';

export const FIELD_DIRS = [
  { id: 'out', label: '垂直纸面向外', symbol: 'dot', bz: 1, bx: 0, by: 0 },
  { id: 'in', label: '垂直纸面向里', symbol: 'cross', bz: -1, bx: 0, by: 0 },
  { id: 'up', label: '在纸面内向上', symbol: 'up', bz: 0, bx: 0, by: 1 },
  { id: 'down', label: '在纸面内向下', symbol: 'down', bz: 0, bx: 0, by: -1 },
  { id: 'right', label: '在纸面内向右', symbol: 'right', bz: 0, bx: 1, by: 0 },
  { id: 'left', label: '在纸面内向左', symbol: 'left', bz: 0, bx: -1, by: 0 },
];
export const FIELD_DIR_MAP = Object.fromEntries(FIELD_DIRS.map((d) => [d.id, d]));

export const fieldTimeValue = (field, t = 0) => {
  const base = field.B0;
  if (field.timeMode === 'linear') return clamp(base + field.rate * t, 0, 3.2);
  if (field.timeMode === 'sine') return clamp(base * (1 + 0.55 * Math.sin(2 * Math.PI * field.rate * t)), 0, 3.2);
  return base;
};
export const fieldTimeRate = (field, t = 0) => {
  if (field.timeMode === 'linear') return field.rate;
  if (field.timeMode === 'sine') return baseOrZero(field) * 0.55 * 2 * Math.PI * field.rate * Math.cos(2 * Math.PI * field.rate * t);
  return 0;
};
const baseOrZero = (field) => field.B0;

/** 非均匀磁场：左强右弱（局部倍率 1.65→0.45） */
export const spatialFactor = (field, xNorm = 0.5) => (field.uniform ? 1 : clamp(1.65 - 1.2 * clamp(xNorm, 0, 1), 0.45, 1.7));

/**
 * 实验室统一磁场接口
 * field = { B0, dir, uniform, timeMode, rate }
 * xNorm ∈ [0,1] 为水平位置（仅非均匀磁场使用）
 */
export function fieldAt(field, t = 0, xNorm = 0.5, yNorm = 0.5) {
  const dir = FIELD_DIR_MAP[field.dir] || FIELD_DIR_MAP.out;
  const sf = spatialFactor(field, xNorm);
  const B = fieldTimeValue(field, t) * sf;
  const dBdt = fieldTimeRate(field, t) * sf;
  return {
    B,
    dBdt,
    dir: dir.id,
    dirLabel: dir.label,
    symbol: dir.symbol,
    bx: dir.bx * B,
    by: dir.by * B,
    bz: dir.bz * B,
    sf,
    inPlane: dir.bz === 0,
    outOfPlane: dir.bz !== 0,
    density: B * 12,
  };
}

export const fieldSummary = (field, t = 0) => {
  const f = fieldAt(field, t, 0.5, 0.5);
  const modeLabel = field.timeMode === 'constant' ? '恒定' : field.timeMode === 'linear' ? '线性变化' : '正弦交变';
  return { ...f, modeLabel, distributionLabel: field.uniform ? '均匀磁场' : '梯度非均匀磁场' };
};

/** 洛伦兹力与圆周运动：q 以元电荷 e 为单位，m 以 10^-27 kg 为单位，v 以 10^6 m/s 为单位 */
export function lorentzOrbit({ q = 1, m = 1.67, v = 1.0, B = 0.5, dir = 'out' }) {
  const qe = 1.602176634e-19;
  const Q = q * qe;
  const mass = m * 1e-27;
  const vel = v * 1e6;
  const out = dir === 'out' || dir === 'in';
  if (!out || B <= 0) {
    return { deflect: false, radius: Infinity, period: 0, freq: 0, force: 0, clockwise: false, message: out ? '磁感应强度为 0，粒子做匀速直线运动' : '磁场在纸面内，请将方向设为“向外”或“向里”观察圆周运动（或重新放置粒子速度方向）' };
  }
  const radius = (mass * vel) / (Math.abs(Q) * B);
  const period = (2 * Math.PI * mass) / (Math.abs(Q) * B);
  const freq = 1 / period;
  const force = Math.abs(Q) * vel * B;
  const clockwise = (Q > 0 && dir === 'out') || (Q < 0 && dir === 'in');
  return { deflect: true, radius, period, freq, force, clockwise, qSI: Q, mass, vel, message: '洛伦兹力始终垂直于速度，粒子做匀速圆周运动' };
}

/** 回旋加速器简化模型：最大半径 R(m)、磁场 B(T)，粒子电荷 q·e、质量 m·10^-27 kg，加速电压 U(kV) */
export function cyclotronState({ q = 1, m = 1.67, B = 0.5, R = 0.5, U = 20 }) {
  const qe = 1.602176634e-19;
  const Q = Math.abs(q) * qe;
  const mass = m * 1e-27;
  const Uj = U * 1000;
  const eMax = ((Q * B * R) ** 2) / (2 * mass); // J
  const eMeV = eMax / (1.602176634e-13);
  const turns = eMax / (2 * Q * Uj);
  const freqMHz = (Q * B) / (2 * Math.PI * mass) / 1e6;
  const vExit = (Q * B * R) / mass;
  const valid = B > 0 && R > 0 && U > 0;
  return { eMax, eMeV, turns, freqMHz, vExit, valid, totalGainPerTurn: 2 * U };
}

/** 安培力：导线沿 x 轴（向右为正电流），F = I L × B */
export function ampereForce({ I = 2, L = 0.5, B = 0.5, dir = 'out' }) {
  const d = FIELD_DIR_MAP[dir] || FIELD_DIR_MAP.out;
  const Fx = 0;
  const Fy = -I * L * d.bz * B; // x × z = -y
  const Fz = I * L * d.by * B; // x × y = +z
  const mag = Math.hypot(Fx, Fy, Fz);
  let label = '不受安培力';
  if (mag > 1e-9) {
    if (Math.abs(Fy) > Math.abs(Fz)) label = Fy > 0 ? '竖直向上' : '竖直向下';
    else label = Fz > 0 ? '垂直纸面向外' : '垂直纸面向里';
  }
  const angle = d.bx !== 0 ? 0 : 90;
  return { Fx, Fy, Fz, magnitude: mag, label, angle, parallel: angle === 0 };
}

/** 霍尔效应：I(mA)、B(T，取垂直分量 bz)、d(mm)、载流子浓度 n(×10^20 m^-3)、carrier: 'electron' | 'hole' */
export function hallState({ I = 10, B = 0.5, bz = 1, dir = 'out', d = 2, n = 5, carrier = 'electron' }) {
  const e = 1.602176634e-19;
  if (!(dir === 'out' || dir === 'in') || B <= 0) {
    return { valid: false, UH: 0, RH: 0, upperSign: 0, upperLabel: '无霍尔电压', note: '霍尔元件要求磁场垂直于电流与电压方向，请将磁场设为“向外”或“向里”' };
  }
  const nSI = n * 1e20;
  const dSI = d * 1e-3;
  const Bs = (dir === 'in' ? -1 : 1) * B;
  const I_A = I * 1e-3; // 输入为 mA
  const UH = (I_A * B) / (nSI * e * dSI); // 取绝对值电压
  // B 向外、电流向右：电子载流子使上表面带正电；空穴载流子使上表面带负电。B 向里则相反。
  let upperSign;
  if (carrier === 'electron') upperSign = bz > 0 ? 1 : -1;
  else upperSign = bz > 0 ? -1 : 1;
  return {
    valid: true,
    UH,
    UHmV: UH * 1000,
    RH: 1 / (nSI * e),
    Bs,
    dSI,
    upperSign,
    upperLabel: upperSign > 0 ? '上表面电势高（带正电）' : '上表面电势低（带负电）',
    lowerSign: -upperSign,
    note: '载流子受洛伦兹力偏转，在侧面累积形成霍尔电压 U_H = IB/(nqd)',
  };
}
