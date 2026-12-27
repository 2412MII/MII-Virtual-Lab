// 电学引擎：直流电路、电容器充放电、电磁感应、变压器与电动机简化模型。
import { clamp } from './physics.js';

/** 伏安法测电阻：电池内阻 r、定值电阻 R、滑动变阻器接入 R0、电压表内阻 Rv、电流表内阻 Ra */
export function ohmCircuit({ E = 6, r = 0.5, R = 10, R0 = 0, Rv = 3000, closed = true }) {
  if (!closed) return { I: 0, U: 0, Rm: R, P: 0, Rtotal: Infinity, Uterminal: E, Rpar: R };
  const Rpar = (R * Rv) / (R + Rv);
  const Rtotal = r + 0.1 + R0 + Rpar;
  const I = E / Rtotal;
  const U = I * Rpar;
  return { I, U, Rm: Rpar, P: I * I * Rpar, Rtotal, Uterminal: E - I * r, Rpar };
}

/** 电容器充放电单步（解析解，数值稳定） */
export function capacitorStep(state, { E, R, C, mode }, dt) {
  const tau = R * C;
  const k = Math.exp(-dt / Math.max(tau, 1e-6));
  if (mode === 'charge') {
    const Vc = E + (state.Vc - E) * k;
    const I = ((E - Vc) / R) * 1000; // mA
    return { ...state, Vc, I, t: state.t + dt, tau };
  }
  const Vc = state.Vc * k;
  const I = (-Vc / R) * 1000;
  return { ...state, Vc, I, t: state.t + dt, tau };
}

/** 磁体往复运动产生正弦交变感应电动势（简化发电机/电磁感应模型） */
export function inductionAC({ t = 0, N = 500, B = 0.5, A = 0.012, f = 0.8, x0 = 0.25, R = 10, polarity = 1 }) {
  const omega = 2 * Math.PI * f;
  const peakEmf = N * B * A * omega * x0 * polarity;
  const emf = peakEmf * Math.cos(omega * t);
  const flux = N * B * A * Math.sin(omega * t) * polarity;
  const current = emf / R;
  return { emf, current, flux, peakEmf, peakI: peakEmf / R, omega, phase: omega * t };
}

/** 理想变压器（含简化耦合系数与桥式整流） */
export function transformerState({ U1 = 12, N1 = 400, N2 = 100, f = 50, Rload = 20, coupling = 1, rectifier = true, t = 0 }) {
  const ratio = N2 / N1;
  const k = clamp(coupling, 0, 1.25);
  const U2 = U1 * ratio * k;
  const I2 = U2 / Rload;
  const P2 = U2 * I2;
  const P1 = P2 / 0.92;
  const I1 = U1 > 0 ? P1 / U1 : 0;
  const omega = 2 * Math.PI * f;
  return { ratio, U2, I2, P1, P2, I1, omega, rmsAC: U2, rmsRect: rectifier ? U2 * 0.9 : null, efficiency: 0.92 / Math.max(k, 0.35) > 1 ? 0.92 : 0.92 };
}

/** 直流电动机简化模型：反电动势与机械特性 */
export function dcMotor({ U = 6, R = 2, k = 0.045, loadTorque = 0.01 }) {
  const omega0 = (U / k) * 0.96;
  let omega = 0;
  for (let i = 0; i < 400; i += 1) {
    const I = (U - k * omega) / R;
    const alpha = (k * I - loadTorque - 0.00005 * omega) / 0.02;
    omega = Math.max(0, omega + alpha * 0.008);
  }
  const I = (U - k * omega) / R;
  return { omega, rpm: (omega * 60) / (2 * Math.PI), I, torque: k * I, backEmf: k * omega, Pout: k * I * omega, Pin: U * I };
}
