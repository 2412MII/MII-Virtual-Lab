// 2D 刚体物理引擎（纯函数核心，用于声光热力实验室）：
// - 重力、固定子步积分（1/120 s）、速度/位置阻尼与限速
// - 凸多边形（矩形、斜面三角形等）与圆形碰撞体：SAT 分离轴检测 + 顺序冲量解算（恢复系数、库仑摩擦、位置修正）
// - 画布左右/顶部墙壁与地面碰撞；地面/接触摩擦；静止判定与休眠（可被运动物体唤醒，支持堆叠）
// - 被拖拽的元件由外部同步位置并作为运动学刚体参与碰撞，可推动其他元件
// 所有刚体为平移刚体（碰撞体局部坐标以元件左上角 item.x/item.y 为原点）。
import { collidersFor } from './colliders.js';

export const PHYSICS_GROUND_GAP = 36; // 地面线距画布底部的像素
const SUBSTEP = 1 / 120;
const MAX_DT = 0.05;
const MAX_SPEED = 1650;

function colliderArea(c) {
  if (c.type === 'circle') return Math.PI * c.r * c.r;
  let a = 0;
  const pts = c.pts;
  for (let i = 0; i < pts.length; i += 1) {
    const p1 = pts[i];
    const p2 = pts[(i + 1) % pts.length];
    a += p1.x * p2.y - p2.x * p1.y;
  }
  return Math.abs(a) / 2;
}

// 为物理实验室的每个元件创建刚体（质量按碰撞箱面积估算，桌子等重物质量更大）
export function createBodies(items, equipMap, simMap) {
  const bodies = [];
  for (const it of items || []) {
    const equip = equipMap.get(it.equipId);
    const sim = simMap.get(it.equipId);
    if (!equip || !sim || equip.lab !== 'phys-wave') continue;
    const p = it.p || {};
    const colliders = collidersFor(equip, sim, p);
    if (!colliders.length) continue;
    const area = colliders.reduce((s, c) => s + colliderArea(c), 0);
    const name = equip.name || '';
    // 质量：桌子/斜面/大件仪器明显重于小物件，保证桌面承重与堆叠稳定
    let mass;
    if (/桌子/.test(name)) mass = 60;
    else if (/斜面|气垫导轨/.test(name)) mass = 28;
    else if (/铁架台|光具座|示波器|托盘天平/.test(name)) mass = 16;
    else if (/小车/.test(name)) mass = 3.2;
    else mass = Math.max(0.8, area / 900);
    let restitution = 0.12;
    let friction = 0.3;
    if (/桌子/.test(name)) {
      restitution = 0.02;
      friction = Number.isFinite(p.b) ? Math.min(0.9, Math.max(0.02, p.b)) : 0.4;
    } else if (/斜面/.test(name)) {
      restitution = 0.03;
      // 斜面的动摩擦因数直接取滑杆 b
      friction = Number.isFinite(p.b) ? Math.min(0.8, Math.max(0.02, p.b)) : 0.15;
    } else if (/气垫导轨/.test(name)) {
      restitution = 0.02;
      friction = 0.02; // 气垫导轨近似无摩擦
    } else if (/小车/.test(name)) {
      restitution = 0.08;
      friction = 0.08;
    } else if (/砝码/.test(name)) {
      restitution = 0.06;
      friction = 0.3;
    } else if (/凸透镜|凹透镜|三棱镜|光栅|偏振片/.test(name)) {
      restitution = 0.2;
      friction = 0.22;
    } else if (/铁架台|光具座|示波器|托盘天平/.test(name)) {
      restitution = 0.03;
      friction = 0.45;
    } else if (/单摆/.test(name)) {
      restitution = 0.22;
      friction = 0.25;
    }
    bodies.push({
      uid: it.uid,
      x: it.x,
      y: it.y,
      vx: 0,
      vy: 0,
      mass,
      invMass: 1 / mass,
      restitution,
      friction,
      colliders,
      sleeping: false,
      restTime: 0,
      touched: false,
      held: false,
    });
  }
  return bodies;
}

