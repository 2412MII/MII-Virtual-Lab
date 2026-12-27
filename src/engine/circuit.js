// 电学实验室：接线柱、导线校验与直流电路求解（纯函数，浏览器验收测试与单测共用）。
// 说明：这是高中教学级简化模型——导线/开关/电流表按 0.02 Ω 小电阻、电压表按 1 MΩ、电容器/变压器/三极管按直流断路处理。
import { DEVICE_STAGE_H, DEVICE_W } from '../utils/workbench.js';

export const WIRE_R = 0.02;
const R_SOURCE = 0.5;
const R_SWITCH = 0.02;
const R_AMMETER = 0.02;
const R_VOLTMETER = 1e6;
const R_MULTIMETER = 20;
const R_GALVANOMETER = 2;
const R_INDUCTOR = 0.5;

const twoPole = (leftLabel = '左接线柱', leftShort = '左', rightLabel = '右接线柱', rightShort = '右') => ([
  { id: 'a', label: leftLabel, short: leftShort, x: 52, y: 130 },
  { id: 'b', label: rightLabel, short: rightShort, x: 268, y: 130 },
]);

// 电学器材的接线柱定义：坐标为设备 SVG 的 viewBox（320×152）坐标，界面按比例映射到画布
export function terminalsFor(equip) {
  if (!equip || equip.lab !== 'phys-electric') return [];
  const name = equip.name || '';
  if (/滑动变阻器/.test(name)) {
    return [
      { id: 'TL', label: '上接线柱（左）', short: '上左', x: 52, y: 48 },
      { id: 'TR', label: '上接线柱（右）', short: '上右', x: 268, y: 48 },
      { id: 'BL', label: '下接线柱（左）', short: '下左', x: 52, y: 130 },
      { id: 'BR', label: '下接线柱（右）', short: '下右', x: 268, y: 130 },
    ];
  }
  if (/变压器/.test(name)) {
    return [
      { id: 'P1', label: '原线圈接线柱 a', short: '原a', x: 52, y: 46 },
      { id: 'P2', label: '原线圈接线柱 b', short: '原b', x: 52, y: 128 },
      { id: 'S1', label: '副线圈接线柱 c', short: '副c', x: 268, y: 46 },
      { id: 'S2', label: '副线圈接线柱 d', short: '副d', x: 268, y: 128 },
    ];
  }
  if (/三极管/.test(name)) {
    return [
      { id: 'e', label: '发射极 e', short: 'e', x: 110, y: 130 },
      { id: 'b', label: '基极 b', short: 'b', x: 160, y: 132 },
      { id: 'c', label: '集电极 c', short: 'c', x: 210, y: 130 },
    ];
  }
  if (/学生电源|电池组/.test(name)) return twoPole('正极 +', '正极', '负极 −', '负极');
  if (/开关|导线/.test(name)) return twoPole('左接线柱', '左', '右接线柱', '右');
  if (/电压表|电流表|灵敏电流计|多用电表/.test(name)) return twoPole('负接线柱 −', '负极', '正接线柱 +', '正极');
  return twoPole();
}

export function isElectricalEquipment(equip) {
  return Boolean(equip) && equip.lab === 'phys-electric';
}

export function terminalCenter(item, term) {
  return {
    x: item.x + ((term?.x ?? 0) / 320) * DEVICE_W,
    y: item.y + ((term?.y ?? 0) / 152) * DEVICE_STAGE_H,
  };
}

export function findTerminalAt(items, equipMap, x, y, radius = 30, excludeUid = null) {
  let best = null;
  for (const it of items || []) {
    if (excludeUid && it.uid === excludeUid) continue;
    const eq = equipMap.get(it.equipId);
    const terms = terminalsFor(eq);
    if (!terms.length) continue;
    for (const t of terms) {
      const p = terminalCenter(it, t);
      const d = Math.hypot(p.x - x, p.y - y);
      if (d <= radius && (!best || d < best.d)) best = { uid: it.uid, t: t.id, term: t, x: p.x, y: p.y, d };
    }
  }
  return best;
}

