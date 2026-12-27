import { SIM_COLORS as C, fmt } from './shared.js';
import { useSvgId } from './shared.js';

/* ---------------------------- 显微观察 ---------------------------- */
export function ScopeSim({ variant, v, out, tag }) {
  const uid = useSvgId('scope');
  const name = String(tag || '');

  if (variant === 'prep') {
    const clarity = out.clarity ?? 0;
    return (
      <g>
        {/* 载玻片与标本 */}
        <rect x="56" y="86" width="208" height="30" rx="5" fill="rgba(160,210,255,.16)" stroke={C.glassLine} strokeWidth="1.8" />
        <rect x="142" y="94" width="36" height="14" rx="2" fill="rgba(155,110,220,.55)" stroke="#C9A8FF" strokeWidth="1.2" />
        {/* 染液滴管 */}
        <rect x="97" y="10" width="10" height="12" rx="3" fill="#2F5FA8" />
        <rect x="99" y="22" width="6" height="26" rx="3" fill="rgba(125,181,255,.22)" stroke={C.glassLine} strokeWidth="1.2" />
        {v.a > 0 && (
          <circle cx="102" cy="54" r="3.2" fill="#E0457B">
            <animate attributeName="cy" values="54;86" dur="1.3s" repeatCount="indefinite" />
            <animate attributeName="opacity" values="0;1;0" dur="1.3s" repeatCount="indefinite" />
          </circle>
        )}
        {Array.from({ length: Math.min(5, v.a) }).map((_, i) => (
          <circle key={i} cx={116 + i * 14} cy="88" r="3" fill="#E0457B" opacity=".7" />
        ))}
        {/* 盖玻片 */}
        {v.on && (
          <g transform={`rotate(${-v.b} 214 96)`}>
            <rect x="112" y="90" width="92" height="10" rx="2" fill="rgba(190,225,255,.3)" stroke="#BFE3FF" strokeWidth="1.4" />
          </g>
        )}
        {v.on && Math.abs(v.b - 25) > 12 && (
          <g fill="none" stroke="#FFE066" strokeWidth="1.4" opacity=".8">
            <circle cx="150" cy="100" r="5" /><circle cx="196" cy="104" r="3.4" />
          </g>
        )}
        {clarity < 45 && <circle cx="214" cy="38" r="10" fill="none" stroke={C.amber} strokeWidth="2" strokeDasharray="3 3" opacity=".8" />}
      </g>
    );
  }

  if (variant === 'count') {
    const dots = Math.max(0, Math.min(40, Math.round(out.dots || 0)));
    return (
      <g>
        <rect x="78" y="30" width="164" height="96" rx="6" fill="rgba(125,181,255,.08)" stroke={C.glassLine} strokeWidth="2" />
        {[1, 2].map((i) => <line key={`v${i}`} x1={78 + i * 54.6} y1="30" x2={78 + i * 54.6} y2="126" stroke="rgba(125,181,255,.35)" strokeWidth="1.2" />)}
        {[1, 2].map((i) => <line key={`h${i}`} x1="78" y1={30 + i * 32} x2="242" y2={30 + i * 32} stroke="rgba(125,181,255,.35)" strokeWidth="1.2" />)}
        {Array.from({ length: dots }).map((_, i) => (
          <circle key={i} cx={86 + ((i * 37) % 148)} cy={38 + ((i * 53) % 80)} r={2.6 + (i % 3) * 0.5} fill={i % 4 === 0 ? '#FFC46B' : C.green} opacity=".9" />
        ))}
        <text x="160" y="146" fontSize="10" fill={C.dim} textAnchor="middle">血细胞计数板 · 每格计数</text>
      </g>
    );
  }

  if (variant === 'specimen') {
    const scale = Math.max(0.65, Math.min(1.5, v.a / 100));
    const dim = 1 - v.b / 100;
    return (
      <g>
        <defs>
          <clipPath id={`${uid}-clip`}><circle cx="160" cy="76" r="56" /></clipPath>
        </defs>
        <circle cx="160" cy="76" r="56" fill="#0A1F45" stroke={C.glassLine} strokeWidth="3" />
        <g clipPath={`url(#${uid}-clip)`}>
          <g transform={`translate(160 76) scale(${scale}) translate(-160 -76)`}>
            {name.includes('洋葱') && (
              <g>
                {Array.from({ length: 4 }).map((_, r) => Array.from({ length: 4 }).map((_, c) => (
                  <g key={`${r}-${c}`}>
                    <rect x={108 + c * 27} y={30 + r * 27} width="25" height="25" rx="4" fill="rgba(150,110,225,.45)" stroke="#C9A8FF" strokeWidth="1.6" />
                    <circle cx={120 + c * 27} cy={42 + r * 27} r="3.4" fill="#7B5BD6" />
                  </g>
                )))}
              </g>
            )}
            {name.includes('水绵') && (
              <g>
                <line x1="96" y1="76" x2="224" y2="76" stroke="#4E9F5F" strokeWidth="26" strokeLinecap="round" />
                <path d="M100 68 q14 14 26 0 q14 -14 26 0 q14 14 26 0 q14 -14 26 0 q14 14 20 0" fill="none" stroke="#9FE3A8" strokeWidth="6" strokeLinecap="round" />
                <circle cx="150" cy="76" r="4" fill="#EAF3FF" opacity=".8" />
              </g>
            )}
            {name.includes('酵母') && (
              <g>
                {[[128, 52, 16], [168, 46, 13], [150, 86, 18], [192, 82, 12], [112, 96, 11]].map(([x, y, r], i) => (
                  <g key={i}>
                    <ellipse cx={x} cy={y} rx={r} ry={r * 0.82} fill="rgba(255,224,138,.42)" stroke="#FFE08A" strokeWidth="1.8" />
                    <circle cx={x - r * 0.2} cy={y - r * 0.1} r={r * 0.26} fill="rgba(255,190,90,.7)" />
                    {i % 2 === 0 && <circle cx={x + r * 0.95} cy={y - r * 0.4} r={r * 0.34} fill="rgba(255,224,138,.36)" stroke="#FFE08A" strokeWidth="1.4" />}
                  </g>
                ))}
              </g>
            )}
            {name.includes('大肠') && (
              <g>
                {[[116, 48], [156, 62], [196, 50], [132, 92], [174, 98], [208, 84]].map(([x, y], i) => (
                  <g key={i} transform={`translate(${x} ${y}) rotate(${-24 + i * 21})`}>
                    <rect x="-16" y="-6" width="32" height="12" rx="6" fill="rgba(126,214,255,.4)" stroke="#9FE0FF" strokeWidth="1.6" />
                    <path d="M16 0 q8 -6 14 0 M16 2 q6 6 12 3" fill="none" stroke="#9FE0FF" strokeWidth="1.2" />
                  </g>
                ))}
              </g>
            )}
          </g>
          <rect x="104" y="20" width="112" height="112" fill="#000" opacity={Math.min(0.7, dim * 0.7)} />
        </g>
        <circle cx="160" cy="76" r="56" fill="none" stroke="rgba(125,181,255,.4)" strokeWidth="1.2" strokeDasharray="2 5" />
      </g>
    );
  }

  /* 光学显微镜视野 */
  const clarity = out.clarity ?? 0;
  const blur = (1 - clarity) * 5;
  return (
    <g>
      <defs>
        <clipPath id={`${uid}-clip`}><circle cx="160" cy="76" r="56" /></clipPath>
        <filter id={`${uid}-blur`} x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation={blur} />
        </filter>
      </defs>
      <circle cx="160" cy="76" r="56" fill="#0A1F45" stroke={C.glassLine} strokeWidth="3" />
      <g clipPath={`url(#${uid}-clip)`}>
        <g filter={`url(#${uid}-blur)`}>
          {Array.from({ length: 4 }).map((_, r) => Array.from({ length: 4 }).map((_, c) => (
            <g key={`${r}-${c}`}>
              <rect x={104 + c * 28} y={26 + r * 28} width="25" height="25" rx="5" fill="rgba(116,168,255,.4)" stroke="#9CC5FF" strokeWidth="2" />
              <circle cx={116 + c * 28} cy={38 + r * 28} r={3.6} fill="#DCEBFF" opacity=".85">
                <animate attributeName="opacity" values=".6;.95;.6" dur={`${2 + (r + c) * 0.2}s`} repeatCount="indefinite" />
              </circle>
            </g>
          )))}
        </g>
        <rect x="104" y="20" width="112" height="112" fill="#000" opacity={Math.max(0, 0.45 - v.a / 260)} />
      </g>
      <circle cx="160" cy="76" r="56" fill="none" stroke="rgba(125,181,255,.35)" strokeWidth="1.2" strokeDasharray="2 5" />
      <text x="160" y="146" fontSize="10" fill={C.dim} textAnchor="middle">视野清晰度 {Math.round(clarity * 100)}%</text>
    </g>
  );
}