/* ------------------------------ 几何工具 ------------------------------ */
function worldPts(b, c) {
  return c.pts.map((p) => ({ x: p.x + b.x, y: p.y + b.y }));
}

function centroid(pts) {
  let x = 0;
  let y = 0;
  for (const p of pts) { x += p.x; y += p.y; }
  return { x: x / pts.length, y: y / pts.length };
}

function polyAxes(pts) {
  const axes = [];
  for (let i = 0; i < pts.length; i += 1) {
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    const ex = b.x - a.x;
    const ey = b.y - a.y;
    const len = Math.hypot(ex, ey) || 1;
    axes.push({ x: -ey / len, y: ex / len });
  }
  return axes;
}

function projectPoly(pts, ax) {
  let min = Infinity;
  let max = -Infinity;
  for (const p of pts) {
    const v = p.x * ax.x + p.y * ax.y;
    if (v < min) min = v;
    if (v > max) max = v;
  }
  return { min, max };
}

export function bodyBounds(b) {
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const c of b.colliders) {
    if (c.type === 'circle') {
      const cx = b.x + c.x;
      const cy = b.y + c.y;
      if (cx - c.r < minX) minX = cx - c.r;
      if (cx + c.r > maxX) maxX = cx + c.r;
      if (cy - c.r < minY) minY = cy - c.r;
      if (cy + c.r > maxY) maxY = cy + c.r;
    } else {
      for (const p of c.pts) {
        const x = p.x + b.x;
        const y = p.y + b.y;
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  return { minX, maxX, minY, maxY };
}

/* ---------------------------- 碰撞检测（A→B 法线） ---------------------------- */
function circleCircle(A, cA, B, cB) {
  const ax = A.x + cA.x;
  const ay = A.y + cA.y;
  const bx = B.x + cB.x;
  const by = B.y + cB.y;
  let dx = bx - ax;
  let dy = by - ay;
  let dist = Math.hypot(dx, dy);
  const sum = cA.r + cB.r;
  if (dist >= sum) return null;
  if (dist < 1e-6) { dx = 0; dy = -1; dist = 0; } else { dx /= dist; dy /= dist; }
  return { nx: dx, ny: dy, pen: sum - dist };
}

// 法线从多边形指向圆
function polyCircle(polyBody, pc, circleBody, cc) {
  const pts = worldPts(polyBody, pc);
  const cx = circleBody.x + cc.x;
  const cy = circleBody.y + cc.y;
  const center = centroid(pts);
  let minOverlap = Infinity;
  let nx = 0;
  let ny = 0;
  for (const ax of polyAxes(pts)) {
    const P = projectPoly(pts, ax);
    const cv = cx * ax.x + cy * ax.y;
    const cmin = cv - cc.r;
    const cmax = cv + cc.r;
    const overlap = Math.min(P.max, cmax) - Math.max(P.min, cmin);
    if (overlap <= 0) return null;
    if (overlap < minOverlap) {
      minOverlap = overlap;
      let ox = ax.x;
      let oy = ax.y;
      if ((cx - center.x) * ox + (cy - center.y) * oy < 0) { ox = -ox; oy = -oy; }
      nx = ox;
      ny = oy;
    }
  }
  return { nx, ny, pen: minOverlap };
}

function polyPoly(A, cA, B, cB) {
  const pa = worldPts(A, cA);
  const pb = worldPts(B, cB);
  const ca = centroid(pa);
  const cb = centroid(pb);
  let minOverlap = Infinity;
  let nx = 0;
  let ny = 0;
  const axes = [...polyAxes(pa), ...polyAxes(pb)];
  for (const ax of axes) {
    const P = projectPoly(pa, ax);
    const Q = projectPoly(pb, ax);
    const overlap = Math.min(P.max, Q.max) - Math.max(P.min, Q.min);
    if (overlap <= 0) return null;
    if (overlap < minOverlap) {
      minOverlap = overlap;
      let ox = ax.x;
      let oy = ax.y;
      if ((cb.x - ca.x) * ox + (cb.y - ca.y) * oy < 0) { ox = -ox; oy = -oy; }
      nx = ox;
      ny = oy;
    }
  }
  return { nx, ny, pen: minOverlap };
}

function collidePair(A, cA, B, cB) {
  if (cA.type === 'circle' && cB.type === 'circle') return circleCircle(A, cA, B, cB);
  if (cA.type === 'circle') {
    const hit = polyCircle(B, cB, A, cA);
    return hit ? { nx: -hit.nx, ny: -hit.ny, pen: hit.pen } : null;
  }
  if (cB.type === 'circle') return polyCircle(A, cA, B, cB);
  return polyPoly(A, cA, B, cB);
}

/* ---------------------------- 碰撞响应 ---------------------------- */
function resolveContact(A, B, hit, allowRestitution) {
  const { nx, ny, pen } = hit;
  const speedA = Math.hypot(A.vx, A.vy);
  const speedB = Math.hypot(B.vx, B.vy);

  // 被拖拽物体（运动学障碍，不传递速度）：接触即唤醒睡眠物体；运动物体也会唤醒睡眠物体
  if (A.sleeping && (B.held || (!B.sleeping && speedB > 18))) { A.sleeping = false; A.restTime = 0; }
  if (B.sleeping && (A.held || (!A.sleeping && speedA > 18))) { B.sleeping = false; B.restTime = 0; }

  // 睡眠中的物体视为临时静态体（被慢速物体依靠时保持稳定）
  const invA = (A.held || A.sleeping) ? 0 : A.invMass;
  const invB = (B.held || B.sleeping) ? 0 : B.invMass;
  const invSum = invA + invB;
  if (invSum <= 0) return;

  const slop = 0.15;
  if (pen > slop) {
    const corr = ((pen - slop) / invSum) * 0.8;
    A.x -= nx * corr * invA;
    A.y -= ny * corr * invA;
    B.x += nx * corr * invB;
    B.y += ny * corr * invB;
  }

  const rvx = B.vx - A.vx;
  const rvy = B.vy - A.vy;
  const vn = rvx * nx + rvy * ny;
  if (vn < 0) {
    let e = Math.min(A.restitution, B.restitution);
    if (!allowRestitution || vn > -75) e = 0;
    const j = (-(1 + e) * vn) / invSum;
    A.vx -= nx * j * invA;
    A.vy -= ny * j * invA;
    B.vx += nx * j * invB;
    B.vy += ny * j * invB;

    let tx = rvx - vn * nx;
    let ty = rvy - vn * ny;
    const tl = Math.hypot(tx, ty);
    if (tl > 1e-4) {
      tx /= tl;
      ty /= tl;
      const mu = Math.sqrt(A.friction * B.friction);
      let jt = -tl / invSum;
      const maxF = mu * j;
      if (jt < -maxF) jt = -maxF;
      else if (jt > maxF) jt = maxF;
      A.vx -= tx * jt * invA;
      A.vy -= ty * jt * invA;
      B.vx += tx * jt * invB;
      B.vy += ty * jt * invB;
    }

    if (A.invMass > 0) A.touched = true;
    if (B.invMass > 0) B.touched = true;
    if (A.sleeping && Math.hypot(A.vx, A.vy) > 8) { A.sleeping = false; A.restTime = 0; }
    if (B.sleeping && Math.hypot(B.vx, B.vy) > 8) { B.sleeping = false; B.restTime = 0; }
  } else if (A.invMass > 0) {
    A.touched = true;
  } else if (B.invMass > 0) {
    B.touched = true;
  }
}

function applyBounds(b, env, h) {
  const { width, groundY, gravity } = env;
  const bb = bodyBounds(b);
  if (bb.maxY > groundY) {
    b.y -= (bb.maxY - groundY);
    if (b.vy > 0) b.vy = b.vy > 80 ? -b.vy * b.restitution : 0;
    // 地面库仑摩擦：Δv = μgΔt
    const dv = b.friction * gravity * h;
    if (Math.abs(b.vx) <= dv) b.vx = 0;
    else b.vx -= Math.sign(b.vx) * dv;
    b.touched = true;
  }
  if (bb.minX < 0) {
    b.x -= bb.minX;
    if (b.vx < 0) b.vx = -b.vx * b.restitution;
    b.touched = true;
  }
  if (bb.maxX > width) {
    b.x -= bb.maxX - width;
    if (b.vx > 0) b.vx = -b.vx * b.restitution;
    b.touched = true;
  }
  if (bb.minY < 0) {
    b.y -= bb.minY;
    if (b.vy < 0) b.vy = -b.vy * b.restitution;
    b.touched = true;
  }
}

function substep(bodies, h, env) {
  const { heldUid, gravity } = env;
  for (const b of bodies) {
    b.held = b.uid === heldUid;
    b.touched = false;
    if (b.held || b.sleeping) continue;
    b.vy += gravity * h;
    b.vx *= 0.9995;
    b.vy *= 0.9995;
    const sp = Math.hypot(b.vx, b.vy);
    if (sp > MAX_SPEED) {
      const k = MAX_SPEED / sp;
      b.vx *= k;
      b.vy *= k;
    }
    b.x += b.vx * h;
    b.y += b.vy * h;
  }

  for (const b of bodies) {
    if (b.invMass === 0 || b.held || b.sleeping) continue;
    applyBounds(b, env, h);
  }

  for (let iter = 0; iter < 2; iter += 1) {
    for (let i = 0; i < bodies.length; i += 1) {
      const A = bodies[i];
      for (let j = i + 1; j < bodies.length; j += 1) {
        const B = bodies[j];
        if (A.held && B.held) continue;
        if (A.sleeping && B.sleeping) continue;
        for (const cA of A.colliders) {
          for (const cB of B.colliders) {
            const hit = collidePair(A, cA, B, cB);
            if (hit) resolveContact(A, B, hit, iter === 0);
          }
        }
      }
    }
  }

  for (const b of bodies) {
    if (b.invMass === 0 || b.held || b.sleeping) continue;
    applyBounds(b, env, h);
  }

  for (const b of bodies) {
    if (b.invMass === 0) continue;
    if (b.held) { b.sleeping = false; b.restTime = 0; continue; }
    const speed = Math.hypot(b.vx, b.vy);
    // 阈值取小值：静止在水平面/桌面的物体速度≈0 会休眠；而在斜面上仍有下滑加速度（每个子步切向速度 > 阈值）时会继续滑动
    if (b.touched && speed < 1.8) {
      b.restTime += h;
      if (speed < 0.85) { b.vx = 0; b.vy = 0; }
      if (b.restTime > 0.16) {
        b.sleeping = true;
        b.vx = 0;
        b.vy = 0;
        b.restTime = 0;
      }
    } else {
      b.restTime = 0;
      if (speed > 12) b.sleeping = false;
    }
  }
}

/**
 * 推进物理世界一帧。
 * @param {Array} bodies createBodies 产生的刚体数组（原地更新位置/速度）
 * @param {number} dt 经过时间（秒）
 * @param {{width:number,height:number,groundY:number,gravity?:number,heldUid?:string|null}} opts
 * @returns {boolean} 是否仍有活动刚体（未睡眠或正被拖动）
 */
export function stepPhysics(bodies, dt, opts = {}) {
  const env = {
    width: opts.width || 960,
    groundY: opts.groundY != null ? opts.groundY : (opts.height || 640) - PHYSICS_GROUND_GAP,
    gravity: opts.gravity != null ? opts.gravity : 1500,
    heldUid: opts.heldUid || null,
  };
  let remaining = Math.min(Math.max(dt || 0, 0), MAX_DT);
  if (remaining <= 0) return bodies.some((b) => b.held || !b.sleeping);
  while (remaining > 1e-6) {
    const h = Math.min(SUBSTEP, remaining);
    substep(bodies, h, env);
    remaining -= h;
  }
  let active = false;
  for (const b of bodies) if (b.held || !b.sleeping) { active = true; break; }
  return active;
}
