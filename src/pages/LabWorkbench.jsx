import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft, ArrowUpRight, Beaker, Box, Cable, CircuitBoard, Eraser, Factory, FlaskConical,
  Layers, Magnet, Microscope, NotebookPen, Pause, Play, Plus, RotateCcw, Search,
  Sprout, Trash2, Waves, X,
} from 'lucide-react';
import { BrandMark } from '../components/BrandMark.jsx';
import { EquipIcon } from '../components/EquipIcon.jsx';
import { SimPanel, SimStage } from '../components/SimStage.jsx';
import { LAB_GROUPS, LABS, LAB_ORDER } from '../data/labs.js';
import { EQUIPMENT } from '../data/equipment.js';
import { useLab } from '../context/LabContext.jsx';
import {
  defaultParams, resolveSim, sanitizeParams, simulate, simHint,
} from '../engine/simRegistry.js';
import {
  circuitReadouts, findTerminalAt, solveCircuit, terminalCenter, terminalsFor, validateWire,
} from '../engine/circuit.js';
import { collidersFor } from '../engine/colliders.js';
import { createBodies, stepPhysics, PHYSICS_GROUND_GAP } from '../engine/physics2d.js';
import {
  DROPPER_CAPACITY, dockBeside, isCartEquipment, isDropperEquipment, isHeatableContainer, isLampEquipment,
  isRampEquipment, isReagentBottleEquipment, rectsOverlap, resolveDropInteractions, rideMetrics,
} from '../engine/workspaceLinks.js';
import {
  DEVICE_H, DEVICE_STAGE_H, DEVICE_W, MAX_ITEMS, clampCardPosition, findFreeSpot, footprintOf, matchesEquipmentQuery,
} from '../utils/workbench.js';

const LAB_ICONS = { Waves, CircuitBoard, Magnet, FlaskConical, Factory, Sprout, Microscope };
const STORAGE_PREFIX = 'mii-virtual-lab:workspace:v1:';
const ITEM_MIME = 'application/x-mii-equipment';
const SAFETY_CLASS = { 常规: 'ok', 注意: 'warn', 高危: 'danger' };

