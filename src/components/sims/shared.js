import { useRef } from 'react';

let seq = 0;

// 为每个仿真实例生成唯一的 SVG id（clipPath / filter / gradient），避免同屏多个装置 id 冲突
export function useSvgId(prefix = 'sim') {
  const ref = useRef('');
  if (!ref.current) {
    seq += 1;
    ref.current = `${prefix}-${seq}`;
  }
  return ref.current;
}

export const SIM_COLORS = {
  blue: '#7DB5FF',
  azure: '#4C8DFF',
  cyan: '#5AD8F5',
  amber: '#FFC46B',
  red: '#FF8B7A',
  green: '#5FE0AE',
  violet: '#B79CFF',
  ink: '#0B2148',
  deep: '#06152F',
  glass: 'rgba(125,181,255,.14)',
  glassLine: '#8FD6FF',
  text: '#DCEBFF',
  dim: '#8FAEE0',
};

export const fmt = (v, d = 1) => (Number.isFinite(v) ? Number(v).toFixed(d) : '—');
