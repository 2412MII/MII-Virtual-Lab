// 工作区「设备联动」纯函数：器材识别、斜面下滑物理、放下时的联动结算。
// 由 LabWorkbench 调用，tests/links.test.js 逐项验证。
import { reagentLook } from './simRegistry.js';
import { CARD_H, CARD_PAD, CARD_W, clampCardPosition } from '../utils/workbench.js';

export const DROPPER_CAPACITY = 6; // 胶头滴管一次吸取的液体体积（mL）
export const DROPPER_DOSE = 2; // 每次向容器滴加的液体体积（mL）
export const RAMP_LENGTH_M = 1.2; // 教学用斜面长度（m）

const HEATABLE_RE = /(烧杯|试管|烧瓶|锥形瓶)/;
const NOT_HEATABLE_RE = /(量筒|容量瓶|试管架|离心管)/;

export const isCartEquipment = (eq) => Boolean(eq) && eq.name.includes('小车');
export const isRampEquipment = (eq) => Boolean(eq) && /(斜面|气垫导轨)/.test(eq.name);
export const isLampEquipment = (eq) => Boolean(eq) && /(酒精灯|本生灯)/.test(eq.name);
export const isDropperEquipment = (eq) => Boolean(eq) && eq.name === '胶头滴管';
export const isReagentBottleEquipment = (eq, sim) => Boolean(eq && sim) && sim.kind === 'reagent' && sim.variant === 'base';
export const isHeatableContainer = (eq, sim) => Boolean(eq && sim)
  && sim.kind === 'vessel' && sim.variant === 'liquid'
  && HEATABLE_RE.test(eq.name) && !NOT_HEATABLE_RE.test(eq.name);

// 小车在斜面上的运动学：a = g(sinθ − μcosθ)，L 固定 1.2 m，T = √(2L/a)
// 气垫导轨（mode = 'airtrack'）：气膜近似无摩擦，小车以滑杆 b 的速度匀速通过
export function rampRide(params = {}, g = 9.8, mode = 'incline') {
  const L = RAMP_LENGTH_M;
  if (mode === 'airtrack') {
    const v = Number.isFinite(params.b) ? Math.max(0.05, params.b) : 0.8;
    return { a: 0, L, T: L / v, vEnd: v, moving: params.on !== false, uniform: true };
  }
  const theta = ((Number.isFinite(params.a) ? params.a : 25) * Math.PI) / 180;
  const mu = Number.isFinite(params.b) ? params.b : 0.15;
  const a0 = g * (Math.sin(theta) - mu * Math.cos(theta));
  const a = a0 > 0.02 ? a0 : 0;
  const T = a > 0 ? Math.sqrt((2 * L) / a) : 0;
  return { a, L, T, vEnd: a * T, moving: a > 0, uniform: false };
}

// 导轨类型：斜面 / 气垫导轨
export const rampModeOf = (equip) => (equip && /气垫导轨/.test(equip.name) ? 'airtrack' : 'incline');

// 根据导轨器材自动选择模型计算下滑/滑行运动学
export function rideMetrics(equip, params = {}, g = 9.8) {
  return rampRide(params, g, rampModeOf(equip));
}

const shortName = (name) => String(name || '').replace(/（.*?）/g, '').trim();

// 点到矩形的最短距离平方（点在矩形内为 0），用于判断落点最靠近哪件器材
function distToRect(point, rect) {
  if (!point || !rect) return Infinity;
  const dx = Math.max(rect.x - point.x, 0, point.x - (rect.x + rect.w));
  const dy = Math.max(rect.y - point.y, 0, point.y - (rect.y + rect.h));
  return dx * dx + dy * dy;
}

/**
 * 在拖拽结束时结算「放下互动」。纯函数：不修改入参，返回待应用的动作计划。
 * @param {object}   args.dragged      被拖放器材 { uid, x, y, p, carry }
 * @param {object}   args.draggedEquip 被拖放器材数据
 * @param {object}   args.draggedSim   被拖放器材装置 { kind, variant, tag }
 * @param {object}   args.draggedRect  被拖放器材当前占位 { x, y, w, h }
 * @param {Array}    args.targets      其他器材 [{ item, equip, sim, rect }]
 * @param {object}   [args.point]      松手时指针在画布内的坐标 { x, y }；提供时把重叠的多个目标中离指针最近的作为主目标
 * @returns {{ addLinks: Array, absorb: object|null, drip: object|null }}
 */
