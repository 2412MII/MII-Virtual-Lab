import { SIM_COLORS as C } from './shared.js';
import { useSvgId } from './shared.js';
import { glasswareModel } from '../../engine/glassware.js';

// 基础化学玻璃仪器：按仪器名称绘制各自独立的外形（烧杯 / 试管 / 圆底烧瓶 / 锥形瓶 / 蒸馏烧瓶 / 容量瓶 / 量筒 /
// 集气瓶 / 洗气瓶 / 干燥管 / 启普发生器 / 胶头滴管 / 移液管 / 普通漏斗 / 分液漏斗 / 酸式与碱式滴定管 / 冷凝管 /
// 玻璃棒 / 试管架 / 铁架台 / 坩埚钳 / 药匙）。液体体积 v.a、加热档位 v.b、开关 v.on 与 link（滴入试剂、滴管携液等）沿用原引擎参数。

const GLASS = 'rgba(125,181,255,.07)';
const LINE = C.glassLine;
const WATER = '#4FB6E8';

function Tube({ d, w = 8 }) {
  return (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d={d} stroke={LINE} strokeWidth={w} />
      <path d={d} stroke="#071B3B" strokeWidth={Math.max(1, w - 2.8)} />
      <path d={d} stroke="rgba(125,181,255,.15)" strokeWidth={Math.max(1, w - 4)} />
    </g>
  );
}

function Bubbles({ x = 160, y = 130, top = 70, spread = 20, count = 5, color = '#EAF6FF', active = false }) {
  if (!active) return null;
  return Array.from({ length: count }).map((_, i) => {
    const bx = x + (((i * 37) % (spread * 2 + 1)) - spread);
    const dur = 1.15 + (i % 3) * 0.28;
    return (
      <circle key={i} cx={bx} cy={y} r={1.9 + (i % 3) * 0.7} fill={color} opacity=".8">
        <animate attributeName="cy" values={`${y};${top}`} dur={`${dur}s`} begin={`${i * 0.21}s`} repeatCount="indefinite" />
        <animate attributeName="opacity" values=".85;0" dur={`${dur}s`} begin={`${i * 0.21}s`} repeatCount="indefinite" />
      </circle>
    );
  });
}

function Steam({ x = 160, y = 40, show = false }) {
  if (!show) return null;
  return [0, 1].map((i) => (
    <path key={i} d={`M${x - 12 + i * 24} ${y} q-7 -10 0 -19 q7 -9 0 -15`} fill="none" stroke="#BFD9FF" strokeWidth="2.1" strokeLinecap="round" opacity=".5">
      <animate attributeName="opacity" values=".12;.65;.12" dur={`${1.9 + i * 0.4}s`} repeatCount="indefinite" />
    </path>
  ));
}

function Drops({ x = 160, from = 128, to = 148, active = false, color = '#8FD6FF', rate = 4 }) {
  if (!active) return null;
  const dur = Math.max(0.26, 1.3 / Math.max(rate || 4, 1));
  return [0, 1].map((i) => (
    <circle key={i} cx={x} cy={from} r="2.9" fill={color} opacity=".95">
      <animate attributeName="cy" values={`${from};${to}`} dur={`${dur}s`} begin={`${(i * dur) / 2}s`} repeatCount="indefinite" />
      <animate attributeName="opacity" values="0;1;1;0" dur={`${dur}s`} begin={`${(i * dur) / 2}s`} repeatCount="indefinite" />
    </circle>
  ));
}

function Heater({ x = 160, w = 108, y = 138, on = false, level = 0 }) {
  return (
    <g>
      <rect x={x - w / 2} y={y} width={w} height="8" rx="4" fill="#1D4285" stroke={LINE} strokeWidth="1.4" />
      <circle cx={x - w / 2 + 22} cy={y + 4} r="2.5" fill={on ? C.amber : '#51678F'} />
      <circle cx={x + w / 2 - 22} cy={y + 4} r="2.5" fill={on ? C.amber : '#51678F'} />
      {on && <rect x={x - w / 2 - 2} y={y} width={w + 4} height="8" rx="4" fill="rgba(255,196,107,.28)" />}
      {on && level > 0 && <circle cx={x + 4} cy={y - 1} r="4.2" fill={C.amber} opacity=".8" />}
    </g>
  );
}