/* ---------------------------- 培养与温控 ---------------------------- */
function coloniesOf(count, max) {
  const n = Math.max(0, Math.min(max, Math.round(count)));
  return Array.from({ length: n }).map((_, i) => {
    const a = i * 2.399963;
    const r = Math.sqrt(i / Math.max(1, n)) * 40;
    return { x: 160 + Math.cos(a) * r, y: 88 + Math.sin(a) * r * 0.86, r: 2.2 + (i % 3) * 0.7 };
  });
}

export function CultureSim({ variant, v, out }) {
  if (variant === 'fridge') {
    const fresh = out.fresh ?? 100;
    return (
      <g>
        <rect x="108" y="16" width="104" height="122" rx="10" fill="#143463" stroke={C.glassLine} strokeWidth="2" />
        <line x1="112" y1="66" x2="208" y2="66" stroke="rgba(125,181,255,.45)" strokeWidth="2" />
        <rect x="186" y="40" width="5" height="18" rx="2.5" fill="#BFD9FF" />
        <rect x="186" y="88" width="5" height="18" rx="2.5" fill="#BFD9FF" />
        <path d="M124 52 h24 v-18 h-24 z M156 52 h20 v-14 h-20 z" fill="rgba(125,181,255,.3)" stroke="#9CC5FF" strokeWidth="1.4" />
        <path d="M126 96 h22 v-20 h-22 z M156 100 h30 v-22 h-30 z" fill="rgba(125,181,255,.26)" stroke="#9CC5FF" strokeWidth="1.4" />
        <circle cx="140" cy="34" r="9" fill="#5AD8F5" opacity={0.5 + (fresh / 100) * 0.4} />
        <circle cx="128" cy="120" r="3" fill="#5AD8F5" opacity={0.35 + (1 - fresh / 100) * 0.6} />
      </g>
    );
  }
  if (variant === 'sterilize') {
    const kill = out.kill ?? 0;
    return (
      <g>
        <rect x="92" y="52" width="136" height="66" rx="18" fill="#1D4285" stroke={C.glassLine} strokeWidth="2" />
        <circle cx="160" cy="86" r="40" fill="#0E2650" stroke={C.glassLine} strokeWidth="2" />
        <circle cx="146" cy="68" r="5" fill="#8FAEE0" /><circle cx="174" cy="68" r="5" fill="#8FAEE0" /><circle cx="146" cy="104" r="5" fill="#8FAEE0" /><circle cx="174" cy="104" r="5" fill="#8FAEE0" />
        <rect x="132" y="80" width="56" height="10" rx="5" fill="#2F5FA8" />
        <rect x="204" y="74" width="22" height="8" rx="4" fill={C.amber} opacity={v.on ? 1 : 0.4} />
        {v.on && kill > 20 && [0, 1, 2].map((i) => (
          <path key={i} d={`M${140 + i * 20} 44 q-6 -10 0 -18 q6 -8 0 -14`} fill="none" stroke="#CFE6FF" strokeWidth="2.2" strokeLinecap="round" opacity={0.2 + (kill / 100) * 0.6}>
            <animate attributeName="opacity" values=".1;.7;.1" dur={`${1.6 + i * 0.3}s`} repeatCount="indefinite" />
          </path>
        ))}
        <text x="160" y="140" fontSize="10" fill={C.dim} textAnchor="middle">灭菌率 {kill}%</text>
      </g>
    );
  }
  if (variant === 'incubator') {
    const colonies = coloniesOf((out.colonies || 0) / 6, 40);
    return (
      <g>
        <rect x="88" y="22" width="144" height="112" rx="10" fill="#143463" stroke={C.glassLine} strokeWidth="2" />
        <line x1="92" y1="60" x2="228" y2="60" stroke="rgba(125,181,255,.45)" strokeWidth="2" />
        <line x1="92" y1="98" x2="228" y2="98" stroke="rgba(125,181,255,.45)" strokeWidth="2" />
        {[0, 1, 2].map((i) => (
          <g key={i}>
            <path d={`M${124 + i * 38} 56 v-18 h-12 v18 z`} fill="rgba(125,181,255,.2)" stroke="#9CC5FF" strokeWidth="1.4" />
            <circle cx={118 + i * 38} cy={44} r="4" fill={C.green} opacity={Math.min(1, (out.growth || 0) / 70)} />
          </g>
        ))}
        {colonies.slice(0, 12).map((d, i) => (
          <circle key={i} cx={108 + (i % 6) * 20} cy={i < 6 ? 86 : 116} r="2.4" fill="#FFE08A" opacity=".9" />
        ))}
        <rect x="196" y="34" width="28" height="16" rx="4" fill="#0E2650" stroke={C.glassLine} strokeWidth="1.2" />
        <text x="210" y="46" fontSize="9" fill="#7CF0C8" textAnchor="middle">{v.a}°C</text>
      </g>
    );
  }
  const colonies = coloniesOf((out.colonies || 0) / 7, 60);
  return (
    <g>
      <circle cx="160" cy="80" r="59" fill="rgba(255,224,138,.1)" stroke={C.glassLine} strokeWidth="2.4" />
      <circle cx="160" cy="80" r="50" fill="rgba(255,200,110,.12)" stroke="rgba(255,224,138,.45)" strokeWidth="1.4" />
      {colonies.map((d, i) => (
        <circle key={i} cx={d.x} cy={d.y - 8} r={d.r} fill={i % 5 === 0 ? '#FFB86B' : '#FFE08A'} opacity=".92" />
      ))}
      {colonies.length === 0 && <text x="160" y="84" fontSize="11" fill={C.dim} textAnchor="middle">暂无可见菌落</text>}
      <path d="M116 104 q44 20 88 0" fill="none" stroke="rgba(125,181,255,.35)" strokeWidth="1.6" />
    </g>
  );
}