export function resolveDropInteractions({ dragged, draggedEquip, draggedSim, draggedRect, targets = [], point = null }) {
  const plan = { addLinks: [], absorb: null, drip: null };
  if (!dragged || !draggedEquip || !draggedRect) return plan;
  const hits = targets
    .filter((t) => t && t.item && t.rect && rectsOverlap(draggedRect, t.rect, 24, 24))
    .map((t) => ({ t, d: distToRect(point, t.rect) }));
  if (hits.length === 0) return plan;

  // 重叠多个目标时：有指针坐标就取离指针最近的一个；否则取第一个
  const pick = (scored) => {
    if (scored.length === 0) return null;
    if (!point) return scored[0];
    return scored.reduce((best, cur) => (cur.d < best.d ? cur : best), scored[0]);
  };
  const nearestAmong = (predicate) => pick(hits.filter((s) => predicate(s.t)));

  // 1) 胶头滴管：在试剂瓶上吸液；携带液体时在容器上滴加
  if (isDropperEquipment(draggedEquip)) {
    const carry = dragged.carry && dragged.carry.volume > 0 ? dragged.carry : null;
    const bottle = nearestAmong((t) => isReagentBottleEquipment(t.equip, t.sim));
    const container = nearestAmong((t) => isHeatableContainer(t.equip, t.sim));
    const useContainer = Boolean(container) && Boolean(carry) && (!bottle || container.d <= bottle.d);
    if (useContainer) {
      const dose = Math.min(DROPPER_DOSE, carry.volume);
      const remain = carry.volume - dose;
      plan.drip = {
        targetUid: container.t.item.uid,
        targetName: container.t.equip.name,
        dose,
        additive: { name: carry.name, color: carry.color, look: carry.look },
        nextCarry: remain > 0 ? { ...carry, volume: remain } : null,
        remain,
      };
    } else if (bottle) {
      const look = reagentLook(bottle.t.equip.name);
      plan.absorb = {
        bottleUid: bottle.t.item.uid,
        bottleName: bottle.t.equip.name,
        carry: {
          name: shortName(bottle.t.equip.name),
          fullName: bottle.t.equip.name,
          look: look.look,
          color: look.color,
          volume: DROPPER_CAPACITY,
        },
      };
    }
    return plan;
  }

  // 2) 小车 ↔ 斜面/气垫导轨：形成下滑联动
  if (isCartEquipment(draggedEquip)) {
    const ramp = nearestAmong((t) => isRampEquipment(t.equip));
    if (ramp) plan.addLinks.push({ type: 'ride', cartUid: dragged.uid, rampUid: ramp.t.item.uid });
    return plan;
  }
  if (isRampEquipment(draggedEquip)) {
    const cart = nearestAmong((t) => isCartEquipment(t.equip));
    if (cart) plan.addLinks.push({ type: 'ride', cartUid: cart.t.item.uid, rampUid: dragged.uid });
    return plan;
  }

  // 3) 酒精灯/本生灯 ↔ 可加热容器：形成加热联动
  if (isLampEquipment(draggedEquip)) {
    const c = nearestAmong((t) => isHeatableContainer(t.equip, t.sim));
    if (c) plan.addLinks.push({ type: 'heat', lampUid: dragged.uid, containerUid: c.t.item.uid });
    return plan;
  }
  if (isHeatableContainer(draggedEquip, draggedSim)) {
    const lamp = nearestAmong((t) => isLampEquipment(t.equip));
    if (lamp) plan.addLinks.push({ type: 'heat', lampUid: lamp.t.item.uid, containerUid: dragged.uid });
  }
  return plan;
}

// 两个矩形是否重叠到足够程度（避免擦边误触）
export function rectsOverlap(a, b, minW = 24, minH = 24) {
  if (!a || !b) return false;
  const ox = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
  const oy = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
  return ox >= minW && oy >= minH;
}

/**
 * 联动完成后把参与器材停靠到目标旁边（右 / 左 / 下 / 上优先），避免两张紧凑卡片叠在一起。
 * 返回新位置 { x, y }，始终夹在画布内。
 */
export function dockBeside(items, targetUid, movingUid, canvasW, canvasH) {
  const list = Array.isArray(items) ? items : [];
  const target = list.find((it) => it.uid === targetUid);
  if (!target) return null;
  const w = Number.isFinite(canvasW) && canvasW > 0 ? canvasW : 960;
  const h = Number.isFinite(canvasH) && canvasH > 0 ? canvasH : 640;
  const gap = 14;
  const maxX = Math.max(CARD_PAD, w - CARD_W - CARD_PAD);
  const maxY = Math.max(CARD_PAD, h - CARD_H - CARD_PAD);
  const fits = (p) => p.x >= CARD_PAD && p.x <= maxX && p.y >= CARD_PAD && p.y <= maxY;
  const hitsOther = (p) => list.some((it) => it.uid !== movingUid && it.uid !== targetUid
    && p.x < it.x + CARD_W && p.x + CARD_W > it.x && p.y < it.y + CARD_H && p.y + CARD_H > it.y);
  const candidates = [
    { x: target.x + CARD_W + gap, y: target.y },
    { x: target.x - CARD_W - gap, y: target.y },
    { x: target.x, y: target.y + CARD_H + gap },
    { x: target.x, y: target.y - CARD_H - gap },
  ];
  const chosen = candidates.find((p) => fits(p) && !hitsOther(p))
    || candidates.find(fits)
    || { x: target.x + CARD_W + gap, y: target.y };
  return clampCardPosition(chosen.x, chosen.y, w, h, CARD_W, CARD_H);
}
