// 物理引擎：几何光学、波动声学、热学、理想气体与经典力学（纯函数，可单测）。
export const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
export const round = (v, digits = 2) => {
  if (!Number.isFinite(v)) return v;
  const p = 10 ** digits;
  return Math.round((v + Number.EPSILON) * p) / p;
};
const RAD = Math.PI / 180;

/** 薄透镜成像（实像 v>0，虚像 v<0；凹透镜 f<0） */
export function thinLens(u, f, ho = 6) {
  const eps = 1e-6;
  if (Math.abs(u - f) < 0.02) {
    return { v: Infinity, hi: Infinity, m: Infinity, real: false, inverted: false, parallel: true, nature: '不成像（折射光平行射出）', application: '探照灯 / 平行光准直', law: 'u = f，折射光平行射出，既不成实像也不成虚像' };
  }
  const v = (u * f) / (u - f);
  const m = Math.abs(v / u);
  const hi = -(v / u) * ho;
  const real = v > 0;
  const inverted = hi < 0;
  let nature;
  let application;
  if (f < 0) {
    nature = '正立、缩小的虚像';
    application = '近视眼镜';
  } else if (u > 2 * f + eps) {
    nature = '倒立、缩小的实像';
    application = '照相机 / 人眼';
  } else if (Math.abs(u - 2 * f) <= 0.15) {
    nature = '倒立、等大的实像';
    application = '测焦距';
  } else if (u > f + eps) {
    nature = '倒立、放大的实像';
    application = '投影仪 / 幻灯机';
  } else {
    nature = '正立、放大的虚像';
    application = '放大镜';
  }
  const law = f < 0
    ? '凹透镜对光有发散作用，无论物距多大都成正立、缩小的虚像'
    : u > 2 * f ? 'u > 2f，像距 f < v < 2f，成倒立缩小实像'
      : Math.abs(u - 2 * f) <= 0.15 ? 'u = 2f，像距 v = 2f，成倒立等大实像'
        : u > f ? 'f < u < 2f，像距 v > 2f，成倒立放大实像'
          : 'u < f，像与物同侧，成正立放大虚像';
  return { v, hi, m, real, inverted, parallel: false, nature, application, law };
}

/** 反射与折射（斯涅尔定律 + 菲涅尔反射率） */
export function reflectionRefraction(n1, n2, theta1Deg) {
  const t1 = clamp(theta1Deg, 0, 89.5) * RAD;
  const sin2 = (n1 / n2) * Math.sin(t1);
  const critical = n1 > n2 ? Math.asin(n2 / n1) / RAD : null;
  if (Math.abs(sin2) > 1) {
    return { theta1: theta1Deg, theta2: null, reflected: theta1Deg, critical, totalInternal: true, reflectance: 1, transmittance: 0, sin2 };
  }
  const t2 = Math.asin(clamp(sin2, -1, 1));
  const c1 = Math.cos(t1);
  const c2 = Math.cos(t2);
  const rs = ((n1 * c1 - n2 * c2) / (n1 * c1 + n2 * c2)) ** 2;
  const rp = ((n2 * c1 - n1 * c2) / (n2 * c1 + n1 * c2)) ** 2;
  const R = clamp((rs + rp) / 2, 0, 1);
  return { theta1: theta1Deg, theta2: t2 / RAD, reflected: theta1Deg, critical, totalInternal: false, reflectance: R, transmittance: 1 - R, sin2 };
}

/** 一端封闭空气柱共鸣（驻波） */
export function resonanceState(freq, tubeLength, amplitude = 60, speed = 340) {
  const lambda = speed / freq;
  const harmonics = [1, 3, 5].map((k) => ({ n: (k + 1) / 2, length: (k * lambda) / 4 }));
  let best = harmonics[0];
  let minDiff = Infinity;
  harmonics.forEach((h) => {
    const d = Math.abs(tubeLength - h.length);
    if (d < minDiff) { minDiff = d; best = h; }
  });
  const gain = Math.exp(-((minDiff / 0.035) ** 2));
  const secondGain = Math.exp(-((minDiff / 0.12) ** 2));
  const db = clamp(38 + amplitude * 0.3 + 30 * gain + 8 * secondGain - 8, 30, 98);
  return { lambda, harmonics, resonantLength: best.length, harmonic: best.n, detuning: minDiff, gain, db };
}