/* ---------------------------- 分子生物学装置 ---------------------------- */
export function GelSim({ variant, v, out }) {
  if (variant === 'pcr') {
    const band = out.band ?? 0;
    return (
      <g>
        <rect x="64" y="74" width="192" height="58" rx="12" fill="#143463" stroke={C.glassLine} strokeWidth="2" />
        <rect x="80" y="58" width="160" height="22" rx="7" fill="#1F4E96" stroke={C.glassLine} strokeWidth="1.8" />
        {Array.from({ length: 10 }).map((_, i) => (
          <g key={i}>
            <rect x={92 + i * 14} y="50" width="8" height="16" rx="3" fill="rgba(125,181,255,.26)" stroke="#BFD9FF" strokeWidth="1" />
            <rect x={93 + i * 14} y={58 - (band / 100) * 6} width="6" height={(band / 100) * 6} rx="2" fill={C.cyan} opacity=".9" />
          </g>
        ))}
        <rect x="84" y="94" width="152" height="12" rx="6" fill="rgba(4,13,32,.7)" stroke="rgba(125,181,255,.35)" strokeWidth="1.2" />
        <rect x="86" y="96" width={(band / 100) * 148} height="8" rx="4" fill={band > 70 ? C.green : band > 30 ? C.cyan : C.amber} />
        <circle cx="210" cy="90" r="3.4" fill={v.on ? C.green : '#51678F'} />
        {v.on && [0, 1].map((i) => (
          <path key={i} d={`M${118 + i * 86} 44 q-5 -8 0 -14 q5 -6 0 -12`} fill="none" stroke="#CFE6FF" strokeWidth="2" strokeLinecap="round" opacity=".4">
            <animate attributeName="opacity" values=".1;.55;.1" dur={`${1.8 + i * 0.4}s`} repeatCount="indefinite" />
          </path>
        ))}
        <text x="160" y="146" fontSize="10" fill={C.dim} textAnchor="middle">PCR 仪 · 目标条带亮度 {band}%</text>
      </g>
    );
  }
  if (variant === 'imager') {
    const bright = Math.max(0, Math.min(100, out.bright || 0));
    return (
      <g>
        <rect x="48" y="20" width="224" height="112" rx="12" fill="#050D1F" stroke={C.glassLine} strokeWidth="2" />
        <rect x="120" y="26" width="80" height="7" rx="3" fill={v.on ? '#B79CFF' : '#3D4E70'} />
        <rect x="76" y="44" width="168" height="74" rx="8" fill="rgba(125,181,255,.06)" stroke="rgba(125,181,255,.28)" strokeWidth="1.4" />
        {[0, 1, 2, 3, 4].map((lane) => (
          <line key={lane} x1={98 + lane * 30} y1="50" x2={98 + lane * 30} y2="112" stroke="rgba(125,181,255,.16)" strokeWidth="1" />
        ))}
        {[0, 1, 2, 3, 4].map((lane) => (
          <g key={lane} opacity={0.1 + (bright / 100) * 0.9}>
            <rect x={92 + lane * 30} y={62 + (lane % 2) * 8} width="14" height="5" rx="2" fill={lane === 0 ? C.amber : C.cyan} />
            <rect x={92 + lane * 30} y={84 + (lane % 3) * 6} width="14" height="5" rx="2" fill={lane === 0 ? C.amber : '#FFE066'} />
            {lane !== 0 && <rect x={92 + lane * 30} y={102 - (lane % 2) * 6} width="14" height="4" rx="2" fill={C.green} />}
          </g>
        ))}
        <text x="160" y="146" fontSize="10" fill={C.dim} textAnchor="middle">凝胶成像 · 条带亮度 {bright}%</text>
      </g>
    );
  }
  const migrate = out.migrate ?? 0;
  const shift = migrate * 9;
  return (
    <g>
      <rect x="54" y="20" width="212" height="112" rx="10" fill="rgba(90,180,255,.1)" stroke={C.glassLine} strokeWidth="2" />
      {[84, 132, 172, 212].map((x) => (
        <g key={x}>
          <rect x={x - 2} y="26" width="16" height="7" rx="2" fill="rgba(125,181,255,.35)" />
          <line x1={x + 6} y1="33" x2={x + 6} y2="126" stroke="rgba(125,181,255,.14)" strokeWidth="1.2" />
        </g>
      ))}
      {/* Marker 泳道 */}
      {[44, 60, 78, 98, 116].map((y, i) => (
        <g key={y} opacity=".9">
          <rect x="68" y={y - shift * 0.25} width="16" height="4.5" rx="2" fill={C.amber} opacity={0.5 + i * 0.1} />
        </g>
      ))}
      {/* 样品泳道：随迁移距离移动 */}
      {[0, 1, 2].map((lane) => {
        const x = 116 + lane * 40;
        return (
          <g key={lane}>
            <rect x={x} y={42 + shift} width="18" height="6" rx="2.5" fill={C.cyan} opacity=".95" />
            <rect x={x} y={64 + shift} width="18" height="5" rx="2.5" fill={C.green} opacity=".85" />
            {lane === 1 && <rect x={x} y={30 + shift * 0.6} width="18" height="4" rx="2" fill="#B79CFF" opacity=".8" />}
          </g>
        );
      })}
      {v.on && <line x1="264" y1="26" x2="264" y2="124" stroke={C.cyan} strokeWidth="2" strokeDasharray="4 5" className="sim-dash-flow" opacity=".8" />}
      <text x="46" y="146" fontSize="10" fill={C.dim}>← 加样孔</text>
      <text x="160" y="146" fontSize="10" fill={C.dim} textAnchor="middle">迁移 {fmt(migrate, 2)} cm</text>
    </g>
  );
}

