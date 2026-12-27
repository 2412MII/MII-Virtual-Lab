// 工作区画布布局的纯函数：放置、夹取、搜索匹配。与 React 解耦，便于单测。
// 画布上的设备尺寸：直接显示设备本体（SVG 比例 320:152），下方附一行名称
export const DEVICE_W = 224;
export const DEVICE_STAGE_H = 106;
export const DEVICE_NAME_H = 18;
export const DEVICE_H = DEVICE_STAGE_H + DEVICE_NAME_H;
// 兼容旧命名：画布上设备不再区分「紧凑 / 展开」两种尺寸，均使用设备本体尺寸
export const CARD_W = DEVICE_W;
export const CARD_H = DEVICE_H;
export const EXP_W = DEVICE_W;
export const EXP_H = DEVICE_H;
export const CARD_GAP = 16;
export const CARD_PAD = 14;
export const MAX_ITEMS = 48;

// 把设备夹取在画布可视范围内（cw/ch 为设备占位宽高）
export function clampCardPosition(x, y, w, h, cw = CARD_W, ch = CARD_H) {
  const width = Number.isFinite(w) && w > 0 ? w : cw + CARD_PAD * 2;
  const height = Number.isFinite(h) && h > 0 ? h : ch + CARD_PAD * 2;
  const maxX = Math.max(CARD_PAD, width - cw - CARD_PAD);
  const maxY = Math.max(CARD_PAD, height - ch - CARD_PAD);
  const nx = Math.min(Math.max(Number.isFinite(x) ? x : CARD_PAD, CARD_PAD), maxX);
  const ny = Math.min(Math.max(Number.isFinite(y) ? y : CARD_PAD, CARD_PAD), maxY);
  return { x: Math.round(nx), y: Math.round(ny) };
}

// 为新增器材找一个不与已有卡片重叠的网格空位（按当前器材数量顺序填充）
export function nextFreeSpot(items, w, h) {
  const list = Array.isArray(items) ? items : [];
  const width = Number.isFinite(w) && w > 0 ? w : 960;
  const height = Number.isFinite(h) && h > 0 ? h : 640;
  const usableW = Math.max(CARD_W, width - CARD_PAD * 2);
  const usableH = Math.max(CARD_H, height - CARD_PAD * 2);
  const cols = Math.max(1, Math.floor((usableW + CARD_GAP) / (CARD_W + CARD_GAP)));
  const rows = Math.max(1, Math.floor((usableH + CARD_GAP) / (CARD_H + CARD_GAP)));
  const cells = cols * rows;
  for (let pass = 0; pass < 2; pass += 1) {
    for (let k = 0; k < cells; k += 1) {
      const idx = (list.length + k) % cells;
      const x = CARD_PAD + (idx % cols) * (CARD_W + CARD_GAP);
      const y = CARD_PAD + Math.floor(idx / cols) * (CARD_H + CARD_GAP);
      const p = clampCardPosition(x, y, width, height);
      const overlap = list.some((it) => Math.abs(it.x - p.x) < CARD_W * 0.7 && Math.abs(it.y - p.y) < CARD_H * 0.7);
      if (!overlap) return p;
    }
  }
  const n = list.length;
  const spanX = Math.max(1, usableW - CARD_W + 1);
  const spanY = Math.max(1, usableH - CARD_H + 1);
  return clampCardPosition(CARD_PAD + ((n * 24) % spanX), CARD_PAD + ((n * 20) % spanY), width, height);
}

// 为「新添加并自动展开」的器材找一块尽量不遮挡已有器材的位置（扫描候选点，最小化重叠面积，偏好左上）
export function findFreeSpot(items, w, h, cw = EXP_W, ch = EXP_H) {
  const width = Number.isFinite(w) && w > 0 ? w : 960;
  const height = Number.isFinite(h) && h > 0 ? h : 640;
  const list = Array.isArray(items) ? items : [];
  const maxX = Math.max(CARD_PAD, width - cw - CARD_PAD);
  const maxY = Math.max(CARD_PAD, height - ch - CARD_PAD);
  if (list.length === 0) return { x: CARD_PAD, y: CARD_PAD };
  const step = 26;
  let best = { x: CARD_PAD, y: CARD_PAD };
  let bestCost = Infinity;
  for (let y = CARD_PAD; y <= maxY + 0.5; y += step) {
    for (let x = CARD_PAD; x <= maxX + 0.5; x += step) {
      const px = Math.min(Math.round(x), maxX);
      const py = Math.min(Math.round(y), maxY);
      let cost = (px + py) * 0.4;
      for (const it of list) {
        const ox = Math.min(px + cw, it.x + CARD_W) - Math.max(px, it.x);
        const oy = Math.min(py + ch, it.y + CARD_H) - Math.max(py, it.y);
        if (ox > 0 && oy > 0) cost += ox * oy + 6000;
      }
      if (cost < bestCost) {
        bestCost = cost;
        best = { x: px, y: py };
      }
    }
  }
  return best;
}

// 器材当前占位矩形：选中展开时用展开尺寸，否则用紧凑尺寸
export function footprintOf(item, expanded = false) {
  return { x: item.x, y: item.y, w: expanded ? EXP_W : CARD_W, h: expanded ? EXP_H : CARD_H };
}

// 右侧器材栏搜索：名称 / 类别 / 效果 / 参数 / 实验类型 全文匹配，支持空格分词
export function matchesEquipmentQuery(item, query) {
  const q = String(query || '').trim().toLowerCase();
  if (!q) return true;
  if (!item) return false;
  const hay = [
    item.name,
    item.category,
    item.subjectLabel,
    item.description,
    ...(item.effects || []),
    ...(item.experimentTypes || []),
    ...(item.interfaces || []),
    ...Object.values(item.parameters || {}),
  ].join(' ').toLowerCase();
  return q.split(/\s+/).every((token) => hay.includes(token));
}

export function buildWorkspaceSummary(items, nameOf) {
  if (!items || items.length === 0) return '';
  return items.map((it) => nameOf(it.equipId)).filter(Boolean).join('、');
}