/** 比热容：dT = P·dt / (m·c) */
export function heatStep(temp, power, mass, specificHeat, dt, ambient = 20, lossK = 0.012) {
  const net = power - lossK * (temp - ambient);
  return temp + (net * dt) / (mass * specificHeat);
}

/** 一维热传导显式差分（铜/铝/铁/玻璃棒） */
export function conductionStep(temps, dt, { diffusivity, length, n = 24, hot = 100, cold = 0 }) {
  const dx = length / (n - 1);
  const r = (diffusivity * dt) / (dx * dx);
  const next = temps.slice();
  next[0] = hot;
  next[n - 1] = cold;
  const safeR = Math.min(r, 0.45);
  for (let i = 1; i < n - 1; i += 1) {
    next[i] = temps[i] + safeR * (temps[i - 1] - 2 * temps[i] + temps[i + 1]);
  }
  return next;
}

/** 理想气体状态方程：p(kPa) = nRT / V(L) */
export function idealGas({ n, V, T }) {
  const R = 8.314;
  const p = (n * R * T) / V;
  const density = (n * 0.029) / (V / 1000);
  const vrms = Math.sqrt((3 * R * T) / 0.029);
  return { p, density, vrms, PV: p * V, nRT: n * R * T };
}

/** 单摆：四阶龙格—库塔积分（非线性摆 + 微弱阻尼） */
export function pendulumStep(state, dt, { L, g, damping = 0.02, drive = 0 }) {
  const deriv = (s) => ({ th: s.om, om: -(g / L) * Math.sin(s.th) - damping * s.om + drive });
  const { th, om } = state;
  const k1 = deriv({ th, om });
  const k2 = deriv({ th: th + 0.5 * dt * k1.th, om: om + 0.5 * dt * k1.om });
  const k3 = deriv({ th: th + 0.5 * dt * k2.th, om: om + 0.5 * dt * k2.om });
  const k4 = deriv({ th: th + dt * k3.th, om: om + dt * k3.om });
  return {
    th: th + (dt / 6) * (k1.th + 2 * k2.th + 2 * k3.th + k4.th),
    om: om + (dt / 6) * (k1.om + 2 * k2.om + 2 * k3.om + k4.om),
  };
}
export const pendulumPeriod = (L, g) => 2 * Math.PI * Math.sqrt(L / g);

/** 弹簧振子（简谐近似） */
export function springOscillator(t, { m, k, A }) {
  const omega = Math.sqrt(k / m);
  const x = A * Math.cos(omega * t);
  const v = -A * omega * Math.sin(omega * t);
  const a = -omega * omega * x;
  const K = 0.5 * m * v * v;
  const U = 0.5 * k * x * x;
  return { omega, x, v, a, K, U, E: K + U, period: (2 * Math.PI) / omega, vmax: A * omega, amax: A * omega * omega };
}

/** 斜面下滑 + 一维碰撞 */
export function inclineCollision({ angleDeg, mu, height, m1, m2, e = 0.6, g = 9.8, length = 1.8 }) {
  const th = angleDeg * RAD;
  const sin = Math.sin(th);
  const cos = Math.cos(th);
  const accel = g * (sin - mu * cos);
  const slideDist = Math.min(length, height / Math.max(sin, 0.08));
  const v1 = accel > 0 ? Math.sqrt(2 * accel * slideDist) : 0;
  const tSlide = accel > 0 ? Math.sqrt((2 * slideDist) / accel) : Infinity;
  const after = collision(m1, v1, m2, 0, e);
  const pBefore = m1 * v1;
  const pAfter = m1 * after.v1 + m2 * after.v2;
  return { accel, u1: v1, u2: 0, tSlide, slideDist, ...after, pBefore, pAfter, energyBefore: 0.5 * m1 * v1 * v1, energyAfter: 0.5 * m1 * after.v1 ** 2 + 0.5 * m2 * after.v2 ** 2 };
}
export function collision(m1, u1, m2, u2, e = 1) {
  const v1 = ((m1 - e * m2) * u1 + (1 + e) * m2 * u2) / (m1 + m2);
  const v2 = ((m2 - e * m1) * u2 + (1 + e) * m1 * u1) / (m1 + m2);
  return { v1, v2 };
}