export function validateWire(wires, from, to) {
  if (!from || !to || !from.uid || !to.uid || !from.t || !to.t) return { ok: false, reason: '无效的接线柱' };
  if (from.uid === to.uid) {
    return { ok: false, reason: from.t === to.t ? '不能把接线柱连接到它自己' : '不能连接同一元件的两个接线柱' };
  }
  const dup = (wires || []).some((w) => {
    const a = w.a;
    const b = w.b;
    return (a.uid === from.uid && a.t === from.t && b.uid === to.uid && b.t === to.t)
      || (a.uid === to.uid && a.t === to.t && b.uid === from.uid && b.t === from.t);
  });
  if (dup) return { ok: false, reason: '这两个接线柱之间已经连接导线了' };
  return { ok: true, reason: '' };
}

export function classifyCircuit(equip) {
  const name = equip?.name || '';
  if (/学生电源|电池组/.test(name)) return 'source';
  if (/滑动变阻器/.test(name)) return 'rheostat';
  if (/变压器/.test(name)) return 'transformer';
  if (/电感线圈/.test(name)) return 'inductor';
  if (/电容器/.test(name)) return 'capacitor';
  if (/电动机/.test(name)) return 'motor';
  if (/二极管/.test(name)) return 'diode';
  if (/三极管/.test(name)) return 'transistor';
  if (/导线/.test(name)) return 'wire';
  if (/开关/.test(name)) return 'switch';
  if (/电压表/.test(name)) return 'voltmeter';
  if (/多用电表/.test(name)) return 'multimeter';
  if (/灵敏电流计/.test(name)) return 'galvanometer';
  if (/电流表/.test(name)) return 'ammeter';
  if (/小灯泡/.test(name)) return 'bulb';
  if (/电阻箱/.test(name)) return 'resistor';
  return 'resistor';
}

// 接入闭合电路时，属性面板只保留真正影响电路的那个滑杆（其余参数在未接线时仍完整显示）
export function circuitControlKeys(equip) {
  const cls = classifyCircuit(equip);
  if (cls === 'source') return ['a'];
  if (['bulb', 'resistor', 'rheostat', 'motor', 'diode', 'inductor'].includes(cls)) return ['b'];
  return [];
}

// 该类型在接入电路时是否保留开关（只有真正的开关与二极管极性有意义）
export function circuitUsesToggle(equip) {
  return ['switch', 'diode'].includes(classifyCircuit(equip));
}

function resistorOf(cls, Rraw, on) {
  const R = Number.isFinite(Rraw) ? Rraw : 20;
  switch (cls) {
    case 'bulb':
    case 'resistor':
    case 'motor':
      return Math.max(0.5, R);
    case 'diode':
      return on ? Math.max(2, R) : Infinity;
    case 'switch':
      return on ? R_SWITCH : Infinity;
    case 'wire':
      return WIRE_R;
    case 'ammeter':
      return R_AMMETER;
    case 'voltmeter':
      return R_VOLTMETER;
    case 'multimeter':
      return R_MULTIMETER;
    case 'galvanometer':
      return R_GALVANOMETER;
    case 'inductor':
      return R_INDUCTOR;
    default:
      return Infinity;
  }
}

// 高斯消元（列主元）求解 A x = b；奇异列按 0 处理
function solveLinear(A, b) {
  const n = b.length;
  const M = A.map((row, i) => [...row, b[i]]);
  for (let col = 0; col < n; col += 1) {
    let piv = col;
    for (let r = col + 1; r < n; r += 1) if (Math.abs(M[r][col]) > Math.abs(M[piv][col])) piv = r;
    if (Math.abs(M[piv][col]) < 1e-14) continue;
    if (piv !== col) { const tmp = M[col]; M[col] = M[piv]; M[piv] = tmp; }
    const pv = M[col][col];
    for (let r = col + 1; r < n; r += 1) {
      const f = M[r][col] / pv;
      if (f === 0) continue;
      for (let c = col; c <= n; c += 1) M[r][c] -= f * M[col][c];
    }
  }
  const x = new Array(n).fill(0);
  for (let r = n - 1; r >= 0; r -= 1) {
    const pv = M[r][r];
    if (Math.abs(pv) < 1e-14) { x[r] = 0; continue; }
    let s = M[r][n];
    for (let c = r + 1; c < n; c += 1) s -= M[r][c] * x[c];
    x[r] = s / pv;
  }
  return x;
}