/* ---------------------------- 遗传杂交 ---------------------------- */
export function GeneticsSim({ variant, v, out }) {
  const dom = out.dom ?? 0;
  const inter = out.inter ?? 0;
  const aa = out.aa ?? 0;
  const p = out.p ?? 0.5;
  const q = out.q ?? 0.5;
  const cell = (prob, label, color) => (
    <g>
      <rect x="0" y="0" width="56" height="40" rx="7" fill={color} opacity={0.3 + prob * 0.65} stroke="rgba(190,220,255,.4)" strokeWidth="1.2" />
      <text x="28" y="25" fontSize="14" fontWeight="800" fill="#F4F9FF" textAnchor="middle">{label}</text>
    </g>
  );
  const cAA = out.on ? '#4C8DFF' : '#4C8DFF';
  const cAa = out.on ? '#4C8DFF' : '#FFB86B';
  const cAaColor = cAa;
  return (
    <g>
      {/* 亲本配子 */}
      <g>
        <circle cx="58" cy="28" r="17" fill="rgba(76,141,255,.25)" stroke={C.blue} strokeWidth="2" />
        <circle cx="96" cy="28" r="17" fill="rgba(76,141,255,.25)" stroke={C.blue} strokeWidth="2" />
        <circle cx="58" cy="28" r="17" fill={C.amber} opacity={(1 - p) * 0.55} />
        <circle cx="96" cy="28" r="17" fill={C.amber} opacity={(1 - q) * 0.55} />
        <text x="58" y="33" fontSize="14" fontWeight="800" fill="#fff" textAnchor="middle">A / a</text>
        <text x="96" y="33" fontSize="14" fontWeight="800" fill="#fff" textAnchor="middle">A / a</text>
        <text x="77" y="14" fontSize="9" fill={C.dim} textAnchor="middle">亲本配子</text>
      </g>
      {/* 2×2 方格 */}
      {[
        { x: 132, y: 38, label: 'AA', prob: out.AA, color: cAA },
        { x: 194, y: 38, label: 'Aa', prob: out.Aa, color: cAaColor },
        { x: 132, y: 84, label: 'Aa', prob: out.Aa, color: cAaColor },
        { x: 194, y: 84, label: 'aa', prob: out.aa, color: '#6C86B4' },
      ].map((c, i) => (
        <g key={i} transform={`translate(${c.x} ${c.y})`}>{cell(c.prob, c.label, c.color)}</g>
      ))}
      {/* 表型比例条 */}
      <rect x="44" y="134" width="232" height="9" rx="4.5" fill="rgba(125,181,255,.14)" />
      {dom > 0 && <rect x="44" y="134" width={232 * dom} height="9" rx="4.5" fill={C.blue} />}
      {inter > 0 && <rect x={44 + 232 * dom} y="134" width={232 * inter} height="9" fill={C.amber} />}
      {aa > 0 && <rect x={44 + 232 * (dom + inter)} y="134" width={232 * aa} height="9" rx="4.5" fill="#6C86B4" />}
      <text x="160" y="12" fontSize="9" fill={C.dim} textAnchor="middle">
        {variant === 'pea' ? '豌豆 · 高茎 / 矮茎' : variant === 'corn' ? '玉米 · 非甜 / 甜' : '果蝇 · 红眼 / 白眼'}
      </text>
      <text x="160" y="131" fontSize="9" fill={C.dim} textAnchor="middle">后代基因型与表型概率</text>
    </g>
  );
}