export function GlasswareGlyph({ tag, variant, v, out, link }) {
  const uid = useSvgId('gw');
  const model = glasswareModel(tag, variant);
  const additive = link?.additive || null;
  const carried = link?.carry || null;
  const dripAt = Boolean(link?.dripAt);
  const temp = Number.isFinite(out?.temp) ? out.temp : 25;
  const frac = Math.max(0.04, Math.min(1, (Number.isFinite(v.a) ? v.a : 45) / 100));
  const hot = Boolean(v.on) && (v.b || 0) > 15 && temp > 27;
  const boiling = temp >= 85;
  const liquid = additive ? additive.color : temp > 70 ? '#FF9A6B' : WATER;
  const fillOp = additive ? 0.82 : 0.62;

  /* ============================ 烧杯 ============================ */
  if (model === 'beaker' || model === 'beaker-generic' || model === 'liquid-generic') {
    const fillH = frac * 84;
    return (
      <g>
        <defs><clipPath id={`${uid}-c`}><path d="M122 48 V122 Q122 134 134 134 H186 Q198 134 198 122 V48 Z" /></clipPath></defs>
        <path d="M122 48 V122 Q122 134 134 134 H186 Q198 134 198 122 V48" fill={GLASS} stroke={LINE} strokeWidth="2" />
        <path d="M122 48 Q114 46 110 40" fill="none" stroke={LINE} strokeWidth="2" strokeLinecap="round" />
        <line x1="122" y1="48" x2="198" y2="48" stroke={LINE} strokeWidth="1.6" opacity=".45" />
        <g clipPath={`url(#${uid}-c)`}>
          <rect x="122" y={134 - fillH} width="76" height={fillH} fill={liquid} opacity={fillOp} />
          <ellipse cx="160" cy={134 - fillH} rx="37" ry="2.8" fill={liquid} opacity=".9" />
          <rect x="128" y={134 - fillH + 5} width="9" height={Math.max(3, fillH - 12)} rx="3" fill="#fff" opacity=".14" />
        </g>
        {[0, 1, 2, 3, 4].map((i) => <line key={i} x1={i % 2 ? 190 : 184} y1={64 + i * 12} x2="197" y2={64 + i * 12} stroke="rgba(191,217,255,.55)" strokeWidth="1.2" />)}
        {hot && <Bubbles x={160} y={130} top={134 - fillH + 4} spread={24} count={5} active />}
        {boiling && <Steam x={160} y={44} show />}
        <Heater on={v.on} level={v.b} />
        {dripAt && <Drops x={168} from={24} to={128} active color={liquid} rate={4} />}
      </g>
    );
  }

  /* ============================ 试管 ============================ */
  if (model === 'test-tube') {
    const fillH = frac * 100;
    return (
      <g>
        <defs><clipPath id={`${uid}-c`}><path d="M143 22 V114 Q143 134 160 134 Q177 134 177 114 V22 Z" /></clipPath></defs>
        {v.on && <ellipse cx="160" cy="132" rx="32" ry="12" fill="#FFC46B" opacity=".16" />}
        <path d="M143 22 V114 Q143 134 160 134 Q177 134 177 114 V22" fill={GLASS} stroke={LINE} strokeWidth="2" />
        <line x1="136" y1="20" x2="184" y2="20" stroke={LINE} strokeWidth="2.2" strokeLinecap="round" />
        <g clipPath={`url(#${uid}-c)`}>
          <rect x="143" y={134 - fillH} width="34" height={fillH} fill={liquid} opacity={fillOp} />
          <ellipse cx="160" cy={134 - fillH} rx="16" ry="2.6" fill={liquid} opacity=".9" />
          <rect x="147" y={134 - fillH + 4} width="5" height={Math.max(2, fillH - 12)} rx="2.5" fill="#fff" opacity=".16" />
        </g>
        {[0, 1, 2, 3].map((i) => <line key={i} x1={i % 2 ? 168 : 172} y1={54 + i * 16} x2="176" y2={54 + i * 16} stroke="rgba(191,217,255,.5)" strokeWidth="1.1" />)}
        {hot && <Bubbles x={160} y={128} top={134 - fillH + 5} spread={8} count={4} active />}
        {boiling && <Steam x={160} y={16} show />}
        {dripAt && <Drops x={160} from={14} to={42} active color={liquid} rate={4} />}
      </g>
    );
  }

  /* ============================ 圆底烧瓶 ============================ */
  if (model === 'flask-round') {
    const fillH = frac * 74;
    return (
      <g>
        <defs><clipPath id={`${uid}-c`}><circle cx="160" cy="96" r="39" /></clipPath></defs>
        {v.on && <ellipse cx="160" cy="134" rx="34" ry="10" fill="#FFC46B" opacity=".18" />}
        <circle cx="160" cy="96" r="41" fill={GLASS} stroke={LINE} strokeWidth="2" />
        <path d="M148 28 V66 M172 28 V66" fill="none" stroke={LINE} strokeWidth="2" strokeLinecap="round" />
        <line x1="143" y1="28" x2="177" y2="28" stroke={LINE} strokeWidth="2.2" strokeLinecap="round" />
        <rect x="148" y="30" width="24" height="34" fill={GLASS} opacity=".6" />
        <g clipPath={`url(#${uid}-c)`}>
          <rect x="120" y={135 - fillH} width="80" height={fillH} fill={liquid} opacity={fillOp} />
          <ellipse cx="160" cy={135 - fillH} rx="22" ry="3" fill={liquid} opacity=".9" />
        </g>
        {hot && <Bubbles x={160} y={130} top={135 - fillH + 5} spread={20} count={5} active />}
        {boiling && <Steam x={160} y={20} show />}
        <path d="M124 136 Q160 149 196 136" fill="none" stroke="#4F79BD" strokeWidth="4" strokeLinecap="round" />
        {dripAt && <Drops x={160} from={12} to={62} active color={liquid} rate={4} />}
      </g>
    );
  }

  /* ============================ 锥形瓶 ============================ */
  if (model === 'flask-conical') {
    const fillH = frac * 92;
    return (
      <g>
        <defs><clipPath id={`${uid}-c`}><path d="M148 22 V43 L108 126 Q104 136 116 136 H204 Q216 136 212 126 L172 43 V22 Z" /></clipPath></defs>
        <path d="M148 22 V43 L108 126 Q104 136 116 136 H204 Q216 136 212 126 L172 43 V22" fill={GLASS} stroke={LINE} strokeWidth="2" strokeLinejoin="round" />
        <line x1="143" y1="22" x2="177" y2="22" stroke={LINE} strokeWidth="2.2" strokeLinecap="round" />
        <g clipPath={`url(#${uid}-c)`}>
          <rect x="100" y={136 - fillH} width="120" height={fillH} fill={liquid} opacity={fillOp} />
          <ellipse cx="160" cy={136 - fillH} rx={Math.min(46, 14 + fillH * 0.4)} ry="2.8" fill={liquid} opacity=".9" />
        </g>
        {[0, 1, 2].map((i) => <line key={i} x1={i === 0 ? 194 : 198} y1={86 + i * 11} x2="207" y2={86 + i * 11} stroke="rgba(191,217,255,.5)" strokeWidth="1.1" />)}
        {hot && <Bubbles x={160} y={130} top={136 - fillH + 5} spread={24} count={5} active />}
        {boiling && <Steam x={160} y={18} show />}
        <Heater on={v.on} level={v.b} y={138} w={108} />
        {dripAt && <Drops x={168} from={12} to={64} active color={liquid} rate={4} />}
      </g>
    );
  }

  /* ============================ 蒸馏烧瓶 ============================ */
  if (model === 'flask-distill') {
    const fillH = frac * 66;
    return (
      <g>
        <defs><clipPath id={`${uid}-c`}><circle cx="152" cy="99" r="33" /></clipPath></defs>
        {v.on && <ellipse cx="152" cy="134" rx="28" ry="9" fill="#FFC46B" opacity=".18" />}
        <circle cx="152" cy="99" r="35" fill={GLASS} stroke={LINE} strokeWidth="2" />
        <path d="M142 30 V68 M162 30 V68" fill="none" stroke={LINE} strokeWidth="2" strokeLinecap="round" />
        <line x1="137" y1="30" x2="167" y2="30" stroke={LINE} strokeWidth="2.2" strokeLinecap="round" />
        <rect x="143" y="32" width="18" height="36" fill={GLASS} opacity=".55" />
        <rect x="141" y="16" width="22" height="12" rx="3" fill="#4F79BD" stroke={LINE} strokeWidth="1.2" />
        <Tube d="M160 44 H204 Q212 46 216 56 L221 66" w={10} />
        <g clipPath={`url(#${uid}-c)`}>
          <rect x="118" y={132 - fillH} width="68" height={fillH} fill={liquid} opacity={fillOp} />
          <ellipse cx="152" cy={132 - fillH} rx="17" ry="2.8" fill={liquid} opacity=".9" />
        </g>
        {hot && <Bubbles x={152} y={128} top={132 - fillH + 5} spread={14} count={4} active />}
        {boiling && <Steam x={152} y={16} show />}
        <path d="M120 138 Q152 149 184 138" fill="none" stroke="#4F79BD" strokeWidth="4" strokeLinecap="round" />
        {dripAt && <Drops x={160} from={52} to={80} active color={liquid} rate={4} />}
      </g>
    );
  }

  /* ============================ 容量瓶 ============================ */
  if (model === 'volumetric-flask') {
    const fillH = frac * 82;
    return (
      <g>
        <defs><clipPath id={`${uid}-c`}><path d="M150 28 V62 C150 72 112 80 112 112 C112 132 130 140 160 140 C190 140 208 132 208 112 C208 80 170 72 170 62 V28 Z" /></clipPath></defs>
        <path d="M150 28 V62 C150 72 112 80 112 112 C112 132 130 140 160 140 C190 140 208 132 208 112 C208 80 170 72 170 62 V28" fill={GLASS} stroke={LINE} strokeWidth="2" />
        <path d="M152 12 H168 L165 28 H155 Z" fill="rgba(125,181,255,.18)" stroke={LINE} strokeWidth="1.6" />
        <line x1="143" y1="28" x2="177" y2="28" stroke={LINE} strokeWidth="2.2" strokeLinecap="round" />
        <line x1="150" y1="42" x2="170" y2="42" stroke="#FF8B7A" strokeWidth="2.2" />
        <g clipPath={`url(#${uid}-c)`}>
          <rect x="108" y={140 - fillH} width="104" height={fillH} fill={liquid} opacity={fillOp} />
          <ellipse cx="160" cy={140 - fillH} rx={Math.min(46, 18 + fillH * 0.35)} ry="3" fill={liquid} opacity=".9" />
        </g>
        {hot && <Bubbles x={160} y={132} top={140 - fillH + 5} spread={28} count={4} active />}
        {boiling && <Steam x={160} y={8} show />}
        {dripAt && <Drops x={160} from={8} to={30} active color={liquid} rate={4} />}
      </g>
    );
  }

  /* ============================ 量筒 ============================ */
  if (model === 'cylinder') {
    const fillH = frac * 96;
    return (
      <g>
        <defs><clipPath id={`${uid}-c`}><path d="M146 22 V114 Q146 122 154 122 H166 Q174 122 174 114 V22 Z" /></clipPath></defs>
        <path d="M128 124 L120 134 Q118 140 126 142 H194 Q202 140 200 134 L192 124 Z" fill="#1D4285" stroke={LINE} strokeWidth="1.8" />
        <path d="M146 22 V114 Q146 122 154 122 H166 Q174 122 174 114 V22" fill={GLASS} stroke={LINE} strokeWidth="2" />
        <path d="M146 22 Q138 20 134 14" fill="none" stroke={LINE} strokeWidth="2" strokeLinecap="round" />
        <g clipPath={`url(#${uid}-c)`}>
          <rect x="146" y={120 - fillH} width="28" height={fillH} fill={liquid} opacity={fillOp} />
          <ellipse cx="160" cy={120 - fillH} rx="13" ry="2.6" fill={liquid} opacity=".92" />
        </g>
        {Array.from({ length: 9 }).map((_, i) => (
          <line key={i} x1={i % 3 === 0 ? 157 : 164} y1={36 + i * 9} x2="173" y2={36 + i * 9} stroke="rgba(191,217,255,.55)" strokeWidth="1.1" />
        ))}
        <line x1="150" y1="30" x2="150" y2="106" stroke="#fff" strokeWidth="2" opacity=".12" />
        {dripAt && <Drops x={160} from={8} to={24} active color={liquid} rate={4} />}
      </g>
    );
  }

  /* ============================ 集气瓶 ============================ */
  if (model === 'gas-jar') {
    const isGas = variant === 'gas';
    const liqFrac = isGas ? Math.max(0, Math.min(1, (v.b || 0) / 100)) : frac;
    const gasH = isGas && v.on ? 18 + ((v.a || 0) / 100) * 54 : 0;
    const fillH = liqFrac * 64;
    return (
      <g>
        <defs><clipPath id={`${uid}-c`}><path d="M134 54 V126 Q134 136 144 136 H176 Q186 136 186 126 V54 Z" /></clipPath></defs>
        <path d="M134 54 V126 Q134 136 144 136 H176 Q186 136 186 126 V54 Z" fill={GLASS} stroke={LINE} strokeWidth="2" />
        <rect x="126" y="42" width="68" height="12" rx="3" fill="rgba(125,181,255,.13)" stroke={LINE} strokeWidth="2" />
        <rect x="150" y="22" width="48" height="7" rx="2" fill="rgba(125,181,255,.16)" stroke={LINE} strokeWidth="1.6" transform="rotate(-7 174 25)" />
        <g clipPath={`url(#${uid}-c)`}>
          {gasH > 0 && <rect x="134" y={132 - fillH - gasH} width="52" height={gasH} fill="#5AD8F5" opacity=".18" />}
          {fillH > 0 && <rect x="134" y={133 - fillH} width="52" height={fillH} fill={liquid} opacity={fillOp} />}
          {fillH > 0 && <ellipse cx="160" cy={133 - fillH} rx="25" ry="2.4" fill={liquid} opacity=".85" />}
        </g>
        {isGas && v.on && Array.from({ length: 4 }).map((_, i) => {
          const fromY = 130 - fillH;
          const toY = Math.max(60, 130 - fillH - gasH - 6);
          return (
            <circle key={i} cx={146 + (i % 2) * 14 + (i > 1 ? 12 : 0)} cy={fromY} r={1.9 + (i % 2) * 0.6} fill="#EAF6FF" opacity=".8">
              <animate attributeName="cy" values={`${fromY};${toY}`} dur={`${1.35 + i * 0.25}s`} repeatCount="indefinite" />
              <animate attributeName="opacity" values=".8;0" dur={`${1.35 + i * 0.25}s`} repeatCount="indefinite" />
            </circle>
          );
        })}
        {!isGas && hot && <Bubbles x={160} y={130} top={133 - fillH + 4} spread={16} count={4} active />}
        {!isGas && boiling && <Steam x={160} y={20} show />}
        {!isGas && <Heater on={v.on} level={v.b} y={139} w={94} />}
        {dripAt && <Drops x={160} from={30} to={64} active color={liquid} rate={4} />}
      </g>
    );
  }

  /* ============================ 洗气瓶 ============================ */
  if (model === 'gas-wash' || model === 'gas-generic') {
    const lvl = Math.max(0.06, Math.min(1, (v.b ?? 50) / 100));
    const fillH = lvl * 64;
    const bubbling = Boolean(v.on) && (v.a || 0) > 0;
    const dur = Math.max(0.5, 1.7 - ((v.a || 0) / 100) * 1.2);
    return (
      <g>
        <defs><clipPath id={`${uid}-c`}><path d="M112 58 Q112 44 126 44 H194 Q208 44 208 58 V124 Q208 136 196 136 H124 Q112 136 112 124 Z" /></clipPath></defs>
        <path d="M112 58 Q112 44 126 44 H194 Q208 44 208 58 V124 Q208 136 196 136 H124 Q112 136 112 124 Z" fill={GLASS} stroke={LINE} strokeWidth="2" />
        <rect x="134" y="32" width="52" height="14" rx="4" fill="#4F79BD" stroke={LINE} strokeWidth="1.4" />
        <g clipPath={`url(#${uid}-c)`}>
          <rect x="112" y={134 - fillH} width="96" height={fillH} fill="#4FB6E8" opacity=".55" />
          <ellipse cx="160" cy={134 - fillH} rx="46" ry="2.8" fill="#7FD4F5" opacity=".7" />
        </g>
        <Tube d="M148 16 V116" w={7} />
        <Tube d="M172 34 V20 Q172 14 180 14 H214" w={7} />
        {bubbling && Array.from({ length: 5 }).map((_, i) => (
          <circle key={i} cx={148 + (i % 2) * 4} cy={118} r={2 + (i % 3) * 0.7} fill="#EAF6FF" opacity=".85">
            <animate attributeName="cy" values={`118;${134 - fillH + 4}`} dur={`${dur + i * 0.12}s`} repeatCount="indefinite" />
            <animate attributeName="opacity" values=".85;0" dur={`${dur + i * 0.12}s`} repeatCount="indefinite" />
          </circle>
        ))}
        {bubbling && [0, 1].map((i) => (
          <path key={i} d={`M${216 + i * 7} 14 q9 4 11 10`} fill="none" stroke={C.cyan} strokeWidth="2" strokeLinecap="round" strokeDasharray="4 5" className="sim-dash-flow" opacity=".8" />
        ))}
      </g>
    );
  }

  /* ============================ 干燥管（U 形） ============================ */
  if (model === 'drying-tube') {
    const fill = Math.max(0.12, Math.min(1, (v.b ?? 50) / 100));
    const flow = Boolean(v.on) && (v.a || 0) > 0;
    const flowDur = Math.max(1.3, 3.2 - ((v.a || 0) / 100) * 1.8);
    const granules = [];
    for (let row = 0; row < 3; row += 1) {
      for (let col = 0; col < 5; col += 1) {
        granules.push({ x: 144 + col * 8, y: 128 - row * 9, c: ['#DCEBFF', '#8FD6FF', '#FFC46B'][(row + col) % 3] });
      }
    }
    const shown = Math.max(4, Math.round(granules.length * fill));
    return (
      <g>
        <Tube d="M130 18 V104 Q130 124 152 124 H168 Q190 124 190 104 V18" w={24} />
        <line x1="114" y1="18" x2="146" y2="18" stroke={LINE} strokeWidth="2.4" strokeLinecap="round" />
        <line x1="174" y1="18" x2="206" y2="18" stroke={LINE} strokeWidth="2.4" strokeLinecap="round" />
        {granules.slice(0, shown).map((g, i) => (
          <circle key={i} cx={g.x} cy={g.y} r="4.2" fill={g.c} opacity=".88" />
        ))}
        {flow && Array.from({ length: 3 }).map((_, i) => (
          <circle key={i} cx="130" cy="18" r="2.6" fill={C.cyan} opacity=".9">
            <animateMotion dur={`${flowDur}s`} begin={`${i * 0.42}s`} repeatCount="indefinite" path="M130 18 V104 Q130 124 152 124 H168 Q190 124 190 104 V18" />
            <animate attributeName="opacity" values="0;1;1;0" dur={`${flowDur}s`} begin={`${i * 0.42}s`} repeatCount="indefinite" />
          </circle>
        ))}
        {flow && <path d="M190 16 V4 M184 10 L190 4 L196 10" fill="none" stroke={C.cyan} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" opacity=".8" />}
      </g>
    );
  }

  /* ============================ 启普发生器 ============================ */
  if (model === 'kipp') {
    const flowing = Boolean(v.on) && (v.a || 0) > 0;
    const dur = Math.max(0.55, 1.6 - ((v.a || 0) / 100) * 1.0);
    return (
      <g>
        {/* 球形漏斗 */}
        <path d="M152 8 H168 L165 20 H155 Z" fill={GLASS} stroke={LINE} strokeWidth="1.8" />
        <rect x="157" y="20" width="6" height="24" fill="rgba(125,181,255,.1)" stroke={LINE} strokeWidth="1.4" />
        <circle cx="160" cy="44" r="18" fill={GLASS} stroke={LINE} strokeWidth="2" />
        {/* 中球（固体） */}
        <circle cx="160" cy="82" r="26" fill={GLASS} stroke={LINE} strokeWidth="2" />
        {Array.from({ length: 10 }).map((_, i) => (
          <circle key={i} cx={145 + (i % 5) * 7 + (Math.floor(i / 5) % 2) * 3} cy={96 - Math.floor(i / 5) * 6} r="3" fill="#C9D6EA" opacity=".78" />
        ))}
        {/* 下球（酸液） */}
        <circle cx="160" cy="118" r="17" fill={GLASS} stroke={LINE} strokeWidth="2" />
        <path d="M147 121 A13.5 13.5 0 0 0 173 121 Q160 129 147 121 Z" fill="#4FB6E8" opacity=".72" />
        <Bubbles x={160} y={122} top={108} spread={8} count={3} active={flowing} />
        {/* 导气管 + 旋塞 */}
        <path d="M186 82 H212 V94" fill="none" stroke={LINE} strokeWidth="2.2" strokeLinecap="round" />
        <circle cx="212" cy="100" r="7" fill="#1D4285" stroke={LINE} strokeWidth="1.6" />
        <line x1="212" y1="100" x2={v.on ? 219 : 212} y2={v.on ? 100 : 93} stroke={C.amber} strokeWidth="3" strokeLinecap="round" />
        {flowing && [0, 1, 2].map((i) => (
          <circle key={i} cx="212" cy="110" r="2.6" fill={C.cyan} opacity=".9">
            <animate attributeName="cy" values="110;142" dur={`${dur}s`} begin={`${i * 0.24}s`} repeatCount="indefinite" />
            <animate attributeName="opacity" values=".9;0" dur={`${dur}s`} begin={`${i * 0.24}s`} repeatCount="indefinite" />
          </circle>
        ))}
      </g>
    );
  }

  /* ============================ 胶头滴管 ============================ */
  if (model === 'dropper' || model === 'drip-generic') {
    const fillColor = carried?.color || '#4FB6E8';
    const level = carried ? 0.82 : Math.max(0.14, Math.min(1, (v.b ?? 60) / 100));
    const topY = 44 + (1 - level) * 68;
    return (
      <g>
        <path d="M146 36 V24 Q146 8 160 8 Q174 8 174 24 V36 Z" fill="#2F5FA8" stroke="#8FB8F5" strokeWidth="1.8" />
        <path d="M151 24 Q153 14 160 12" fill="none" stroke="#fff" strokeWidth="2" opacity=".25" strokeLinecap="round" />
        <rect x="148" y="36" width="24" height="8" rx="2.5" fill="#4F79BD" stroke={LINE} strokeWidth="1.2" />
        <path d="M153 44 V112 L157 126 V132 H163 V126 L167 112 V44 Z" fill={GLASS} stroke={LINE} strokeWidth="2" strokeLinejoin="round" />
        <rect x="156" y={topY} width="8" height={Math.max(3, 128 - topY)} fill={fillColor} opacity=".85" />
        <ellipse cx="160" cy={topY} rx="4" ry="1.6" fill="#fff" opacity=".35" />
        {[0, 1, 2, 3].map((i) => <line key={i} x1="167" y1={56 + i * 14} x2="174" y2={56 + i * 14} stroke="rgba(191,217,255,.55)" strokeWidth="1.1" />)}
        <Drops x={160} from={132} to={150} active={v.on} color={fillColor} rate={v.a} />
      </g>
    );
  }

  /* ============================ 移液管 ============================ */
  if (model === 'pipette') {
    const fillColor = carried?.color || '#4FB6E8';
    const level = carried ? 0.7 : Math.max(0.1, Math.min(1, (v.b ?? 60) / 100));
    const topY = 38 + (1 - level) * 52;
    return (
      <g>
        <rect x="152" y="8" width="16" height="8" rx="3" fill="#4F79BD" stroke={LINE} strokeWidth="1.2" />
        <path d="M156 16 V48 M164 16 V48" stroke={LINE} strokeWidth="2" strokeLinecap="round" />
        <ellipse cx="160" cy="64" rx="12" ry="16" fill={GLASS} stroke={LINE} strokeWidth="2" />
        <path d="M155 80 V116 L157 126 L160 133 L163 126 V116 V80 Z" fill={GLASS} stroke={LINE} strokeWidth="1.9" strokeLinejoin="round" />
        <rect x="155.5" y={Math.max(16, topY)} width="9" height={Math.max(4, 128 - Math.max(16, topY))} fill={fillColor} opacity=".8" rx="3" />
        <ellipse cx="160" cy="64" rx="8" ry="11" fill={fillColor} opacity=".72" />
        <line x1="150" y1="44" x2="170" y2="44" stroke="#FFC46B" strokeWidth="1.8" />
        {[0, 1, 2].map((i) => <line key={i} x1="155" y1={86 + i * 10} x2="167" y2={86 + i * 10} stroke="rgba(191,217,255,.5)" strokeWidth="1" />)}
        <Drops x={160} from={133} to={150} active={v.on} color={fillColor} rate={v.a} />
      </g>
    );
  }

  /* ============================ 普通漏斗 ============================ */
  if (model === 'funnel') {
    const lvl = Math.max(0.08, Math.min(1, (v.b ?? 60) / 100));
    const clipD = 'M110 32 H210 L164 92 H156 Z';
    return (
      <g>
        <defs><clipPath id={`${uid}-c`}><path d={clipD} /></clipPath></defs>
        <path d="M98 28 H222 L166 94 V130 H154 V94 Z" fill={GLASS} stroke={LINE} strokeWidth="2" strokeLinejoin="round" />
        <path d="M114 34 H206 L163 86 H157 Z" fill="rgba(255,255,255,.1)" stroke="rgba(255,255,255,.32)" strokeWidth="1.2" strokeDasharray="4 3" />
        <g clipPath={`url(#${uid}-c)`}>
          <rect x="108" y={92 - lvl * 56} width="104" height={lvl * 56} fill="#4FB6E8" opacity=".6" />
        </g>
        <line x1="154" y1="94" x2="154" y2="130" stroke="#fff" strokeWidth="1.8" opacity=".14" />
        <Drops x={160} from={130} to={150} active={v.on} color="#8FD6FF" rate={v.a} />
      </g>
    );
  }

  /* ============================ 分液漏斗 ============================ */
  if (model === 'separatory') {
    const lvl = Math.max(0.2, Math.min(1, (v.b ?? 60) / 100));
    const body = 'M148 30 V36 C132 44 124 56 124 72 C124 90 142 100 156 104 H164 C178 100 196 90 196 72 C196 56 188 44 172 36 V30 Z';
    const lowerH = 10 + lvl * 42;
    return (
      <g>
        <defs><clipPath id={`${uid}-c`}><path d={body} /></clipPath></defs>
        <path d={body} fill={GLASS} stroke={LINE} strokeWidth="2" />
        <path d="M152 12 H168 L165 30 H155 Z" fill="rgba(125,181,255,.18)" stroke={LINE} strokeWidth="1.8" />
        <g clipPath={`url(#${uid}-c)`}>
          <rect x="122" y={102 - lowerH} width="78" height={lowerH} fill="#4FB6E8" opacity=".68" />
          <rect x="122" y={102 - lowerH - 16} width="78" height="16" fill="#FFC46B" opacity=".46" />
        </g>
        <rect x="146" y="102" width="28" height="12" rx="4" fill="rgba(125,181,255,.16)" stroke={LINE} strokeWidth="1.8" />
        <circle cx="180" cy="108" r="7" fill="#1D4285" stroke={LINE} strokeWidth="1.6" />
        <line x1="180" y1="108" x2={v.on ? 187 : 180} y2={v.on ? 108 : 101} stroke={C.amber} strokeWidth="3" strokeLinecap="round" />
        <path d="M156 114 V130 H164 V114" fill={GLASS} stroke={LINE} strokeWidth="1.8" />
        <Drops x={160} from={130} to={149} active={v.on} color="#8FD6FF" rate={v.a} />
      </g>
    );
  }

  /* ============================ 酸式 / 碱式滴定管 ============================ */
  if (model === 'burette-acid' || model === 'burette-base') {
    const isAcid = model === 'burette-acid';
    const bottomY = isAcid ? 106 : 102;
    const lvl = Math.max(0.06, Math.min(1, (v.b ?? 60) / 100));
    const liqTop = 18 + (1 - lvl) * (bottomY - 26);
    return (
      <g>
        <rect x="154" y="12" width="12" height={bottomY - 12} rx="4" fill={GLASS} stroke={LINE} strokeWidth="2" />
        <line x1="149" y1="12" x2="171" y2="12" stroke={LINE} strokeWidth="2.2" strokeLinecap="round" />
        <rect x="156.5" y={liqTop} width="7" height={Math.max(3, bottomY - 4 - liqTop)} fill={WATER} opacity=".78" />
        <ellipse cx="160" cy={liqTop} rx="3.6" ry="1.5" fill="#7FD4F5" opacity=".9" />
        {Array.from({ length: 11 }).map((_, i) => (
          <line key={i} x1={i % 2 ? 166 : 162} y1={22 + i * 7} x2="171" y2={22 + i * 7} stroke="rgba(191,217,255,.55)" strokeWidth="1.1" />
        ))}
        {isAcid ? (
          <g>
            {/* 酸式：玻璃旋塞 + 玻璃活塞柄 */}
            <rect x="146" y={bottomY} width="28" height="11" rx="4" fill="rgba(125,181,255,.16)" stroke={LINE} strokeWidth="1.8" />
            <line x1="146" y1={bottomY + 5.5} x2="138" y2={bottomY + 5.5} stroke={LINE} strokeWidth="4" strokeLinecap="round" />
            <circle cx="137" cy={bottomY + 5.5} r="4.6" fill="#1D4285" stroke={LINE} strokeWidth="1.4" />
            <path d={`M156 ${bottomY + 11} L158 ${bottomY + 20} H162 L164 ${bottomY + 11}`} fill={GLASS} stroke={LINE} strokeWidth="1.6" />
          </g>
        ) : (
          <g>
            {/* 碱式：橡胶管 + 玻璃珠 */}
            <rect x="153" y={bottomY} width="14" height="20" rx="5" fill="#2F5FA8" stroke="#8FB8F5" strokeWidth="1.4" />
            <circle cx="160" cy={bottomY + 10} r="4.6" fill="#DCEBFF" stroke="#8FB8F5" strokeWidth="1.2" />
            <path d={`M156.5 ${bottomY + 20} L158 ${bottomY + 26} H162 L163.5 ${bottomY + 20}`} fill={GLASS} stroke={LINE} strokeWidth="1.6" />
          </g>
        )}
        <Drops x={160} from={isAcid ? bottomY + 22 : bottomY + 28} to={150} active={v.on} color="#8FD6FF" rate={v.a} />
      </g>
    );
  }

  /* ============================ 冷凝管 ============================ */
  if (model === 'condenser') {
    const flow = Boolean(v.on) || (v.a || 0) > 0;
    const dur = Math.max(0.7, 2.4 - ((v.a || 4) / 10) * 1.4);
    return (
      <g>
        <rect x="138" y="26" width="44" height="100" rx="12" fill={GLASS} stroke={LINE} strokeWidth="2" />
        <rect x="141.5" y="30" width="37" height="92" rx="9" fill="rgba(90,216,245,.12)" />
        <path d="M182 40 H210 V52" fill="none" stroke={LINE} strokeWidth="5" strokeLinecap="round" />
        <path d="M138 108 H114 V96" fill="none" stroke={LINE} strokeWidth="5" strokeLinecap="round" />
        <rect x="154" y="6" width="12" height="140" rx="5" fill="rgba(7,27,59,.92)" stroke={LINE} strokeWidth="1.8" />
        <rect x="156.5" y="40" width="7" height="72" fill={WATER} opacity=".62" />
        {flow && (
          <g fill="none" stroke="#6FE6FF" strokeWidth="1.8" strokeDasharray="4 6" className="sim-dash-flow" opacity=".8">
            <path d="M146 102 V50" />
            <path d="M174 50 V102" />
          </g>
        )}
        {flow && Array.from({ length: 3 }).map((_, i) => (
          <circle key={i} cx="160" cy="12" r="2.4" fill="#9BE7FF" opacity=".85">
            <animate attributeName="cy" values="10;142" dur={`${dur}s`} begin={`${i * 0.35}s`} repeatCount="indefinite" />
          </circle>
        ))}
        <text x="216" y="40" fontSize="9" fill={C.dim}>出水</text>
        <text x="66" y="96" fontSize="9" fill={C.dim}>进水</text>
      </g>
    );
  }

  /* ============================ 玻璃棒 ============================ */
  if (model === 'glass-rod') {
    return (
      <g>
        <line x1="108" y1="128" x2="210" y2="24" stroke={LINE} strokeWidth="8" strokeLinecap="round" />
        <line x1="108" y1="128" x2="210" y2="24" stroke="#071B3B" strokeWidth="4" strokeLinecap="round" />
        <line x1="116" y1="120" x2="200" y2="36" stroke="rgba(191,217,255,.35)" strokeWidth="2" strokeLinecap="round" />
        {v.on && (
          <path d="M114 74 Q158 46 208 64" fill="none" stroke={C.cyan} strokeWidth="2" strokeDasharray="5 6" className="sim-dash-flow" opacity=".8" />
        )}
      </g>
    );
  }

  /* ============================ 试管架 ============================ */
  if (model === 'tube-rack') {
    return (
      <g>
        {[{ x: 128, top: 26, c: '#4FB6E8' }, { x: 160, top: 34, c: '#7FD4F5' }, { x: 192, top: 30, c: '#FFC46B' }].map((t) => (
          <g key={t.x}>
            <path d={`M${t.x - 9} ${t.top} V118 Q${t.x - 9} 132 ${t.x} 132 Q${t.x + 9} 132 ${t.x + 9} 118 V${t.top}`} fill={GLASS} stroke={LINE} strokeWidth="1.8" />
            <rect x={t.x - 6} y={100} width="12" height="24" fill={t.c} opacity=".62" />
            <line x1={t.x - 12} y1={t.top} x2={t.x + 12} y2={t.top} stroke={LINE} strokeWidth="2" strokeLinecap="round" />
          </g>
        ))}
        <rect x="104" y="120" width="112" height="12" rx="3" fill="#244B8C" stroke={LINE} strokeWidth="1.8" />
        <rect x="108" y="66" width="8" height="56" fill="#244B8C" />
        <rect x="204" y="66" width="8" height="56" fill="#244B8C" />
        <rect x="104" y="58" width="112" height="10" rx="3" fill="#2F5FA8" stroke={LINE} strokeWidth="1.8" />
        {[128, 160, 192].map((hx) => <ellipse key={hx} cx={hx} cy="58" rx="11" ry="3.2" fill="#071B3B" stroke={LINE} strokeWidth="1.1" />)}
      </g>
    );
  }

  /* ============================ 铁架台 ============================ */
  if (model === 'iron-stand') {
    return (
      <g>
        <rect x="94" y="130" width="128" height="10" rx="4" fill="#2F5FA8" stroke={LINE} strokeWidth="1.8" />
        <rect x="120" y="22" width="7" height="110" rx="3" fill="#8FA9D6" />
        <line x1="127" y1="52" x2="176" y2="52" stroke="#8FA9D6" strokeWidth="5" strokeLinecap="round" />
        <circle cx="194" cy="52" r="18" fill="none" stroke="#8FA9D6" strokeWidth="4.4" />
        <line x1="127" y1="92" x2="174" y2="92" stroke="#8FA9D6" strokeWidth="5" strokeLinecap="round" />
        <path d="M174 84 Q190 84 190 96 Q190 108 174 108" fill="none" stroke="#8FA9D6" strokeWidth="4.2" strokeLinecap="round" />
        <circle cx="128" cy="52" r="4.4" fill="#1D4285" stroke={LINE} strokeWidth="1.2" />
        <circle cx="128" cy="92" r="4.4" fill="#1D4285" stroke={LINE} strokeWidth="1.2" />
      </g>
    );
  }

  /* ============================ 坩埚钳 ============================ */
  if (model === 'tongs') {
    return (
      <g>
        <g fill="none" stroke="#BFD9FF" strokeWidth="5.4" strokeLinecap="round" strokeLinejoin="round">
          <path d="M106 130 L174 78 Q192 54 212 34" />
          <path d="M136 134 L178 84 Q194 64 210 48 Q224 40 224 30" />
          <path d="M206 28 Q222 22 226 34" />
        </g>
        <circle cx="177" cy="79" r="5.4" fill="#8FA9D6" stroke={LINE} strokeWidth="1.4" />
        <line x1="112" y1="124" x2="168" y2="82" stroke="#fff" strokeWidth="1.4" opacity=".2" strokeLinecap="round" />
      </g>
    );
  }

  /* ============================ 药匙 ============================ */
  if (model === 'spatula') {
    const heap = Math.max(0.15, Math.min(1, (Number.isFinite(v.a) ? v.a : 10) / 20));
    return (
      <g>
        <line x1="104" y1="116" x2="192" y2="68" stroke="#BFD9FF" strokeWidth="6.4" strokeLinecap="round" />
        <line x1="106" y1="114" x2="190" y2="68" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" opacity=".28" />
        <g transform="rotate(-26 212 58)">
          <ellipse cx="212" cy="58" rx="21" ry="11" fill="rgba(125,181,255,.22)" stroke="#BFD9FF" strokeWidth="2.2" />
          <ellipse cx="212" cy="56" rx={7 + heap * 9} ry="4.4" fill="#FFE3A8" opacity=".92" />
        </g>
      </g>
    );
  }

  /* 兜底：其它未知器材仍显示烧杯外形 */
  return (
    <g>
      <path d="M122 48 V122 Q122 134 134 134 H186 Q198 134 198 122 V48" fill={GLASS} stroke={LINE} strokeWidth="2" />
      <rect x="122" y={134 - frac * 84} width="76" height={frac * 84} fill={WATER} opacity=".6" />
      <Heater on={v.on} level={v.b} />
    </g>
  );
}