/**
 * 节点电压法（MNA）求解直流电路。
 * @returns {{ nets: Record<string, object>, wireCurrents: Record<string, number> }}
 *   nets[uid] = { cls, I, U, P, live, wired, connected, on }
 */
export function solveCircuit(items, equipMap, wires) {
  const empty = { nets: {}, wireCurrents: {} };
  if (!Array.isArray(items) || !Array.isArray(wires) || !wires.length) return empty;

  const nodeKeys = [];
  const nodeIndex = new Map();
  const ensureNode = (key) => {
    if (!nodeIndex.has(key)) { nodeIndex.set(key, nodeKeys.length); nodeKeys.push(key); }
    return nodeIndex.get(key);
  };

  const devices = [];
  const deviceByUid = new Map();
  for (const it of items) {
    const eq = equipMap.get(it.equipId);
    const terms = terminalsFor(eq);
    if (!terms.length) continue;
    const nodes = {};
    for (const t of terms) nodes[t.id] = ensureNode(`${it.uid}:${t.id}`);
    const d = { it, eq, cls: classifyCircuit(eq), nodes };
    devices.push(d);
    deviceByUid.set(it.uid, d);
  }
  if (!devices.length) return empty;

  const validWires = wires.filter((w) => w && w.a && w.b && deviceByUid.has(w.a.uid) && deviceByUid.has(w.b.uid)
    && deviceByUid.get(w.a.uid).nodes[w.a.t] !== undefined
    && deviceByUid.get(w.b.uid).nodes[w.b.t] !== undefined);
  if (!validWires.length) return empty;

  const resistors = [];
  const vsources = [];
  const addR = (n1, n2, R) => {
    if (n1 === undefined || n2 === undefined || n1 === n2) return;
    if (!Number.isFinite(R) || R <= 0) return;
    resistors.push({ n1, n2, R });
  };

  // 导线：0.02 Ω 小电阻，这样能直接算出每根导线上的电流
  const wireEdges = [];
  for (const w of validWires) {
    const da = deviceByUid.get(w.a.uid);
    const db = deviceByUid.get(w.b.uid);
    const n1 = da.nodes[w.a.t];
    const n2 = db.nodes[w.b.t];
    if (n1 === undefined || n2 === undefined || n1 === n2) continue;
    addR(n1, n2, WIRE_R);
    wireEdges.push({ id: w.id, n1, n2 });
  }

  for (const d of devices) {
    const { it, cls, nodes } = d;
    const p = it.p || {};
    const U = Number.isFinite(p.a) ? p.a : 6;
    const Rraw = Number.isFinite(p.b) ? p.b : 20;
    const on = p.on !== false;
    d.on = on;
    if (cls === 'source') {
      const nInt = ensureNode(`${it.uid}:int`);
      addR(nodes.a, nInt, R_SOURCE);
      vsources.push({ np: nInt, nm: nodes.b, V: U, uid: it.uid });
      d.R = Infinity;
    } else if (cls === 'rheostat') {
      const R = Math.max(0.5, Rraw);
      const W = ensureNode(`${it.uid}:W`);
      addR(nodes.BL, W, R / 2);
      addR(W, nodes.BR, R / 2);
      addR(nodes.TL, W, R_SWITCH * 2);
      addR(nodes.TR, W, R_SWITCH * 2);
      d.W = W;
      d.R = R;
    } else if (cls === 'capacitor' || cls === 'transformer' || cls === 'transistor') {
      d.R = Infinity;
    } else {
      const R = resistorOf(cls, Rraw, on);
      if (Number.isFinite(R)) addR(nodes.a, nodes.b, R);
      d.R = R;
    }
  }

  // 每个连通分量选一个参考节点（0 V），支持多个互不相连的子电路同时求解
  const parent = nodeKeys.map((_, i) => i);
  const find = (i) => {
    let r = i;
    while (parent[r] !== r) { parent[r] = parent[parent[r]]; r = parent[r]; }
    return r;
  };
  const union = (a, b) => { const ra = find(a); const rb = find(b); if (ra !== rb) parent[rb] = ra; };
  for (const r of resistors) union(r.n1, r.n2);
  for (const s of vsources) union(s.np, s.nm);

  const refByRoot = new Map();
  for (let i = 0; i < nodeKeys.length; i += 1) {
    const root = find(i);
    if (!refByRoot.has(root)) refByRoot.set(root, i);
  }
  const isRef = (i) => refByRoot.get(find(i)) === i;
  const unknown = new Map();
  for (let i = 0; i < nodeKeys.length; i += 1) if (!isRef(i)) unknown.set(i, unknown.size);
  const nU = unknown.size;
  const nS = vsources.length;
  const size = nU + nS;
  if (size === 0) return empty;

  const A = Array.from({ length: size }, () => new Array(size).fill(0));
  const b = new Array(size).fill(0);
  const kOf = (i) => (isRef(i) ? -1 : unknown.get(i));
  for (const r of resistors) {
    const g = 1 / r.R;
    const a = kOf(r.n1);
    const c = kOf(r.n2);
    if (a >= 0) A[a][a] += g;
    if (c >= 0) A[c][c] += g;
    if (a >= 0 && c >= 0) { A[a][c] -= g; A[c][a] -= g; }
  }
  vsources.forEach((s, k) => {
    const row = nU + k;
    const a = kOf(s.np);
    const c = kOf(s.nm);
    if (a >= 0) { A[a][row] += 1; A[row][a] += 1; }
    if (c >= 0) { A[c][row] -= 1; A[row][c] -= 1; }
    b[row] = s.V;
  });
  const x = solveLinear(A, b);
  const nodeV = (i) => (i === undefined || isRef(i) ? 0 : (x[unknown.get(i)] || 0));

  const wireCurrents = {};
  for (const e of wireEdges) {
    const cur = (nodeV(e.n1) - nodeV(e.n2)) / WIRE_R;
    wireCurrents[e.id] = Number.isFinite(cur) ? Math.abs(cur) : 0;
  }

  const sourceCurrent = new Map();
  vsources.forEach((s, k) => { sourceCurrent.set(s.uid, Math.abs(x[nU + k] || 0)); });

  const nets = {};
  for (const d of devices) {
    const { it, cls, nodes, on } = d;
    const V = (id) => (nodes[id] === undefined ? 0 : nodeV(nodes[id]));
    let I = 0;
    let U = 0;
    if (cls === 'source') {
      U = Math.abs(V('a') - V('b'));
      I = sourceCurrent.get(it.uid) || 0;
    } else if (cls === 'rheostat') {
      const vs = ['TL', 'TR', 'BL', 'BR'].map(V);
      U = Math.max(...vs) - Math.min(...vs);
      const wv = nodeV(d.W);
      I = Math.max(
        Math.abs((V('BL') - wv) / (d.R / 2)),
        Math.abs((V('BR') - wv) / (d.R / 2)),
        Math.abs((V('TL') - wv) / (R_SWITCH * 2)),
        Math.abs((V('TR') - wv) / (R_SWITCH * 2)),
      );
    } else if (cls === 'transformer') {
      U = Math.max(Math.abs(V('P1') - V('P2')), Math.abs(V('S1') - V('S2')));
      I = 0;
    } else if (cls === 'transistor') {
      const vs = ['e', 'b', 'c'].map(V);
      U = Math.max(...vs) - Math.min(...vs);
      I = 0;
    } else {
      U = Math.abs(V('a') - V('b'));
      I = Number.isFinite(d.R) ? U / d.R : 0;
    }
    if (!Number.isFinite(I)) I = 0;
    if (!Number.isFinite(U)) U = 0;
    let wired = 0;
    for (const w of validWires) if (w.a.uid === it.uid || w.b.uid === it.uid) wired += 1;
    const P = U * I;
    nets[it.uid] = {
      cls,
      I,
      U,
      P,
      live: I > 0.004,
      wired,
      connected: wired >= 2,
      on,
    };
  }
  return { nets, wireCurrents };
}