/* ---------------------------- 农场培育 ---------------------------- */
export function GardenSim({ variant, v, out }) {
  const growth = Math.max(0, Math.min(100, out.growth ?? 0));
  const sprouts = (count, heightOf, specialIdx) => (
    <g>
      {Array.from({ length: count }).map((_, i) => {
        const x = 76 + i * 42;
        const h = heightOf(i);
        const mutated = specialIdx >= 0 && i === specialIdx;
        return (
          <g key={i}>
            <line x1={x} y1="122" x2={x} y2={122 - h} stroke={mutated ? C.amber : C.green} strokeWidth="3" strokeLinecap="round" />
            {h > 14 && (
              <>
                <path d={`M${x} ${122 - h * 0.55} q-12 -10 -18 -2 q8 10 18 2`} fill={mutated ? 'rgba(255,196,107,.6)' : 'rgba(95,224,174,.55)'} />
                <path d={`M${x} ${122 - h * 0.72} q12 -10 18 -2 q-8 10 -18 2`} fill={mutated ? 'rgba(255,196,107,.5)' : 'rgba(95,224,174,.45)'} />
              </>
            )}
          </g>
        );
      })}
    </g>
  );
  if (variant === 'drip') {
    const moisture = Math.max(0, Math.min(100, out.moisture ?? 0));
    return (
      <g>
        <line x1="36" y1="34" x2="288" y2="34" stroke="#4F79BD" strokeWidth="7" strokeLinecap="round" />
        {[80, 150, 220, 280].map((x) => (
          <g key={x}>
            <rect x={x - 4} y="38" width="8" height="12" rx="3" fill="#8FAEE0" />
            {v.on && (
              <circle cx={x} cy="54" r="3" fill={C.cyan}>
                <animate attributeName="cy" values="52;118" dur="1.1s" repeatCount="indefinite" />
                <animate attributeName="opacity" values="0;1;1;0" dur="1.1s" repeatCount="indefinite" />
              </circle>
            )}
          </g>
        ))}
        <rect x="36" y="124" width="252" height="16" rx="6" fill="rgba(120,90,60,.35)" stroke="rgba(190,150,100,.5)" strokeWidth="1.4" />
        <rect x="36" y="127" width={252 * (moisture / 100)} height="10" rx="5" fill="rgba(90,190,255,.55)" />
        {sprouts(5, () => 8 + growth * 0.16, -1)}
      </g>
    );
  }
  if (variant === 'mutagen') {
    const mutation = out.mutation ?? 0;
    const survival = out.survival ?? 100;
    const alive = Math.max(1, Math.min(5, Math.round(5 * (survival / 100) + 0.4)));
    const mutatedIdx = mutation > 6 ? 2 : -1;
    return (
      <g>
        <rect x="50" y="14" width="220" height="22" rx="8" fill="#1D4285" stroke={C.glassLine} strokeWidth="1.8" />
        <rect x="70" y="18" width="180" height="6" rx="3" fill={v.on ? '#B79CFF' : '#3D4E70'} />
        {v.on && [0, 1, 2].map((i) => (
          <line key={i} x1={92 + i * 58} y1="38" x2={92 + i * 58} y2="116" stroke="#B79CFF" strokeWidth="1.4" strokeDasharray="5 5" opacity=".4" className="sim-dash-flow" />
        ))}
        <line x1="30" y1="124" x2="290" y2="124" stroke="rgba(125,181,255,.35)" strokeWidth="2" />
        {sprouts(alive, (i) => 16 + ((i * 13) % 22), mutatedIdx)}
        <text x="160" y="146" fontSize="10" fill={C.dim} textAnchor="middle">诱变处理 · 突变率 {mutation}% · 存活 {survival}%</text>
      </g>
    );
  }
  const isDrip = false;
  return (
    <g>
      {variant === 'greenhouse' && (
        <g fill="none" stroke="rgba(125,181,255,.4)" strokeWidth="2">
          <path d="M44 122 V62 Q160 -6 276 62 V122" />
          <line x1="160" y1="10" x2="160" y2="122" stroke="rgba(125,181,255,.18)" />
        </g>
      )}
      {variant === 'greenhouse' && (
        <g>
          <circle cx="256" cy="36" r="13" fill={C.amber} opacity={v.on ? 0.55 + (v.a / 100) * 0.4 : 0.2} />
          {[0, 1, 2, 3].map((i) => {
            const a = (i * 90 + 45) * Math.PI / 180;
            return <line key={i} x1={256 + Math.cos(a) * 17} y1={36 + Math.sin(a) * 17} x2={256 + Math.cos(a) * 23} y2={36 + Math.sin(a) * 23} stroke={C.amber} strokeWidth="2" strokeLinecap="round" opacity={v.on ? 0.8 : 0.25} />;
          })}
        </g>
      )}
      {(variant === 'tray' || variant === 'tools') && (
        <rect x="46" y="112" width="228" height="22" rx="8" fill="rgba(120,90,60,.32)" stroke="rgba(190,150,100,.5)" strokeWidth="1.4" />
      )}
      <line x1="30" y1="124" x2="290" y2="124" stroke="rgba(125,181,255,.35)" strokeWidth="2" />
      {sprouts(5, () => 6 + growth * 0.8, -1)}
      {v.on && [0, 1, 2].map((i) => (
        <circle key={i} cx={92 + i * 70} cy={70} r="1.8" fill={C.cyan} opacity=".6">
          <animate attributeName="cy" values={variant === 'drip' ? '60;100' : '64;112'} dur={`${2 + i * 0.5}s`} repeatCount="indefinite" />
          <animate attributeName="opacity" values="0;.7;0" dur={`${2 + i * 0.5}s`} repeatCount="indefinite" />
        </circle>
      ))}
      <text x="160" y="146" fontSize="10" fill={C.dim} textAnchor="middle">生长指数 {Math.round(growth)}%</text>
      {isDrip && null}
    </g>
  );
}

export const BIO_RENDERERS = {
  scope: ScopeSim,
  culture: CultureSim,
  gel: GelSim,
  genetics: GeneticsSim,
  garden: GardenSim,
};