let linkSeq = 0;
const newLinkId = () => `lk-${Date.now().toString(36)}-${(linkSeq += 1)}`;
let wireSeq = 0;
const newWireId = () => `wd-${Date.now().toString(36)}-${(wireSeq += 1)}`;
const newUid = () => `it-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
const linksOf = (uid) => (l) => (l.type === 'heat'
  ? l.lampUid !== uid && l.containerUid !== uid
  : l.cartUid !== uid && l.rampUid !== uid);

// 每个实验室的工作区独立保存在本机（含每件器材的互动参数、滴管所携液体、容器中滴入的试剂），刷新后自动恢复
function loadWorkspace(labId, simMap) {
  try {
    const raw = localStorage.getItem(STORAGE_PREFIX + labId);
    const parsed = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(parsed)) return [];
    const allowed = new Set(EQUIPMENT.filter((e) => e.lab === labId).map((e) => e.id));
    const seen = new Set();
    const restored = [];
    parsed.forEach((it, i) => {
      if (!it || typeof it.equipId !== 'string' || !allowed.has(it.equipId)) return;
      if (!Number.isFinite(it.x) || !Number.isFinite(it.y)) return;
      let uid = typeof it.uid === 'string' && it.uid ? it.uid : `restored-${i}-${it.equipId}`;
      while (seen.has(uid)) uid = `${uid}-${i}`;
      seen.add(uid);
      const sim = simMap.get(it.equipId);
      const item = { uid, equipId: it.equipId, x: it.x, y: it.y, p: sim ? sanitizeParams(sim, it.p) : {} };
      if (it.carry && typeof it.carry === 'object' && Number.isFinite(it.carry.volume) && it.carry.volume > 0) {
        item.carry = { ...it.carry };
      }
      if (it.additive && typeof it.additive === 'object' && typeof it.additive.color === 'string') {
        item.additive = { ...it.additive };
      }
      restored.push(item);
    });
    return restored.slice(0, MAX_ITEMS);
  } catch {
    return [];
  }
}

function loadLinks(labId, items) {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_PREFIX + 'links:' + labId) || '[]');
    if (!Array.isArray(raw)) return [];
    const uids = new Set(items.map((it) => it.uid));
    const seen = new Set();
    const out = [];
    for (const l of raw) {
      if (!l || (l.type !== 'heat' && l.type !== 'ride')) continue;
      const valid = l.type === 'heat' ? (uids.has(l.lampUid) && uids.has(l.containerUid)) : (uids.has(l.cartUid) && uids.has(l.rampUid));
      if (!valid) continue;
      const id = typeof l.id === 'string' && l.id ? l.id : newLinkId();
      if (seen.has(id)) continue;
      seen.add(id);
      out.push({ ...l, id });
    }
    return out;
  } catch {
    return [];
  }
}

// 电学导线：只保留两端都还存在的元件与合法接线柱
function loadWires(labId, items, equipMap) {
  try {
    if (labId !== 'phys-electric') return [];
    const raw = JSON.parse(localStorage.getItem(STORAGE_PREFIX + 'wires:' + labId) || '[]');
    if (!Array.isArray(raw)) return [];
    const itemByUid = new Map(items.map((it) => [it.uid, it]));
    const out = [];
    const seen = new Set();
    for (const w of raw) {
      if (!w || !w.a || !w.b || !w.a.uid || !w.b.uid) continue;
      const ia = itemByUid.get(w.a.uid);
      const ib = itemByUid.get(w.b.uid);
      if (!ia || !ib) continue;
      const ta = terminalsFor(equipMap.get(ia.equipId)).find((t) => t.id === w.a.t);
      const tb = terminalsFor(equipMap.get(ib.equipId)).find((t) => t.id === w.b.t);
      if (!ta || !tb) continue;
      const endA = `${w.a.uid}:${w.a.t}`;
      const endB = `${w.b.uid}:${w.b.t}`;
      const pair = endA < endB ? `${endA}|${endB}` : `${endB}|${endA}`;
      if (seen.has(pair)) continue;
      seen.add(pair);
      const id = typeof w.id === 'string' && w.id ? w.id : `wire-restored-${out.length}`;
      out.push({ id, a: { uid: w.a.uid, t: ta.id }, b: { uid: w.b.uid, t: tb.id } });
    }
    return out;
  } catch {
    return [];
  }
}

function wirePath(a, b) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const dist = Math.hypot(dx, dy);
  const sag = Math.min(84, 16 + dist * 0.2);
  const mx = (a.x + b.x) / 2;
  const my = Math.max(a.y, b.y) + sag;
  return `M ${a.x.toFixed(1)} ${a.y.toFixed(1)} Q ${mx.toFixed(1)} ${my.toFixed(1)} ${b.x.toFixed(1)} ${b.y.toFixed(1)}`;
}

function isEquipDrag(e) {
  const types = e.dataTransfer && e.dataTransfer.types ? Array.from(e.dataTransfer.types) : [];
  return types.includes(ITEM_MIME) || types.includes('text/plain');
}

function PaletteCard({ item, dragging, onAdd, onDragStart, onDragEnd }) {
  return (
    <button
      type="button"
      className={`wb-pal-card ${dragging ? 'is-dragging' : ''}`}
      draggable
      onClick={() => onAdd(item.id)}
      onDragStart={(e) => onDragStart(e, item.id)}
      onDragEnd={onDragEnd}
      title="点击添加到工作区，或直接拖到画布上指定位置"
      aria-label={`添加器材：${item.name}`}
      data-equip-id={item.id}
    >
      <span className="wb-pal-icon"><EquipIcon item={item} size={34} /></span>
      <span className="wb-pal-text">
        <strong>{item.name}</strong>
        <small>{item.category} · {item.effectType}</small>
      </span>
      <span className="wb-pal-add" aria-hidden="true"><Plus size={15} /></span>
    </button>
  );
}

export function LabWorkbench({ labId, navigate }) {
  const lab = LABS[labId];
  const LabIcon = LAB_ICONS[lab.icon] || FlaskConical;
  const { addRecord, showToast, records, setNotebookOpen } = useLab();

  const simMap = useMemo(() => new Map(EQUIPMENT.map((e) => [e.id, resolveSim(e)])), []);
  const equipMap = useMemo(() => new Map(EQUIPMENT.map((e) => [e.id, e])), []);
  const isElectric = labId === 'phys-electric';
  const isPhysicsLab = labId === 'phys-wave';
  const [items, setItems] = useState(() => loadWorkspace(labId, simMap));
  const [links, setLinks] = useState(() => loadLinks(labId, items));
  const [wires, setWires] = useState(() => loadWires(labId, items, equipMap));
  const [selectedUid, setSelectedUid] = useState(null);
  const [selectedWireId, setSelectedWireId] = useState(null);
  const [draft, setDraft] = useState(null);
  const [showColliders, setShowColliders] = useState(false);
  const [physicsPaused, setPhysicsPaused] = useState(false);
  const [draggingUid, setDraggingUid] = useState(null);
  const [dragOver, setDragOver] = useState(false);
  const [draggingEquipId, setDraggingEquipId] = useState(null);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('全部');
  const [canvasSize, setCanvasSize] = useState(null);

  const canvasRef = useRef(null);
  const sizeRef = useRef({ w: 960, h: 620 });
  const dragRef = useRef(null);
  const wireDraftRef = useRef(null);
  const wireDraftPosRef = useRef(null);
  const itemsRef = useRef(items);
  const wiresRef = useRef(wires);
  const physicsRef = useRef({ bodies: [], map: new Map(), signature: '' });
  useEffect(() => { itemsRef.current = items; }, [items]);
  useEffect(() => { wiresRef.current = wires; }, [wires]);

  // ---------- 电学电路求解：导线 + 元件参数变化时实时重算 ----------
  const circuit = useMemo(
    () => (isElectric && wires.length ? solveCircuit(items, equipMap, wires) : null),
    [isElectric, wires, items, equipMap],
  );
  const nets = circuit?.nets || {};
  const wireCurrents = circuit?.wireCurrents || {};

  const labItems = useMemo(() => EQUIPMENT.filter((e) => e.lab === labId), [labId]);
  const categories = useMemo(() => ['全部', ...Array.from(new Set(labItems.map((e) => e.category)))], [labItems]);
  const filtered = useMemo(
    () => labItems.filter((e) => (category === '全部' || e.category === category) && matchesEquipmentQuery(e, query)),
    [labItems, category, query],
  );
  const countsByLab = useMemo(() => {
    const map = {};
    for (const e of EQUIPMENT) map[e.lab] = (map[e.lab] || 0) + 1;
    return map;
  }, []);

  const selected = useMemo(() => items.find((it) => it.uid === selectedUid) || null, [items, selectedUid]);
  const selectedEquip = selected ? equipMap.get(selected.equipId) || null : null;
  const selectedSim = selectedEquip ? simMap.get(selectedEquip.id) : null;
  const selectedOut = selectedSim && selected ? simulate(selectedSim, selected.p) : null;
  const selectedNet = selected ? nets[selected.uid] || null : null;
  const selectedWire = useMemo(() => wires.find((w) => w.id === selectedWireId) || null, [wires, selectedWireId]);

  // 导线端点解析（元件 + 接线柱 + 画布坐标），导线被删除或元件不存在时返回 null
  const wireEndsOf = useCallback((w) => {
    const ia = items.find((it) => it.uid === w.a?.uid);
    const ib = items.find((it) => it.uid === w.b?.uid);
    if (!ia || !ib) return null;
    const ea = equipMap.get(ia.equipId);
    const eb = equipMap.get(ib.equipId);
    const ta = terminalsFor(ea).find((t) => t.id === w.a.t);
    const tb = terminalsFor(eb).find((t) => t.id === w.b.t);
    if (!ea || !eb || !ta || !tb) return null;
    return {
      a: { ...terminalCenter(ia, ta), equip: ea, term: ta },
      b: { ...terminalCenter(ib, tb), equip: eb, term: tb },
    };
  }, [items, equipMap]);

  const wireShapes = useMemo(() => {
    const out = [];
    for (const w of wires) {
      const ends = wireEndsOf(w);
      if (!ends) continue;
      out.push({
        id: w.id,
        a: ends.a,
        b: ends.b,
        d: wirePath(ends.a, ends.b),
        current: wireCurrents[w.id] || 0,
      });
    }
    return out;
  }, [wires, wireEndsOf, wireCurrents]);

  // 接线柱连接计数：用于终端高亮（已接线）
  const connectedTerminals = useMemo(() => {
    const set = new Set();
    for (const w of wires) {
      set.add(`${w.a.uid}:${w.a.t}`);
      set.add(`${w.b.uid}:${w.b.t}`);
    }
    return set;
  }, [wires]);

  // ---------- 联动关系派生（加热 / 斜面载小车） ----------
  const linkMaps = useMemo(() => {
    const heatByContainer = new Map();
    const containersByLamp = new Map();
    const rideByCart = new Map();
    const cartByRamp = new Map();
    const has = (uid) => items.some((it) => it.uid === uid);
    for (const l of links) {
      if (l.type === 'heat') {
        if (!has(l.lampUid) || !has(l.containerUid)) continue;
        heatByContainer.set(l.containerUid, l.lampUid);
        const arr = containersByLamp.get(l.lampUid) || [];
        if (!arr.includes(l.containerUid)) arr.push(l.containerUid);
        containersByLamp.set(l.lampUid, arr);
      } else if (l.type === 'ride') {
        if (!has(l.cartUid) || !has(l.rampUid)) continue;
        rideByCart.set(l.cartUid, l.rampUid);
        cartByRamp.set(l.rampUid, l.cartUid);
      }
    }
    return { heatByContainer, containersByLamp, rideByCart, cartByRamp };
  }, [links, items]);

  const rideList = useMemo(() => {
    const list = [];
    for (const l of links) {
      if (l.type !== 'ride') continue;
      const ramp = items.find((it) => it.uid === l.rampUid);
      const cart = items.find((it) => it.uid === l.cartUid);
      const rampEquip = ramp && equipMap.get(ramp.equipId);
      const cartEquip = cart && equipMap.get(cart.equipId);
      if (!ramp || !cart || !isRampEquipment(rampEquip) || !isCartEquipment(cartEquip)) continue;
      const metric = rideMetrics(rampEquip, ramp.p || {});
      const running = metric.moving && ramp.p?.on !== false;
      list.push({ link: l, ramp, cart, metric, running, key: `${l.id}:${ramp.p?.a}:${ramp.p?.b}:${ramp.p?.on}` });
    }
    return list;
  }, [links, items, equipMap]);
  const rideSig = rideList.map((r) => `${r.link.id}:${r.key}:${r.running}`).join('|');

  // 小车滑到底端时给出结果提示（随时间自动触发一次）
  useEffect(() => {
    if (!rideList.length) return undefined;
    const timers = [];
    for (const r of rideList) {
      if (!r.running) continue;
      const rampName = equipMap.get(r.ramp.equipId)?.name || '斜面';
      timers.push(setTimeout(() => {
        showToast(r.metric.uniform
          ? `小车在${rampName}上匀速滑行：用时 ${r.metric.T.toFixed(2)} s，速度 ${r.metric.vEnd.toFixed(2)} m/s`
          : `小车从${rampName}滑到底端：用时 ${r.metric.T.toFixed(2)} s，速度 ${r.metric.vEnd.toFixed(2)} m/s`);
      }, r.metric.T * 1000 + 90));
    }
    return () => timers.forEach(clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rideSig]);

  // ---------- 加热联动：酒精灯火焰驱动容器加热档位，液体温度随时间上升；移走热源后逐渐冷却 ----------
  const hasHeatLink = links.some((l) => l.type === 'heat');
  const hasAutoHeat = items.some((it) => it.autoHeat);
  useEffect(() => {
    if (!hasHeatLink && !hasAutoHeat) return undefined;
    const timer = setInterval(() => {
      setItems((prev) => {
        const flameByContainer = new Map();
        for (const l of links) {
          if (l.type !== 'heat') continue;
          const lamp = prev.find((it) => it.uid === l.lampUid);
          const cont = prev.find((it) => it.uid === l.containerUid);
          if (!lamp || !cont) continue;
          const lampEquip = equipMap.get(lamp.equipId);
          const contEquip = equipMap.get(cont.equipId);
          const contSim = simMap.get(cont.equipId);
          if (!isLampEquipment(lampEquip) || !isHeatableContainer(contEquip, contSim)) continue;
          const flame = Number(lamp.p?.a) || 0;
          const active = lamp.p?.on !== false && flame > 0;
          flameByContainer.set(cont.uid, Math.max(flameByContainer.get(cont.uid) || 0, active ? flame : 0));
        }
        let changed = false;
        const next = prev.map((it) => {
          const target = flameByContainer.get(it.uid) ?? 0;
          if (target <= 0 && !it.autoHeat) return it;
          const equip = equipMap.get(it.equipId);
          const sim = simMap.get(it.equipId);
          if (!isHeatableContainer(equip, sim)) return it;
          const cur = Number(it.p?.b) || 0;
          const nextB = target > 0
            ? Math.min(target, Math.round(cur + Math.max(4, (target - cur) * 0.35)))
            : Math.max(0, Math.round(cur - 10));
          const nextOn = target > 0;
          const nextAuto = target > 0 || nextB > 0;
          if (nextB === cur && Boolean(it.p?.on) === nextOn && Boolean(it.autoHeat) === nextAuto) return it;
          changed = true;
          return { ...it, autoHeat: nextAuto, p: { ...it.p, b: nextB, on: nextOn } };
        });
        return changed ? next : prev;
      });
    }, 300);
    return () => clearInterval(timer);
  }, [hasHeatLink, hasAutoHeat, links, equipMap, simMap]);

  // ---------- 画布尺寸与持久化 ----------
  useEffect(() => {
    const el = canvasRef.current;
    if (!el) return undefined;
    const measure = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        sizeRef.current = { w: rect.width, h: rect.height };
        setCanvasSize((prev) => (prev && Math.abs(prev.w - rect.width) <= 1 && Math.abs(prev.h - rect.height) <= 1
          ? prev : { w: rect.width, h: rect.height }));
      }
    };
    measure();
    let ro;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(measure);
      ro.observe(el);
    }
    window.addEventListener('resize', measure);
    return () => {
      if (ro) ro.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, []);

  // 画布尺寸变化（窗口缩放、侧栏显隐）时，把设备收回到可视范围内
  useEffect(() => {
    if (!canvasSize) return;
    setItems((prev) => {
      let changed = false;
      const next = prev.map((it) => {
        const p = clampCardPosition(it.x, it.y, canvasSize.w, canvasSize.h, DEVICE_W, DEVICE_H);
        if (p.x !== it.x || p.y !== it.y) {
          changed = true;
          return { ...it, ...p };
        }
        return it;
      });
      return changed ? next : prev;
    });
  }, [canvasSize]);

  // 工作区持久化：拖动过程中不写盘；停止操作后合并写入，切走或刷新时也会落盘
  useEffect(() => {
    if (draggingUid) return undefined;
    const save = () => {
      try {
        localStorage.setItem(STORAGE_PREFIX + labId, JSON.stringify(items.map(({ uid, equipId, x, y, p, carry, additive }) => {
          const out = { uid, equipId, x, y, p };
          if (carry) out.carry = carry;
          if (additive) out.additive = additive;
          return out;
        })));
      } catch { /* 忽略隐私模式下的存储失败 */ }
    };
    const timer = setTimeout(save, 200);
    return () => { clearTimeout(timer); save(); };
  }, [items, labId, draggingUid]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_PREFIX + 'links:' + labId, JSON.stringify(links));
    } catch { /* 忽略 */ }
  }, [links, labId]);

  useEffect(() => {
    if (!isElectric) return;
    try {
      localStorage.setItem(STORAGE_PREFIX + 'wires:' + labId, JSON.stringify(wires));
    } catch { /* 忽略 */ }
  }, [wires, labId, isElectric]);

  // ---------- 声光热力实验室：2D 刚体物理引擎（重力、碰撞箱、摩擦、堆叠；拖动时作为运动学刚体并可推动其他元件） ----------
  const physicsSig = useMemo(
    () => (isPhysicsLab
      ? items.map((it) => `${it.uid}:${it.equipId}:${it.p?.a ?? ''}:${it.p?.b ?? ''}:${it.p?.on ?? ''}`).join('|')
      : ''),
    [items, isPhysicsLab],
  );

  useEffect(() => {
    if (!isPhysicsLab) {
      physicsRef.current = { bodies: [], map: new Map(), signature: '' };
      return;
    }
    const bodies = createBodies(itemsRef.current, equipMap, simMap);
    physicsRef.current = { bodies, map: new Map(bodies.map((b) => [b.uid, b])), signature: physicsSig };
  }, [physicsSig, isPhysicsLab, equipMap, simMap]);

  useEffect(() => {
    if (!isPhysicsLab || physicsPaused || !canvasSize) return undefined;
    let raf = 0;
    let last = performance.now();
    const tick = (now) => {
      raf = requestAnimationFrame(tick);
      const world = physicsRef.current;
      if (!world.bodies.length) { last = now; return; }
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
      last = now;
      if (dt <= 0) return;
      const heldUid = dragRef.current && dragRef.current.moved ? dragRef.current.uid : null;
      if (heldUid) {
        const it = itemsRef.current.find((x) => x.uid === heldUid);
        const hb = world.map.get(heldUid);
        if (it && hb) {
          // 拖动中的元件作为运动学障碍：位置直接跟随指针，不传递速度（避免快速拖拽把桌上物体“甩”飞），松手后从静止开始受重力
          hb.vx = 0;
          hb.vy = 0;
          hb.x = it.x;
          hb.y = it.y;
          hb.sleeping = false;
          hb.restTime = 0;
        }
      }
      const groundY = Math.max(160, canvasSize.h - PHYSICS_GROUND_GAP);
      stepPhysics(world.bodies, dt, {
        width: canvasSize.w,
        height: canvasSize.h,
        groundY,
        gravity: 1500,
        heldUid,
      });
      setItems((prev) => {
        let changed = false;
        const next = prev.map((it) => {
          if (it.uid === heldUid) return it;
          const b = world.map.get(it.uid);
          if (!b) return it;
          const nx = Math.round(b.x * 100) / 100;
          const ny = Math.round(b.y * 100) / 100;
          if (Math.abs(nx - it.x) < 0.03 && Math.abs(ny - it.y) < 0.03) return it;
          changed = true;
          return { ...it, x: nx, y: ny };
        });
        return changed ? next : prev;
      });
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [isPhysicsLab, physicsPaused, canvasSize]);

  useEffect(() => {
    document.title = `${lab.name} · MII Virtual Lab`;
    return () => { document.title = 'MII Virtual Lab'; };
  }, [lab.name]);

  // ---------- 放下联动结算 ----------
  const finalizeDrop = useCallback((uid, point = null) => {
    const list = itemsRef.current;
    const dragged = list.find((it) => it.uid === uid);
    if (!dragged) return;
    const draggedEquip = equipMap.get(dragged.equipId);
    const draggedSim = simMap.get(dragged.equipId);
    if (!draggedEquip || !draggedSim) return;
    const draggedRect = footprintOf(dragged, true);
    const targets = list
      .filter((it) => it.uid !== uid)
      .map((it) => ({ item: it, equip: equipMap.get(it.equipId), sim: simMap.get(it.equipId), rect: footprintOf(it, false) }));
    const plan = resolveDropInteractions({ dragged, draggedEquip, draggedSim, draggedRect, targets, point });
    const size = sizeRef.current;

    // 胶头滴管在试剂瓶上吸液（滴管停靠到试剂瓶旁，避免两张卡片叠在一起）
    if (plan.absorb) {
      const docked = dockBeside(list, plan.absorb.bottleUid, uid, size.w, size.h);
      setItems((prev) => prev.map((it) => (it.uid === uid ? { ...it, ...(docked || {}), carry: plan.absorb.carry } : it)));
      setSelectedUid((prev) => (prev === uid ? null : prev));
      showToast(`胶头滴管从「${plan.absorb.bottleName}」吸取液体（${DROPPER_CAPACITY} mL），拖到烧杯/试管上即可滴加`);
      return;
    }
    // 胶头滴管携带液体，在容器上滴加（滴管停靠到容器旁）
    if (plan.drip) {
      const { targetUid, dose, additive, nextCarry, remain, targetName } = plan.drip;
      const stamp = Date.now();
      const docked = dockBeside(list, targetUid, uid, size.w, size.h);
      setItems((prev) => prev.map((it) => {
        if (it.uid === targetUid) {
          const cur = Number(it.p?.a) || 0;
          const nextA = Math.min(100, Math.round((cur + dose * 0.5) * 10) / 10); // 1% = 2 mL
          return { ...it, p: { ...it.p, a: nextA }, additive, dripAt: stamp };
        }
        if (it.uid === uid) {
          const copy = { ...it, ...(docked || {}) };
          if (nextCarry) copy.carry = nextCarry;
          else delete copy.carry;
          return copy;
        }
        return it;
      }));
      setSelectedUid((prev) => (prev === uid ? null : prev));
      showToast(remain > 0
        ? `向「${targetName}」滴加 ${additive.name} ${dose} mL（滴管剩余 ${remain} mL）`
        : `向「${targetName}」滴加 ${additive.name} ${dose} mL，滴管已空`);
      setTimeout(() => {
        setItems((prev) => prev.map((it) => (it.uid === targetUid && it.dripAt === stamp ? { ...it, dripAt: 0 } : it)));
      }, 1900);
      return;
    }
    // 加热 / 斜面联动
    if (!plan.addLinks.length) return;
    const withIds = plan.addLinks.map((l) => ({ ...l, id: newLinkId() }));
    setLinks((prev) => {
      const next = [...prev];
      for (const l of withIds) {
        const dup = next.some((x) => (l.type === 'heat'
          ? x.type === 'heat' && x.lampUid === l.lampUid && x.containerUid === l.containerUid
          : x.type === 'ride' && x.cartUid === l.cartUid && x.rampUid === l.rampUid));
        if (!dup) next.push(l);
      }
      return next;
    });
    let heatDocked = false;
    for (const l of withIds) {
      if (l.type === 'ride') {
        const ramp = list.find((it) => it.uid === l.rampUid);
        const cart = list.find((it) => it.uid === l.cartUid);
        if (!ramp || !cart) continue;
        // 小车停靠到斜面旁，空出斜面舞台播放下滑动画
        const pos = dockBeside(list, l.rampUid, l.cartUid, size.w, size.h);
        if (pos) setItems((prev) => prev.map((it) => (it.uid === l.cartUid ? { ...it, ...pos } : it)));
        setSelectedUid((prev) => (prev === l.cartUid ? null : prev));
        const rampEquip = equipMap.get(ramp.equipId);
        const metric = rideMetrics(rampEquip, ramp.p || {});
        if (rampEquip) {
          if (metric.uniform) {
            showToast(ramp.p?.on !== false
              ? `小车已放上${rampEquip.name}：以 ${metric.vEnd.toFixed(2)} m/s 匀速滑行，约 ${metric.T.toFixed(2)} s 通过 1.2 m`
              : `小车已放上${rampEquip.name}：气源已关闭，请打开气源开关`);
          } else {
            showToast(metric.moving && ramp.p?.on !== false
              ? `小车已放上${rampEquip.name}：a = ${metric.a.toFixed(2)} m/s²，约 ${metric.T.toFixed(2)} s 滑到底端`
              : `小车已放上${rampEquip.name}：${ramp.p?.on === false ? '斜面释放开关已关闭' : '摩擦力足够大，小车保持静止'}`);
          }
        }
      } else if (l.type === 'heat') {
        const lamp = list.find((it) => it.uid === l.lampUid);
        const cont = list.find((it) => it.uid === l.containerUid);
        const lampName = lamp && equipMap.get(lamp.equipId)?.name;
        const contName = cont && equipMap.get(cont.equipId)?.name;
        if (!heatDocked) {
          const partnerUid = l.lampUid === uid ? l.containerUid : l.lampUid;
          const pos = dockBeside(list, partnerUid, uid, size.w, size.h);
          if (pos) setItems((prev) => prev.map((it) => (it.uid === uid ? { ...it, ...pos } : it)));
          heatDocked = true;
        }
        if (lampName && contName) showToast(`${lampName}开始加热「${contName}」：液体温度将逐渐升高`);
      }
    }
    if (withIds.some((l) => l.type === 'heat')) setSelectedUid((prev) => (prev === uid ? null : prev));
  }, [equipMap, simMap, showToast]);

  const mergeLinks = useCallback((addLinks) => {
    const withIds = addLinks.map((l) => ({ ...l, id: newLinkId() }));
    setLinks((prev) => {
      const next = [...prev];
      for (const l of withIds) {
        const dup = next.some((x) => (l.type === 'heat'
          ? x.type === 'heat' && x.lampUid === l.lampUid && x.containerUid === l.containerUid
          : x.type === 'ride' && x.cartUid === l.cartUid && x.rampUid === l.rampUid));
        if (!dup) next.push(l);
      }
      return next;
    });
    return withIds;
  }, []);

  // 新建后若落点正好覆盖其它器材（例如把小车直接拖到斜面上），同样结算联动
  const scheduleFinalize = useCallback((uid, point = null) => {
    requestAnimationFrame(() => finalizeDrop(uid, point));
  }, [finalizeDrop]);

  // ---------- 添加 / 删除 / 清空 ----------
  const addItem = useCallback((equipId, point) => {
    const equip = equipMap.get(equipId);
    if (!equip || equip.lab !== labId) return null;
    if (items.length >= MAX_ITEMS) {
      showToast(`工作区最多放置 ${MAX_ITEMS} 件器材`, 'info');
      return null;
    }
    const sim = simMap.get(equipId);
    const size = sizeRef.current;
    const pos = point
      ? clampCardPosition(point.x - DEVICE_W / 2, point.y - DEVICE_H / 2, size.w, size.h, DEVICE_W, DEVICE_H)
      : findFreeSpot(items, size.w, size.h, DEVICE_W, DEVICE_H);
    const uid = newUid();
    setItems([...items, { uid, equipId, x: pos.x, y: pos.y, p: defaultParams(sim.kind, sim.variant) }]);
    setSelectedUid(uid);
    setSelectedWireId(null);
    showToast(isPhysicsLab
      ? `已添加：${equip.name}（受重力下落，可拖到桌面或与其他元件碰撞；下方可调参数）`
      : isElectric
        ? `已添加：${equip.name}（从金色接线柱按住左键拖到另一元件即可连接导线）`
        : `已添加：${equip.name}（下方滑杆可调参数，拖到其他器材上可联动）`);
    scheduleFinalize(uid, point || null);
    const isNarrow = typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(max-width: 980px)').matches;
    if (isNarrow && canvasRef.current && typeof canvasRef.current.scrollIntoView === 'function') {
      requestAnimationFrame(() => canvasRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' }));
    }
    return uid;
  }, [equipMap, items, labId, scheduleFinalize, showToast, simMap]);

  const removeItem = useCallback((uid) => {
    const target = items.find((it) => it.uid === uid);
    if (!target) return;
    const equip = equipMap.get(target.equipId);
    setItems((prev) => prev.filter((it) => it.uid !== uid));
    setLinks((prev) => {
      const next = prev.filter(linksOf(uid));
      return next.length === prev.length ? prev : next;
    });
    setWires((prev) => {
      const next = prev.filter((w) => w.a.uid !== uid && w.b.uid !== uid);
      return next.length === prev.length ? prev : next;
    });
    setSelectedUid((prev) => (prev === uid ? null : prev));
    setSelectedWireId((prev) => (prev && wires.some((w) => w.id === prev && (w.a.uid === uid || w.b.uid === uid)) ? null : prev));
    showToast(`已移除：${equip?.name || '器材'}`, 'info');
  }, [equipMap, items, showToast, wires]);

  const clearAll = useCallback(() => {
    if (!items.length) return;
    if (items.length > 3 && typeof window !== 'undefined' && !window.confirm(`确定清空工作区中的 ${items.length} 件器材吗？`)) return;
    setItems([]);
    setLinks([]);
    setWires([]);
    setSelectedUid(null);
    setSelectedWireId(null);
    wireDraftRef.current = null;
    setDraft(null);
    showToast('工作区已清空', 'info');
  }, [items.length, showToast]);

  const updateParam = useCallback((uid, key, value) => {
    setItems((prev) => prev.map((it) => (it.uid === uid ? { ...it, p: { ...it.p, [key]: value } } : it)));
  }, []);

  const resetParams = useCallback((uid) => {
    const target = items.find((it) => it.uid === uid);
    if (!target) return;
    const sim = simMap.get(target.equipId);
    if (!sim) return;
    setItems((prev) => prev.map((it) => {
      if (it.uid !== uid) return it;
      const next = { ...it, p: defaultParams(sim.kind, sim.variant) };
      delete next.additive;
      delete next.dripAt;
      delete next.autoHeat;
      if (isDropperEquipment(equipMap.get(it.equipId))) delete next.carry;
      return next;
    }));
    showToast('已恢复默认参数', 'info');
  }, [equipMap, items, simMap, showToast]);

  const recordWorkspace = useCallback(() => {
    if (!items.length) {
      showToast('工作区还是空的，先从右侧添加器材', 'info');
      return;
    }
    const equipList = items.map((it) => equipMap.get(it.equipId)).filter(Boolean);
    const tally = new Map();
    for (const e of equipList) tally.set(e.name, (tally.get(e.name) || 0) + 1);
    const summary = Array.from(tally.entries()).map(([name, n]) => (n > 1 ? `${name} ×${n}` : name)).join('、');
    const linkText = links.map((l) => {
      if (l.type === 'ride') {
        const ramp = items.find((it) => it.uid === l.rampUid);
        const rampEquip = equipMap.get(ramp?.equipId);
        const m = rideMetrics(rampEquip, ramp?.p || {});
        return m.uniform
          ? `小车在${rampEquip?.name || '气垫导轨'}上匀速滑行（v=${m.vEnd.toFixed(2)} m/s，约 ${m.T.toFixed(2)} s 通过 1.2 m）`
          : `小车在${rampEquip?.name || '斜面'}上下滑（a=${m.a.toFixed(2)} m/s²，约 ${m.T.toFixed(2)} s 到底）`;
      }
      const lamp = items.find((it) => it.uid === l.lampUid);
      const cont = items.find((it) => it.uid === l.containerUid);
      const contSim = cont && simMap.get(cont.equipId);
      const contOut = contSim && cont ? simulate(contSim, cont.p) : null;
      return `${equipMap.get(lamp?.equipId)?.name || '酒精灯'}加热${equipMap.get(cont?.equipId)?.name || '容器'}（液温 ${contOut?.readouts?.[1]?.value ?? '—'}°C）`;
    }).join('；');
    const focus = selectedEquip || equipList[0];
    const focusOut = selected ? selectedOut : (() => {
      const first = items.find((it) => it.equipId === focus?.id);
      const sim = focus ? simMap.get(focus.id) : null;
      return sim && first ? simulate(sim, first.p) : null;
    })();
    const focusNet = selectedNet || (() => {
      if (!focus) return null;
      const first = items.find((it) => it.equipId === focus.id);
      return first ? nets[first.uid] || null : null;
    })();
    const focusReadouts = focusNet && focus ? circuitReadouts(focus, simMap.get(focus.id), focusNet) : null;
    const finalReadouts = focusReadouts || (focusOut && focusOut.readouts) || [];
    const reading = finalReadouts.map((r) => `${r.label} ${r.value}${r.unit || ''}`).join('，');
    const wireCount = wires.length;
    const summaryText = `工作区器材：${summary}。${wireCount ? `已连接 ${wireCount} 根导线${circuit ? `（电路实测：${Object.values(nets).filter((n) => n.live).length} 个元件有电流）` : ''}。` : ''}${linkText ? `当前联动：${linkText}。` : ''}${focus ? `当前关注「${focus.name}」：${(focus.effects && focus.effects[0]) || focus.description}${reading ? `（当前读数：${reading}）` : ''}` : ''}`;
    addRecord({
      labId,
      labName: lab.name,
      subject: lab.subject,
      subjectLabel: lab.subjectLabel,
      experimentTitle: `工作区器材组合 · ${items.length} 件`,
      summary: summaryText,
      tags: ['工作区', ...(wireCount ? ['电路连接'] : []), ...(links.length ? ['设备联动'] : []), ...Array.from(new Set(equipList.map((e) => e.category))).slice(0, 3)],
    });
  }, [addRecord, circuit, equipMap, items, lab, labId, links, nets, selected, selectedEquip, selectedNet, selectedOut, simMap, showToast, wires]);

  // ---------- 画布内拖动（Pointer Events，支持鼠标 / 触屏） ----------
  const dissolveLinksFor = useCallback((uid) => {
    setLinks((prev) => {
      const next = prev.filter(linksOf(uid));
      return next.length === prev.length ? prev : next;
    });
  }, []);

  const onItemPointerDown = useCallback((e, item) => {
    if (e.button !== undefined && e.button !== 0) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    e.preventDefault();
    e.stopPropagation();
    // 设备本体即拖动手柄：按下即选中，移动超过 3px 才开始拖动，松手未移动则保持选中
    setSelectedUid(item.uid);
    setSelectedWireId(null);
    dragRef.current = {
      uid: item.uid,
      pointerId: e.pointerId,
      offsetX: e.clientX - rect.left - item.x,
      offsetY: e.clientY - rect.top - item.y,
      startX: e.clientX,
      startY: e.clientY,
      moved: false,
    };
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* 忽略不支持的指针 */ }
    canvas.focus({ preventScroll: true });
  }, []);

  const onItemPointerMove = useCallback((e) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    if (!drag.moved && Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY) > 3) {
      drag.moved = true;
      setDraggingUid(drag.uid);
      // 开始拖动即解除该设备已有的联动，松手时按落点重新结算
      dissolveLinksFor(drag.uid);
    }
    if (!drag.moved) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const pos = clampCardPosition(
      e.clientX - rect.left - drag.offsetX,
      e.clientY - rect.top - drag.offsetY,
      rect.width,
      rect.height,
      DEVICE_W,
      DEVICE_H,
    );
    const { uid } = drag;
    setItems((prev) => prev.map((it) => (it.uid === uid ? { ...it, x: pos.x, y: pos.y } : it)));
    // 暂停物理或刚体尚未建立时，同步移动刚体位置，避免继续物理时“跳回”旧位置
    if (isPhysicsLab) {
      const body = physicsRef.current.map.get(uid);
      if (body && (physicsPaused || !physicsRef.current.bodies.length)) {
        body.x = pos.x;
        body.y = pos.y;
        body.vx = 0;
        body.vy = 0;
        body.sleeping = false;
        body.restTime = 0;
      }
    }
  }, [dissolveLinksFor, isPhysicsLab, physicsPaused]);

  const endItemDrag = useCallback((e) => {
    const drag = dragRef.current;
    if (!drag) return;
    if (e && drag.pointerId !== e.pointerId) return;
    dragRef.current = null;
    setDraggingUid(null);
    if (drag.moved) {
      const canvas = canvasRef.current;
      const rect = canvas && e ? canvas.getBoundingClientRect() : null;
      const point = rect ? { x: e.clientX - rect.left, y: e.clientY - rect.top } : null;
      finalizeDrop(drag.uid, point);
    }
  }, [finalizeDrop]);

  // ---------- 电学接线：按住接线柱左键拖出导线，松手在另一接线柱上完成连接 ----------
  const cancelDraft = useCallback(() => {
    wireDraftRef.current = null;
    wireDraftPosRef.current = null;
    setDraft(null);
  }, []);

  const onTerminalPointerDown = useCallback((e, item, term) => {
    if (!isElectric) return;
    if (e.button !== undefined && e.button !== 0) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    e.preventDefault();
    e.stopPropagation();
    const pos = terminalCenter(item, term);
    const from = { uid: item.uid, t: term.id };
    wireDraftRef.current = { from, pointerId: e.pointerId };
    wireDraftPosRef.current = { x: pos.x, y: pos.y, snap: null };
    setSelectedWireId(null);
    setDraft({ from, x: pos.x, y: pos.y, snap: null });
    try { canvas.setPointerCapture(e.pointerId); } catch { /* 忽略不支持的指针 */ }
    canvas.focus({ preventScroll: true });
  }, [isElectric]);

  const onCanvasPointerMove = useCallback((e) => {
    const info = wireDraftRef.current;
    if (!info || info.pointerId !== e.pointerId) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const snap = findTerminalAt(itemsRef.current, equipMap, x, y, 32, info.from.uid);
    wireDraftPosRef.current = { x, y, snap };
    setDraft({ from: info.from, x, y, snap });
  }, [equipMap]);

  const onCanvasPointerUp = useCallback((e) => {
    const info = wireDraftRef.current;
    if (!info || info.pointerId !== e.pointerId) return;
    const canvas = canvasRef.current;
    let snap = null;
    if (canvas) {
      const rect = canvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      snap = findTerminalAt(itemsRef.current, equipMap, x, y, 32, info.from.uid) || wireDraftPosRef.current?.snap || null;
    } else {
      snap = wireDraftPosRef.current?.snap || null;
    }
    wireDraftRef.current = null;
    wireDraftPosRef.current = null;
    setDraft(null);
    if (!snap) {
      showToast('松手在另一个元件的接线柱上即可完成接线（Esc 取消）', 'info');
      return;
    }
    const from = info.from;
    const to = { uid: snap.uid, t: snap.t };
    const check = validateWire(wiresRef.current, from, to);
    if (!check.ok) {
      showToast(check.reason, 'info');
      return;
    }
    const wire = { id: newWireId(), a: from, b: to };
    const next = [...wiresRef.current, wire];
    wiresRef.current = next;
    setWires(next);
    const labelOf = (pt) => {
      const it = itemsRef.current.find((x) => x.uid === pt.uid);
      const eq = it && equipMap.get(it.equipId);
      const term = eq && terminalsFor(eq).find((t) => t.id === pt.t);
      return `${eq?.name || '元件'}·${term?.short || term?.label || pt.t}`;
    };
    showToast(`已连接导线：${labelOf(from)} ↔ ${labelOf(to)}`);
  }, [equipMap, showToast]);

  const selectWire = useCallback((e, id) => {
    if (e.button !== undefined && e.button !== 0) return;
    e.preventDefault();
    e.stopPropagation();
    setSelectedWireId(id);
    setSelectedUid(null);
    if (canvasRef.current) canvasRef.current.focus({ preventScroll: true });
  }, []);

  const removeWire = useCallback((id) => {
    setWires((prev) => prev.filter((w) => w.id !== id));
    setSelectedWireId((prev) => (prev === id ? null : prev));
    showToast('已删除导线', 'info');
  }, [showToast]);

  // ---------- 从右侧器材栏拖入画布（HTML5 Drag & Drop） ----------
  const onPaletteDragStart = useCallback((e, equipId) => {
    try {
      e.dataTransfer.setData(ITEM_MIME, equipId);
      e.dataTransfer.setData('text/plain', equipId);
      e.dataTransfer.effectAllowed = 'copy';
    } catch { /* 忽略 */ }
    setDraggingEquipId(equipId);
  }, []);

  const onPaletteDragEnd = useCallback(() => setDraggingEquipId(null), []);

  const onCanvasDragOver = useCallback((e) => {
    if (!isEquipDrag(e)) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'copy';
    setDragOver(true);
  }, []);

  const onCanvasDragLeave = useCallback((e) => {
    if (e.currentTarget.contains(e.relatedTarget)) return;
    setDragOver(false);
  }, []);

  const onCanvasDrop = useCallback((e) => {
    if (!isEquipDrag(e)) return;
    e.preventDefault();
    setDragOver(false);
    setDraggingEquipId(null);
    let equipId = '';
    try {
      equipId = e.dataTransfer.getData(ITEM_MIME) || e.dataTransfer.getData('text/plain');
    } catch { equipId = ''; }
    if (!equipId) return;
    const rect = canvasRef.current.getBoundingClientRect();
    addItem(equipId, { x: e.clientX - rect.left, y: e.clientY - rect.top });
  }, [addItem]);

  const onCanvasKeyDown = useCallback((e) => {
    const t = e.target;
    if (t && t !== e.currentTarget && t.closest && t.closest('input, textarea, select, button')) return;
    if (e.key === 'Delete' || e.key === 'Backspace') {
      if (selectedWireId) {
        e.preventDefault();
        removeWire(selectedWireId);
      } else if (selectedUid) {
        e.preventDefault();
        removeItem(selectedUid);
      }
    } else if (e.key === 'Escape') {
      if (wireDraftRef.current) {
        cancelDraft();
      } else {
        setSelectedUid(null);
        setSelectedWireId(null);
      }
    }
  }, [cancelDraft, removeItem, removeWire, selectedUid, selectedWireId]);

  const onCanvasPointerDown = useCallback((e) => {
    if (e.target === e.currentTarget) {
      setSelectedUid(null);
      setSelectedWireId(null);
      cancelDraft();
    }
  }, [cancelDraft]);

  // ---------- 拖动中的可联动目标提示 ----------
  let dropTargets = null;
  if (draggingUid) {
    const d = items.find((it) => it.uid === draggingUid);
    const deq = d && equipMap.get(d.equipId);
    const dsim = d && simMap.get(d.equipId);
    if (d && deq && dsim) {
      const dRect = footprintOf(d, true);
      const map = new Map();
      for (const o of items) {
        if (o.uid === d.uid) continue;
        const oeq = equipMap.get(o.equipId);
        const osim = simMap.get(o.equipId);
        if (!oeq || !osim || !rectsOverlap(dRect, footprintOf(o, false), 24, 24)) continue;
        let hint = '';
        if (isDropperEquipment(deq)) {
          if (isReagentBottleEquipment(oeq, osim)) hint = d.carry?.volume > 0 ? '松手：补满 / 换试剂' : '松手：吸取液体';
          else if ((d.carry?.volume || 0) > 0 && isHeatableContainer(oeq, osim)) hint = '松手：滴加液体';
        } else if (isCartEquipment(deq) && isRampEquipment(oeq)) hint = osim.kind === 'airtrack' ? '松手：放上气垫导轨滑行' : '松手：小车上斜面下滑';
        else if (isRampEquipment(deq) && isCartEquipment(oeq)) hint = dsim.kind === 'airtrack' ? '松手：放小车滑行' : '松手：放小车下滑';
        else if (isLampEquipment(deq) && isHeatableContainer(oeq, osim)) hint = '松手：开始加热';
        else if (isHeatableContainer(deq, dsim) && isLampEquipment(oeq)) hint = '松手：放到灯上加热';
        if (hint) map.set(o.uid, hint);
      }
      dropTargets = map;
    }
  }

  // ---------- 联动连线 ----------
  const linkShapes = useMemo(() => {
    if (!canvasSize) return [];
    const centerOf = (it) => ({ x: it.x + DEVICE_W / 2, y: it.y + DEVICE_H / 2 });
    const shapes = [];
    for (const l of links) {
      const a = items.find((it) => it.uid === (l.type === 'heat' ? l.lampUid : l.cartUid));
      const b = items.find((it) => it.uid === (l.type === 'heat' ? l.containerUid : l.rampUid));
      if (a && b) shapes.push({ id: l.id, kind: l.type, a: centerOf(a), b: centerOf(b) });
    }
    return shapes;
  }, [links, items, canvasSize]);

  // 选中器材的联动说明
  let relation = '';
  if (selected && selectedEquip && selectedSim) {
    if (isCartEquipment(selectedEquip) && linkMaps.rideByCart.has(selected.uid)) {
      const ramp = items.find((x) => x.uid === linkMaps.rideByCart.get(selected.uid));
      const rampEquip = equipMap.get(ramp?.equipId);
      const m = rideMetrics(rampEquip, ramp?.p || {});
      relation = m.uniform
        ? `联动：已放上${rampEquip?.name || '气垫导轨'} —— ${ramp?.p?.on !== false ? `以 ${m.vEnd.toFixed(2)} m/s 匀速滑行，约 ${m.T.toFixed(2)} s 通过 1.2 m` : '气源已关闭，滑块受阻'}；把小车拖走即可解除联动`
        : `联动：已放上${rampEquip?.name || '斜面'} —— ${m.moving && ramp?.p?.on !== false ? `a = ${m.a.toFixed(2)} m/s²，约 ${m.T.toFixed(2)} s 滑到底端（v = ${m.vEnd.toFixed(2)} m/s）` : '当前保持静止'}；把小车拖走即可解除联动`;
    } else if (isRampEquipment(selectedEquip) && linkMaps.cartByRamp.has(selected.uid)) {
      relation = selectedSim.kind === 'airtrack'
        ? '联动：小车已放上本气垫导轨并开始匀速滑行。拖动「气源开度 / 滑块速度」可改变滑行快慢，把小车拖走即解除'
        : '联动：小车已放上本斜面并开始下滑。拖动「斜面倾角 / 动摩擦因数」可改变下滑快慢，把小车拖走即解除';
    } else if (isLampEquipment(selectedEquip) && linkMaps.containersByLamp.has(selected.uid)) {
      const names = linkMaps.containersByLamp.get(selected.uid)
        .map((uid) => equipMap.get(items.find((x) => x.uid === uid)?.equipId)?.name).filter(Boolean).join('、');
      relation = `联动：正在加热「${names}」，拖动「火焰大小」可调节加热强度；把酒精灯或容器拖走即停止加热`;
    } else if (linkMaps.heatByContainer.has(selected.uid)) {
      const lampName = equipMap.get(items.find((x) => x.uid === linkMaps.heatByContainer.get(selected.uid))?.equipId)?.name || '酒精灯';
      const tempVal = selectedOut?.readouts?.[1]?.value ?? '—';
      relation = `联动：正被${lampName}加热，当前液温 ${tempVal}°C，温度随加热持续上升；拖走酒精灯或容器即停止加热`;
    } else if (isDropperEquipment(selectedEquip)) {
      relation = selected.carry
        ? `联动：已吸取 ${selected.carry.fullName || selected.carry.name}（剩余 ${selected.carry.volume} mL）—— 把滴管拖到烧杯/试管上即可滴加`
        : '联动：空滴管 —— 把滴管拖到试剂瓶上吸取液体，再拖到烧杯/试管上滴加';
    } else if (selected.additive?.name) {
      relation = `联动：容器中已滴入 ${selected.additive.name}，液体颜色已随之改变`;
    } else if (isElectric) {
      if (!wires.length) {
        relation = '';
      } else if (!selectedNet || !selectedNet.connected) {
        relation = `电路：已接 ${selectedNet?.wired || 0} 个接线柱，尚未形成闭合回路 —— 用导线把电源、开关与用电器连成回路`;
      } else {
        const rds = circuitReadouts(selectedEquip, selectedSim, selectedNet);
        const noCurrent = !selectedNet.live && !((selectedNet.cls === 'voltmeter' || selectedNet.cls === 'capacitor') && selectedNet.U > 0.05);
        if (rds) relation = `电路实测：${rds.map((r) => `${r.label} ${r.value}${r.unit || ''}`).join(' · ')}${noCurrent ? '（回路断开 / 无电流）' : ''}`;
      }
    }
  }

  const selectedWireInfo = selectedWire ? wireEndsOf(selectedWire) : null;
  const selectedWireCurrent = selectedWire ? (wireCurrents[selectedWire.id] || 0) : 0;
  const wireEndLabel = (end) => (end ? `${end.equip.name} · ${end.term.label}` : '—');
  const selectedEffectText = relation || (isElectric && selectedEquip
    ? (wires.length
      ? '电路：本元件尚未接入导线 —— 按住元件上的金色接线柱拖到其他元件的接线柱即可连接'
      : '按住元件上的金色接线柱（鼠标左键）拖到另一元件的接线柱即可绘制导线；接通回路后显示实测电流、电压与功率')
    : ((selectedSim && simHint(selectedSim, selectedOut)) || selectedEquip?.effects?.[0] || ''));

  return (
    <div className="wb-shell">
      {/* 左侧：按学科分组的全部实验室（当前实验室保持原顺序，不高亮置顶） */}
      <aside className="wb-rail" aria-label="实验室导航">
        <button type="button" className="wb-home" onClick={() => navigate('home')} aria-label="返回 MII Virtual Lab 主页">
          <BrandMark size={34} />
          <span>
            <strong>MII Virtual Lab</strong>
            <small><ArrowLeft size={11} aria-hidden="true" /> 返回主页</small>
          </span>
        </button>

        <div className="wb-rail-label">实验室 <em>{LAB_ORDER.length}</em></div>
        <nav className="wb-rail-groups" aria-label="实验室列表（按学科分组）">
          {LAB_GROUPS.map((group) => (
            <div className="wb-rail-group" key={group.subject} data-subject={group.subject}>
              <div className="wb-rail-group-label" style={{ '--group': group.color }}>
                <i aria-hidden="true" />{group.label}<span>{group.en}</span>
              </div>
              <div className="wb-rail-group-list">
                {group.labs.map((id) => {
                  const target = LABS[id];
                  const Icon = LAB_ICONS[target.icon] || FlaskConical;
                  const isCurrent = id === labId;
                  return (
                    <button
                      key={id}
                      type="button"
                      className={`wb-rail-item ${isCurrent ? 'is-current' : ''}`}
                      style={{ '--lab': target.color }}
                      aria-current={isCurrent ? 'page' : undefined}
                      onClick={() => { if (!isCurrent) navigate(`lab/${id}`); }}
                    >
                      <span className="wb-rail-item-icon"><Icon size={17} aria-hidden="true" /></span>
                      <span className="wb-rail-item-text">
                        <strong>{target.name}</strong>
                        <small>器材 {countsByLab[id] || 0} 件</small>
                      </span>
                      {isCurrent
                        ? <span className="wb-rail-now">当前</span>
                        : <ArrowUpRight size={14} className="wb-rail-go" aria-hidden="true" />}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className="wb-rail-foot">
          <button type="button" className="wb-note-btn" onClick={() => setNotebookOpen(true)} aria-label="打开实验记录本">
            <NotebookPen size={15} aria-hidden="true" />
            <span>实验记录本</span>
            <i>{records.length}</i>
          </button>
        </div>
      </aside>

      {/* 中 + 右 */}
      <main className="wb-main">
        <header className="wb-top">
          <div className="wb-title">
            <span className="wb-title-icon" style={{ '--lab': lab.color }}><LabIcon size={22} aria-hidden="true" /></span>
            <div>
              <h1>{lab.name}</h1>
            </div>
          </div>
          <div className="wb-tools">
            <span className="wb-chip"><Layers size={14} aria-hidden="true" /> 工作区 <b>{items.length}</b> 件</span>
            {isPhysicsLab && (
              <>
                <span className="wb-chip wb-chip-phys"><b>物理引擎</b> {physicsPaused ? '已暂停' : '运行中'}</span>
                <button
                  type="button"
                  className={`wb-btn wb-btn-soft ${showColliders ? 'is-on' : ''}`}
                  aria-pressed={showColliders}
                  onClick={() => setShowColliders((v) => !v)}
                  title="显示 / 隐藏每个元件的碰撞箱"
                >
                  <Box size={14} aria-hidden="true" /> 碰撞箱
                </button>
                <button
                  type="button"
                  className="wb-btn wb-btn-soft"
                  onClick={() => setPhysicsPaused((v) => !v)}
                  title={physicsPaused ? '继续运行物理引擎' : '暂停物理引擎（可自由摆放元件）'}
                >
                  {physicsPaused ? <Play size={14} aria-hidden="true" /> : <Pause size={14} aria-hidden="true" />}
                  {physicsPaused ? '继续物理' : '暂停物理'}
                </button>
              </>
            )}
            <button type="button" className="wb-btn wb-btn-soft" onClick={recordWorkspace} disabled={!items.length}>
              <NotebookPen size={14} aria-hidden="true" /> 记录工作区
            </button>
            <button type="button" className="wb-btn wb-btn-danger" onClick={clearAll} disabled={!items.length}>
              <Eraser size={14} aria-hidden="true" /> 清空
            </button>
          </div>
        </header>

        <div className="wb-body">
          <section className="wb-stage" aria-label={`${lab.name}工作区`}>
            <div
              ref={canvasRef}
              className={`wb-canvas ${dragOver ? 'is-dragover' : ''} ${draft ? 'is-wiring' : ''}`}
              tabIndex={0}
              role="application"
              aria-label={isElectric
                ? '工作区画布：点击右侧器材添加；按住元件上的接线柱用鼠标左键拖出导线连接其他元件；拖动元件摆放；按 Delete 删除'
                : '工作区画布：点击右侧器材添加，拖动器材自由摆放；把器材拖到另一件器材上即可联动；按 Delete 删除'}
              onPointerDown={onCanvasPointerDown}
              onPointerMove={onCanvasPointerMove}
              onPointerUp={onCanvasPointerUp}
              onPointerCancel={cancelDraft}
              onKeyDown={onCanvasKeyDown}
              onDragOver={onCanvasDragOver}
              onDragLeave={onCanvasDragLeave}
              onDrop={onCanvasDrop}
              data-testid="workspace-canvas"
            >
              {linkShapes.length > 0 && (
                <svg className="wb-links-svg" aria-hidden="true">
                  {linkShapes.map((s) => (
                    <line key={s.id} x1={s.a.x} y1={s.a.y} x2={s.b.x} y2={s.b.y} className={`wb-link-line is-${s.kind}`} />
                  ))}
                </svg>
              )}

              {isElectric && (wireShapes.length > 0 || draft) && (
                <svg className="wb-wires-svg" aria-label="电学导线连接" role="presentation">
                  {wireShapes.map((s) => (
                    <g key={s.id} className={`wb-wire ${selectedWireId === s.id ? 'is-selected' : ''} ${s.current > 0.004 ? 'is-live' : ''}`}>
                      <path
                        d={s.d}
                        className="wb-wire-hit"
                        onPointerDown={(e) => selectWire(e, s.id)}
                        onDoubleClick={(e) => { e.stopPropagation(); removeWire(s.id); }}
                      >
                        <title>{`导线：${s.a.equip.name}·${s.a.term.short} ↔ ${s.b.equip.name}·${s.b.term.short}（点击选中，双击或按 Delete 删除）`}</title>
                      </path>
                      <path d={s.d} className="wb-wire-core" />
                      {s.current > 0.004 && <path d={s.d} className="wb-wire-flow" />}
                    </g>
                  ))}
                  {draft && (() => {
                    const fromItem = items.find((it) => it.uid === draft.from.uid);
                    const fromEq = fromItem && equipMap.get(fromItem.equipId);
                    const fromTerm = fromEq && terminalsFor(fromEq).find((t) => t.id === draft.from.t);
                    if (!fromItem || !fromTerm) return null;
                    const a = terminalCenter(fromItem, fromTerm);
                    const b = draft.snap
                      ? { x: draft.snap.x, y: draft.snap.y }
                      : { x: draft.x, y: draft.y };
                    return <path d={wirePath(a, b)} className="wb-wire-draft" />;
                  })()}
                </svg>
              )}

              {isPhysicsLab && (
                <div className="wb-ground" style={{ bottom: PHYSICS_GROUND_GAP }} aria-hidden="true">
                  <span>地面</span>
                </div>
              )}

              {isPhysicsLab && showColliders && (
                <svg className="wb-colliders-svg" data-testid="physics-colliders" aria-label="元件碰撞箱">
                  {items.map((it) => {
                    const eq = equipMap.get(it.equipId);
                    const sim = simMap.get(it.equipId);
                    if (!eq || !sim) return null;
                    const cols = collidersFor(eq, sim, it.p || {});
                    const active = it.uid === draggingUid;
                    return cols.map((c, idx) => (c.type === 'circle' ? (
                      <circle
                        key={`${it.uid}-c${idx}`}
                        cx={it.x + c.x}
                        cy={it.y + c.y}
                        r={c.r}
                        className={`wb-collider ${active ? 'is-active' : ''}`}
                      />
                    ) : (
                      <polygon
                        key={`${it.uid}-p${idx}`}
                        points={c.pts.map((p) => `${(it.x + p.x).toFixed(1)},${(it.y + p.y).toFixed(1)}`).join(' ')}
                        className={`wb-collider ${active ? 'is-active' : ''}`}
                      />
                    )));
                  })}
                </svg>
              )}

              {items.length === 0 && (
                <div className="wb-empty">
                  <span className="wb-empty-icon"><Beaker size={30} /></span>
                  <h2>空白工作区</h2>
                </div>
              )}

              {items.map((it) => {
                const eq = equipMap.get(it.equipId);
                const sim = simMap.get(it.equipId);
                if (!eq || !sim) return null;
                const isSelected = it.uid === selectedUid;
                const isDragging = it.uid === draggingUid;
                const heatLampUid = linkMaps.heatByContainer.get(it.uid);
                const lampHeats = linkMaps.containersByLamp.get(it.uid);
                const rideRampUid = linkMaps.rideByCart.get(it.uid);
                const riderCartUid = linkMaps.cartByRamp.get(it.uid);
                const riderInfo = riderCartUid ? rideList.find((r) => r.ramp.uid === it.uid) : null;
                let chipText = '';
                if (heatLampUid) chipText = '受热中';
                else if (lampHeats?.length) {
                  const firstCont = items.find((x) => x.uid === lampHeats[0]);
                  chipText = `加热 → ${equipMap.get(firstCont?.equipId)?.name || '容器'}`;
                } else if (rideRampUid) {
                  const rampIt = items.find((x) => x.uid === rideRampUid);
                  const rEq = equipMap.get(rampIt?.equipId);
                  chipText = rEq && /气垫导轨/.test(rEq.name) ? '在气垫导轨上' : '在斜面上';
                } else if (riderCartUid) chipText = sim.kind === 'airtrack' ? '小车匀速滑行' : '小车下滑中';
                else if (it.carry?.volume > 0) chipText = `已吸 ${it.carry.name} ${it.carry.volume}mL`;
                else if (isDropperEquipment(eq)) chipText = '空滴管';
                if (it.additive?.name) chipText = chipText ? `${chipText} · 含 ${it.additive.name}` : `含 ${it.additive.name}`;
                const net = isElectric ? nets[it.uid] || null : null;
                if (net && net.wired > 0) {
                  let cirChip = '';
                  if (!net.connected) cirChip = '接线未闭合';
                  else if (net.live) cirChip = net.cls === 'voltmeter' ? `U = ${net.U.toFixed(2)} V` : `通路 · I = ${net.I.toFixed(2)} A`;
                  else if ((net.cls === 'voltmeter' || net.cls === 'capacitor') && net.U > 0.05) cirChip = `U = ${net.U.toFixed(2)} V`;
                  else if (net.cls === 'switch' && net.on === false) cirChip = '开关断开';
                  else if (net.cls === 'diode' && net.on === false) cirChip = '反向截止';
                  else cirChip = '断路';
                  chipText = chipText ? `${chipText} · ${cirChip}` : cirChip;
                }

                let linkProp = null;
                if (heatLampUid) linkProp = { ...(linkProp || {}), heating: true };
                if (riderInfo) {
                  linkProp = {
                    ...(linkProp || {}),
                    rider: { key: riderInfo.key, moving: riderInfo.running, duration: Math.max(0.4, riderInfo.metric.T) },
                  };
                }
                if (it.additive) linkProp = { ...(linkProp || {}), additive: it.additive, dripAt: it.dripAt || 0 };
                if (it.carry?.volume > 0) linkProp = { ...(linkProp || {}), carry: it.carry };
                if (net) {
                  linkProp = {
                    ...(linkProp || {}),
                    circuit: { I: net.I, U: net.U, P: net.P, live: net.live, cls: net.cls, connected: net.connected, wired: net.wired },
                  };
                }
                const hint = dropTargets?.get(it.uid);
                const terms = isElectric ? terminalsFor(eq) : [];

                return (
                  <div
                    key={it.uid}
                    className={`wb-device ${isSelected ? 'is-selected' : ''} ${isDragging ? 'is-dragging' : ''} ${hint ? 'is-target' : ''}`}
                    style={{ left: it.x, top: it.y, width: DEVICE_W, height: DEVICE_H, '--lab': lab.color }}
                    role="group"
                    aria-label={`工作区设备：${eq.name}${isSelected ? '（已选中，下方属性面板可调参数）' : '（点击选中，拖动摆放）'}`}
                    aria-grabbed={isDragging}
                    data-equip-id={eq.id}
                    data-uid={it.uid}
                    data-selected={isSelected ? 'true' : 'false'}
                    data-link-chip={chipText || undefined}
                    onPointerDown={(e) => onItemPointerDown(e, it)}
                    onPointerMove={onItemPointerMove}
                    onPointerUp={endItemDrag}
                    onPointerCancel={endItemDrag}
                  >
                    <div className="wb-device-stage">
                      <SimStage sim={sim} values={it.p} link={linkProp} />
                    </div>
                    <span className="wb-device-name">{eq.name}</span>
                    {terms.map((t) => {
                      const key = `${it.uid}:${t.id}`;
                      const isConnected = connectedTerminals.has(key);
                      const isDraftFrom = Boolean(draft && draft.from.uid === it.uid && draft.from.t === t.id);
                      const isSnap = Boolean(draft && draft.snap && draft.snap.uid === it.uid && draft.snap.t === t.id);
                      return (
                        <button
                          key={t.id}
                          type="button"
                          className={`wb-terminal ${isConnected ? 'is-connected' : ''} ${isDraftFrom ? 'is-active' : ''} ${isSnap ? 'is-snap' : ''}`}
                          style={{
                            left: `${(t.x / 320) * 100}%`,
                            top: `${((t.y / 152) * DEVICE_STAGE_H / DEVICE_H) * 100}%`,
                          }}
                          data-terminal="1"
                          data-uid={it.uid}
                          data-tid={t.id}
                          aria-label={`${eq.name} ${t.label}${isConnected ? '（已接线）' : '（按住左键拖出导线）'}`}
                          title={`${t.label}：按住鼠标左键拖到另一元件的接线柱，连接导线`}
                          onPointerDown={(e) => onTerminalPointerDown(e, it, t)}
                          onClick={(e) => e.stopPropagation()}
                        />
                      );
                    })}
                    {chipText && <span className="wb-device-chip" aria-hidden="true">{chipText}</span>}
                    <button
                      type="button"
                      className="wb-device-del"
                      data-no-drag
                      aria-label={`删除器材：${eq.name}`}
                      title="删除器材"
                      onPointerDown={(e) => e.stopPropagation()}
                      onClick={(e) => { e.stopPropagation(); removeItem(it.uid); }}
                    >
                      <X size={13} aria-hidden="true" />
                    </button>
                    {hint && <span className="wb-target-hint">{hint}</span>}
                  </div>
                );
              })}

              {dragOver && <div className="wb-drop-hint" aria-hidden="true">松开鼠标，把器材放到这里</div>}
            </div>

            <footer className={`wb-inspector ${(selected || selectedWire || draft) ? 'is-active' : ''}`} aria-live="polite">
              {draft && (() => {
                const it = items.find((x) => x.uid === draft.from.uid);
                const eq = it && equipMap.get(it.equipId);
                const term = eq && terminalsFor(eq).find((t) => t.id === draft.from.t);
                return (
                  <div className="wb-insp-empty is-wiring">
                    <Cable size={16} aria-hidden="true" />
                    <span>正在接线：从「{eq?.name || '元件'} · {term?.label || draft.from.t}」按住左键拖到另一个元件的接线柱后松手；按 Esc 取消。</span>
                  </div>
                );
              })()}
              {!draft && selected && selectedEquip && selectedSim && (
                <>
                  <div className="wb-insp-top">
                    <span className="wb-insp-icon"><EquipIcon item={selectedEquip} size={28} /></span>
                    <div className="wb-insp-main">
                      <div className="wb-insp-head">
                        <strong>{selectedEquip.name}</strong>
                        <span className="wb-insp-title">{selectedSim.title}</span>
                        <span className="wb-insp-cat">{selectedEquip.category}</span>
                        <span className={`wb-insp-safety tone-${SAFETY_CLASS[selectedEquip.safety] || 'ok'}`}>安全 · {selectedEquip.safety}</span>
                      </div>
                      <p className={`wb-insp-effect ${relation ? 'is-relation' : ''}`} title={selectedEffectText}>
                        {selectedEffectText}
                      </p>
                    </div>
                    <div className="wb-insp-actions">
                      <button type="button" className="wb-btn wb-btn-soft" onClick={() => resetParams(selected.uid)} title="恢复这件设备的默认参数">
                        <RotateCcw size={14} aria-hidden="true" /> 恢复默认
                      </button>
                      <button type="button" className="wb-btn wb-btn-danger" onClick={() => removeItem(selected.uid)}>
                        <Trash2 size={14} aria-hidden="true" /> 删除器材
                      </button>
                    </div>
                  </div>
                  <div className="wb-insp-panel">
                    <SimPanel
                      sim={selectedSim}
                      values={selected.p}
                      onParam={(k, v) => updateParam(selected.uid, k, v)}
                      equip={selectedEquip}
                      net={selectedNet}
                      wired={isElectric && wires.length > 0}
                    />
                  </div>
                </>
              )}
              {!draft && !(selected && selectedEquip && selectedSim) && selectedWire && (
                <>
                  <div className="wb-insp-top">
                    <span className="wb-insp-icon wb-insp-icon-wire"><Cable size={20} aria-hidden="true" /></span>
                    <div className="wb-insp-main">
                      <div className="wb-insp-head">
                        <strong>导线</strong>
                        <span className="wb-insp-title">电路连接</span>
                        <span className="wb-insp-cat">{selectedWireInfo ? (selectedWireCurrent > 0.004 ? '有电流通过' : '无电流 / 极小') : '端点缺失'}</span>
                      </div>
                      <p className={`wb-insp-effect ${selectedWireCurrent > 0.004 ? 'is-relation' : ''}`}>
                        {selectedWireInfo
                          ? `${wireEndLabel(selectedWireInfo.a)} ↔ ${wireEndLabel(selectedWireInfo.b)} · 电流 I = ${selectedWireCurrent.toFixed(3)} A${selectedWireCurrent > 0.004 ? '' : '（回路断开，或为电压表等高阻支路）'} · 双击导线或按 Delete 删除`
                          : '导线端点对应的元件已不存在'}
                      </p>
                    </div>
                    <div className="wb-insp-actions">
                      <button type="button" className="wb-btn wb-btn-danger" onClick={() => removeWire(selectedWire.id)}>
                        <Trash2 size={14} aria-hidden="true" /> 删除导线
                      </button>
                    </div>
                  </div>
                  <div className="wb-insp-panel wb-insp-wire-tip">
                    <span>提示：从元件底部金色接线柱按住鼠标左键拖到另一接线柱即可继续添加导线；点击画布空白或按 Esc 取消选中。</span>
                  </div>
                </>
              )}
            </footer>
          </section>

          <aside className="wb-palette" aria-label={`${lab.name}可用器材`}>
            <div className="wb-pal-head">
              <div className="wb-pal-title">
                <h2>本实验室器材</h2>
                <span>{filtered.length} / {labItems.length} 件</span>
              </div>
              <label className="wb-search">
                <Search size={15} aria-hidden="true" />
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="搜索器材 / 效果 / 参数"
                  aria-label="搜索本实验室器材"
                />
                {query && (
                  <button type="button" onClick={() => setQuery('')} aria-label="清空器材搜索"><X size={13} /></button>
                )}
              </label>
              <div className="wb-cats" role="group" aria-label="按器材类别筛选">
                {categories.map((c) => (
                  <button
                    key={c}
                    type="button"
                    className={category === c ? 'is-active' : ''}
                    onClick={() => setCategory(c)}
                  >
                    {c}
                  </button>
                ))}
              </div>
            </div>
            <div className="wb-pal-list" data-testid="equipment-palette">
              {filtered.length === 0 ? (
                <div className="wb-pal-empty">
                  <p>没有匹配「{query}」的器材</p>
                  <button type="button" className="wb-btn wb-btn-ghost" onClick={() => { setQuery(''); setCategory('全部'); }}>重置筛选</button>
                </div>
              ) : filtered.map((item) => (
                <PaletteCard
                  key={item.id}
                  item={item}
                  dragging={draggingEquipId === item.id}
                  onAdd={(id) => addItem(id)}
                  onDragStart={onPaletteDragStart}
                  onDragEnd={onPaletteDragEnd}
                />
              ))}
            </div>
            <div className="wb-pal-foot">
              {isPhysicsLab
                ? `点击添加 · 拖到桌面或相互碰撞 · 每间实验室最多 ${MAX_ITEMS} 件`
                : isElectric
                  ? `点击添加 · 按住元件上的金色接线柱拖出导线 · 每间实验室最多 ${MAX_ITEMS} 件`
                  : `点击添加 · 拖入画布指定位置 · 拖到其他器材上联动 · 每间实验室最多 ${MAX_ITEMS} 件`}
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}