const f = (v, d = 2) => (Number.isFinite(v) ? Number(v).toFixed(d) : (0).toFixed(d));
const ro = (label, value, unit) => ({ label, value, unit });

// 接入导线后，属性面板改为显示电路实测读数（不再显示独立演示公式的结果）
export function circuitReadouts(equip, sim, net) {
  if (!equip || !sim || sim.kind !== 'circuit' || !net) return null;
  const { cls, I = 0, U = 0, P = 0, live = false, connected = false, wired = 0, on = true } = net;
  switch (cls) {
    case 'source':
      return [ro('输出电流 I', f(I), 'A'), ro('端电压 U', f(U), 'V'), ro('输出功率 P', f(P), 'W')];
    case 'bulb':
      return [ro('实际电流 I', f(I, 3), 'A'), ro('两端电压 U', f(U), 'V'), ro('实际功率 P', f(P), 'W')];
    case 'switch':
      return [ro('通过电流 I', f(I), 'A'), ro('两端电压 U', f(U), 'V'), ro('状态', on ? (live ? '闭合 · 导通' : '闭合（无电流）') : '断开')];
    case 'ammeter':
      return [ro('示数 I', f(I, 3), 'A'), ro('两端电压 U', f(U, 3), 'V'), ro('状态', connected ? '接入电路' : '未接入')];
    case 'galvanometer':
      return [ro('示数 I', f(I, 3), 'A'), ro('两端电压 U', f(U, 2), 'V'), ro('状态', connected ? '接入电路' : '未接入')];
    case 'voltmeter':
      return [ro('示数 U', f(U, 2), 'V'), ro('通过电流 I', f(I, 4), 'A'), ro('状态', connected ? '并联接入' : '未接入')];
    case 'multimeter':
      return [ro('电流 I', f(I, 3), 'A'), ro('电压 U', f(U, 2), 'V'), ro('状态', connected ? '接入电路' : '未接入')];
    case 'motor':
      return [ro('电流 I', f(I, 3), 'A'), ro('端电压 U', f(U, 2), 'V'), ro('电功率 P', f(P, 2), 'W')];
    case 'rheostat':
      return [ro('通过电流 I', f(I, 3), 'A'), ro('两端电压 U', f(U, 2), 'V'), ro('电功率 P', f(P, 2), 'W')];
    case 'resistor':
    case 'inductor':
      return [ro('电流 I', f(I, 3), 'A'), ro('电压 U', f(U, 2), 'V'), ro('电功率 P', f(P, 2), 'W')];
    case 'diode':
      return [ro('电流 I', f(I, 3), 'A'), ro('电压 U', f(U, 2), 'V'), ro('状态', !on ? '反向接入 · 截止' : live ? '正向导通' : '正向接入 · 未导通')];
    case 'capacitor':
      return [ro('两端电压 U', f(U, 2), 'V'), ro('电流 I', f(I, 2), 'A'), ro('状态', wired ? '隔直流' : '未接线')];
    case 'transformer':
      return [ro('原线圈电压 U₁', f(U, 2), 'V'), ro('副线圈电压 U₂', '0.00', 'V'), ro('状态', '直流不工作')];
    case 'transistor':
      return [ro('电压 U', f(U, 2), 'V'), ro('电流 I', '0.00', 'A'), ro('状态', '截止（简化模型）')];
    default:
      return [ro('电流 I', f(I), 'A'), ro('电压 U', f(U), 'V'), ro('状态', connected ? (live ? '通路' : '断路') : '未接线')];
  }
}
