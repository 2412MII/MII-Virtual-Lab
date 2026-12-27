// 化学玻璃仪器模型映射（纯函数）：按器材名称决定各自独立的 SVG 模型。
// 引擎仍保持 kind='vessel' 与 variant='liquid' | 'drip' | 'gas'（联动识别、默认参数不受影响），
// 只在这里把每件器材细分为具体仪器外形；渲染见 src/components/sims/GlasswareSims.jsx。

export const GLASSWARE_MODELS = [
  'beaker', 'test-tube', 'flask-round', 'flask-conical', 'flask-distill', 'volumetric-flask', 'cylinder', 'gas-jar',
  'glass-rod', 'tube-rack', 'iron-stand', 'tongs', 'spatula',
  'gas-wash', 'drying-tube', 'kipp',
  'dropper', 'pipette', 'funnel', 'separatory', 'burette-acid', 'burette-base', 'condenser',
];

export function glasswareModel(tag, variant = 'liquid') {
  const name = String(tag || '').replace(/\s+/g, '');
  const has = (...keys) => keys.some((k) => name.includes(k));

  if (variant === 'drip') {
    if (has('胶头滴管')) return 'dropper';
    if (has('酸式滴定管')) return 'burette-acid';
    if (has('碱式滴定管')) return 'burette-base';
    if (has('滴定管')) return 'burette-acid';
    if (has('移液管', '移液器')) return 'pipette';
    if (has('分液漏斗')) return 'separatory';
    if (has('漏斗')) return 'funnel';
    if (has('冷凝管')) return 'condenser';
    return 'drip-generic';
  }

  if (variant === 'gas') {
    if (has('洗气瓶')) return 'gas-wash';
    if (has('干燥管')) return 'drying-tube';
    if (has('启普发生器')) return 'kipp';
    if (has('集气瓶')) return 'gas-jar';
    return 'gas-generic';
  }

  // 液体容器与辅助工具：先匹配更具体的名称（试管架优先于试管）
  if (has('试管架')) return 'tube-rack';
  if (has('蒸馏烧瓶')) return 'flask-distill';
  if (has('圆底烧瓶')) return 'flask-round';
  if (has('锥形瓶')) return 'flask-conical';
  if (has('容量瓶')) return 'volumetric-flask';
  if (has('量筒')) return 'cylinder';
  if (has('集气瓶')) return 'gas-jar';
  if (has('试管')) return 'test-tube';
  if (has('烧杯')) return 'beaker';
  if (has('玻璃棒')) return 'glass-rod';
  if (has('铁架台')) return 'iron-stand';
  if (has('坩埚钳')) return 'tongs';
  if (has('药匙')) return 'spatula';
  if (variant === 'liquid') return 'beaker-generic';
  return 'liquid-generic';
}

// 便于测试 / 面板展示：某件容器类器材是否会按名称得到独立模型
export function isDistinctGlassware(tag, variant) {
  const m = glasswareModel(tag, variant);
  return Boolean(m) && !m.endsWith('generic');
}
