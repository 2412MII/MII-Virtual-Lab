import { SIM_COLORS as C, fmt } from './shared.js';

// 电学元件（物理电学实验室）与电化学装置（化学原电池/电解池）共用的电路装置渲染器。
// 物理电学元件画成“带接线柱的实验台元件”：底部左右两个接线柱与界面上的可点击接线柱对齐（viewBox 坐标 52,130 / 268,130）；
// 滑动变阻器四角、变压器左右、三极管三脚使用各自的接线柱布局（见 src/engine/circuit.js 的 terminalsFor）。
// link.circuit 存在时（已用导线接入电路），画面由真实电路求解结果驱动：灯泡亮度 = P / 2 W，电表指针 = 实测电流/电压，电动机转速 ∝ 电流。

const BODY_FILL = '#0F2A5C';
const BODY_STROKE = '#8FB8F5';
const clamp01 = (x) => Math.max(0, Math.min(1, x));

function Panel({ x = 94, y = 22, w = 132, h = 76, r = 14 }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={r} fill={BODY_FILL} stroke={BODY_STROKE} strokeWidth="2.2" />
      <rect x={x + 5} y={y + 4} width={w - 10} height="10" rx={Math.min(8, r - 2)} fill="rgba(255,255,255,.045)" />
    </g>
  );
}

export function CircuitSim({ variant, v, out, tag = '', link }) {
  const cir = link?.circuit || null;
  const on = v.on !== false;
  const live = cir ? Boolean(cir.live) : (on && Number.isFinite(out.I) && out.I > 0.004);
  const cur = cir ? Math.abs(cir.I || 0) : (Number.isFinite(out.I) ? out.I : 0);
  const volt = cir ? Math.abs(cir.U || 0) : (Number.isFinite(v.a) ? v.a : 0);
  const bright = cir
    ? (variant === 'bulb' ? Math.min(1.2, Math.abs(cir.P || 0) / 2) : clamp01(cur / 0.5))
    : Math.max(0, Math.min(1.15, Number.isFinite(out.bright) ? out.bright : 0));
  const lead = live ? '#6FD8F5' : '#6E9BE0';

  const name = tag || '';
  const isRheostat = variant === 'resistor' && /滑动变阻器/.test(name);
  const isTransformer = variant === 'coil' && /变压器/.test(name);
  const isTransistor = variant === 'diode' && /三极管/.test(name);

  /* ---------- 滑动变阻器：四角接线柱（上左/上右/下左/下右） ---------- */
  if (isRheostat) {
    return (
      <g>
        <g fill="none" stroke={lead} strokeWidth="3.4" strokeLinecap="round">
          <path d="M52 48 Q 78 42 104 44" />
          <path d="M268 48 Q 242 42 216 44" />
          <path d="M52 130 Q 76 112 104 86" />
          <path d="M268 130 Q 244 112 216 86" />
        </g>
        <rect x="104" y="54" width="112" height="32" rx="8" fill="#1A3566" stroke={BODY_STROKE} strokeWidth="2.2" />
        {Array.from({ length: 12 }).map((_, i) => (
          <line key={i} x1={110 + i * 8} y1="58" x2={117 + i * 8} y2="82" stroke="#BFD9FF" strokeWidth="2" opacity=".7" />
        ))}
        <line x1="104" y1="42" x2="216" y2="42" stroke="#BFD9FF" strokeWidth="4" strokeLinecap="round" />
        <rect x="162" y="30" width="16" height="24" rx="4" fill="#0E2650" stroke={C.amber} strokeWidth="2.4" />
        <text x="160" y="118" textAnchor="middle" fontSize="10" fill={C.dim}>{cir ? `接入电路 · ${fmt(v.b, 0)} Ω` : `R = ${fmt(v.b, 0)} Ω`}</text>
        {live && <circle cx="160" cy="70" r="26" fill="#FFD27A" opacity={Math.min(0.3, bright * 0.28)} />}
      </g>
    );
  }

  /* ---------- 变压器：左原线圈、右副线圈各两个接线柱 ---------- */
  if (isTransformer) {
    return (
      <g>
        <g fill="none" stroke={lead} strokeWidth="3.4" strokeLinecap="round">
          <path d="M52 46 Q 82 46 112 48" />
          <path d="M52 128 Q 82 112 112 96" />
          <path d="M268 46 Q 238 46 208 48" />
          <path d="M268 128 Q 238 112 208 96" />
        </g>
        <rect x="150" y="34" width="5" height="76" rx="2" fill="#8FA9D6" />
        <rect x="165" y="34" width="5" height="76" rx="2" fill="#8FA9D6" />
        <g fill="none" stroke="#BFD9FF" strokeWidth="2.8">
          {[0, 1, 2, 3].map((i) => <path key={`p${i}`} d={`M148 ${44 + i * 16} q -30 8 0 16`} />)}
          {[0, 1, 2, 3].map((i) => <path key={`s${i}`} d={`M172 ${44 + i * 16} q 30 8 0 16`} />)}
        </g>
        <text x="160" y="132" textAnchor="middle" fontSize="10" fill={C.dim}>{cir ? '直流不工作' : '理想变压器'}</text>
      </g>
    );
  }

  /* ---------- 三极管：三个引脚 ---------- */
  if (isTransistor) {
    return (
      <g>
        <path d="M122 94 V 72 A38 38 0 0 1 198 72 V 94 Z" fill={BODY_FILL} stroke={BODY_STROKE} strokeWidth="2.2" />
        <g stroke="#BFD9FF" strokeWidth="4" strokeLinecap="round">
          <line x1="136" y1="94" x2="118" y2="122" />
          <line x1="160" y1="94" x2="160" y2="126" />
          <line x1="184" y1="94" x2="202" y2="122" />
        </g>
        <text x="160" y="76" textAnchor="middle" fontSize="11" fontWeight="800" fill="#DCEBFF">三极管</text>
        {live && <circle cx="160" cy="74" r="46" fill="#5AD8F5" opacity=".1" />}
      </g>
    );
  }

  /* ---------- 以下为底部两个接线柱的元件：统一的引线 ---------- */
  const leads = (
    <g fill="none" stroke={lead} strokeWidth="4" strokeLinecap="round">
      <path d="M52 130 C 68 118 100 104 134 99" />
      <path d="M268 130 C 252 118 220 104 186 99" />
    </g>
  );

  let glyph = null;

  if (variant === 'source') {
    glyph = (
      <g>
        {live && <circle cx="160" cy="60" r="62" fill="#FFD27A" opacity=".1" />}
        <Panel />
        <rect x="104" y="30" width="112" height="28" rx="8" fill="#061734" stroke="rgba(140,190,255,.32)" />
        <text x="160" y="49" textAnchor="middle" fontSize="15" fontWeight="800" fill={live ? '#FFE08A' : '#9CC5FF'} fontFamily="var(--font-mono)">{fmt(v.a, 1)} V</text>
        <circle cx="124" cy="79" r="10" fill="#3A1E1E" stroke="#FF9A9A" strokeWidth="2" />
        <text x="124" y="84" textAnchor="middle" fontSize="14" fontWeight="800" fill="#FF8B7A">+</text>
        <circle cx="196" cy="79" r="10" fill="#132A56" stroke="#8FB8F5" strokeWidth="2" />
        <line x1="190" y1="79" x2="202" y2="79" stroke="#9CC5FF" strokeWidth="2.6" strokeLinecap="round" />
        <text x="160" y="84" textAnchor="middle" fontSize="9" fill={C.dim}>{/学生电源/.test(name) ? '学生电源' : '电池组'}</text>
      </g>
    );
  } else if (variant === 'bulb') {
    glyph = (
      <g>
        {bright > 0.04 && <circle cx="160" cy="52" r={36 + bright * 18} fill="#FFD27A" opacity={Math.min(0.45, bright * 0.36)} />}
        <circle cx="160" cy="52" r="26" fill="#0E2650" stroke="#BFD9FF" strokeWidth="2.4" />
        <path d="M150 61 L155 43 L160 57 L165 43 L170 61" fill="none" stroke={bright > 0.06 ? '#FFE066' : '#7E97C2'} strokeWidth="2.4" strokeLinecap="round" />
        {bright > 0.06 && <circle cx="160" cy="52" r="26" fill="#FFE066" opacity={Math.min(0.5, bright * 0.38)} />}
        <rect x="147" y="76" width="26" height="7" rx="3" fill="#BFD9FF" />
        <rect x="150" y="82" width="20" height="11" rx="3" fill="#8FA9D6" />
        <rect x="132" y="92" width="56" height="8" rx="4" fill="#8FA9D6" />
        {[153, 158, 163, 168].map((x) => <line key={x} x1={x} y1="84" x2={x} y2="91" stroke="#0E2650" strokeWidth="1.6" />)}
        {bright > 0.05 && (
          <g opacity={Math.min(1, bright + 0.1)}>
            {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
              <line
                key={a}
                x1={160 + Math.cos((a * Math.PI) / 180) * 32}
                y1={52 + Math.sin((a * Math.PI) / 180) * 32}
                x2={160 + Math.cos((a * Math.PI) / 180) * (40 + bright * 4)}
                y2={52 + Math.sin((a * Math.PI) / 180) * (40 + bright * 4)}
                stroke="#FFE066" strokeWidth="2" strokeLinecap="round"
              />
            ))}
          </g>
        )}
      </g>
    );
  } else if (variant === 'resistor') {
    glyph = (
      <g>
        {live && <circle cx="160" cy="60" r="60" fill="#FF8B6B" opacity={Math.min(0.26, bright * 0.24)} />}
        <Panel />
        <rect x="108" y="40" width="104" height="36" rx="7" fill="#1A3566" stroke="#BFD9FF" strokeWidth="1.6" />
        {[126, 146, 166, 186].map((cx, i) => (
          <g key={cx}>
            <circle cx={cx} cy="58" r="9" fill="#0E2650" stroke="#8FB8F5" strokeWidth="1.8" />
            <line
              x1={cx} y1="58"
              x2={cx + Math.cos((-90 + 40 * i) * Math.PI / 180) * 6}
              y2={58 + Math.sin((-90 + 40 * i) * Math.PI / 180) * 6}
              stroke={C.amber} strokeWidth="2" strokeLinecap="round"
            />
          </g>
        ))}
        <text x="160" y="91" textAnchor="middle" fontSize="9.5" fill={C.dim}>R = {fmt(v.b, 0)} Ω</text>
      </g>
    );
  } else if (variant === 'switch') {
    glyph = (
      <g>
        <rect x="92" y="83" width="136" height="16" rx="6" fill={BODY_FILL} stroke={BODY_STROKE} strokeWidth="2" />
        <circle cx="128" cy="83" r="7.5" fill="#0B2148" stroke="#BFD9FF" strokeWidth="2.4" />
        <circle cx="192" cy="83" r="7.5" fill="#0B2148" stroke="#BFD9FF" strokeWidth="2.4" />
        <line x1="130" y1="81" x2={on ? 192 : 184} y2={on ? 81 : 44} stroke={on ? (live ? C.cyan : '#8FD6FF') : C.amber} strokeWidth="5" strokeLinecap="round" />
        <circle cx={on ? 192 : 184} cy={on ? 81 : 44} r="5" fill={on ? (live ? C.cyan : '#8FD6FF') : C.amber} />
        <text x="160" y="116" textAnchor="middle" fontSize="10" fill={on ? '#9CC5FF' : C.amber}>{on ? (live ? '闭合 · 有电流' : '闭合') : '断开'}</text>
      </g>
    );
  } else if (variant === 'meter') {
    const isVolt = /电压表/.test(name);
    const isGalv = /灵敏电流计/.test(name);
    const isMulti = /多用电表/.test(name);
    const mark = isVolt ? 'V' : isGalv ? 'G' : isMulti ? 'Ω' : 'A';
    const full = isVolt ? 12 : isGalv ? 0.05 : isMulti ? 1 : 0.6;
    const needle = cir ? clamp01((isVolt ? volt : cur) / full) : clamp01(bright);
    glyph = (
      <g>
        {live && <circle cx="160" cy="60" r="56" fill="#5AD8F5" opacity=".08" />}
        <Panel />
        <path d="M124 74 A36 36 0 0 1 196 74" fill="none" stroke="rgba(140,190,255,.35)" strokeWidth="2" strokeDasharray="2 4" />
        {[-60, -30, 0, 30, 60].map((deg) => {
          const rad = (deg * Math.PI) / 180;
          return (
            <line
              key={deg}
              x1={160 + Math.sin(rad) * 34}
              y1={74 - Math.cos(rad) * 34}
              x2={160 + Math.sin(rad) * 29}
              y2={74 - Math.cos(rad) * 29}
              stroke="#9CC5FF" strokeWidth="1.6" strokeLinecap="round"
            />
          );
        })}
        <line
          x1="160" y1="74"
          x2={160 + Math.sin(((-60 + needle * 120) * Math.PI) / 180) * 30}
          y2={74 - Math.cos(((-60 + needle * 120) * Math.PI) / 180) * 30}
          stroke={C.amber} strokeWidth="2.4" strokeLinecap="round"
        />
        <circle cx="160" cy="74" r="4" fill="#BFD9FF" />
        <text x="160" y="91" textAnchor="middle" fontSize="11" fontWeight="800" fill="#DCEBFF">{mark}</text>
      </g>
    );
  } else if (variant === 'capacitor') {
    const signs = Math.min(4, Math.max(1, Math.round((cir ? volt : v.a) / 3)));
    glyph = (
      <g>
        <Panel x={108} y={24} w={104} h={74} r={12} />
        <rect x="145" y="36" width="9" height="46" rx="3" fill="#BFD9FF" />
        <rect x="166" y="36" width="9" height="46" rx="3" fill="#BFD9FF" />
        {Array.from({ length: signs }).map((_, i) => (
          <text key={i} x="124" y={46 + i * 9} fontSize="10" fontWeight="800" fill={C.amber}>+</text>
        ))}
        <text x="160" y="92" textAnchor="middle" fontSize="9" fill={C.dim}>{cir ? (cir.wired ? '隔直流' : '未接线') : `${fmt(0.47 * v.a, 2)} mF`}</text>
      </g>
    );
  } else if (variant === 'coil') {
    glyph = (
      <g>
        {live && <circle cx="160" cy="64" r="54" fill="#FFD27A" opacity=".12" />}
        <Panel x={100} y={30} w={120} h={68} r={12} />
        <g fill="none" stroke="#BFD9FF" strokeWidth="3">
          {[0, 1, 2, 3].map((i) => (
            <path key={i} d={`M118 ${46 + i * 12} q 10 -14 20 0 q 10 -14 20 0 q 10 -14 20 0 q 10 -14 20 0`} />
          ))}
        </g>
      </g>
    );
  } else if (variant === 'diode') {
    glyph = (
      <g>
        {live && <circle cx="160" cy="60" r="58" fill="#5FE0AE" opacity=".16" />}
        <rect x="104" y="24" width="112" height="74" rx="12" fill={BODY_FILL} stroke={BODY_STROKE} strokeWidth="2.2" />
        <polygon points="140,44 140,78 174,61" fill={live ? C.green : '#51678F'} stroke="#BFD9FF" strokeWidth="2" />
        <line x1="180" y1="42" x2="180" y2="80" stroke="#BFD9FF" strokeWidth="4" strokeLinecap="round" />
        <text x="160" y="94" textAnchor="middle" fontSize="9" fill={C.dim}>二极管</text>
      </g>
    );
  } else if (variant === 'motor') {
    const spinDur = cir
      ? Math.max(0.2, Math.min(2.2, 0.22 + 0.4 / Math.max(cur, 0.08)))
      : Math.max(0.25, 1.8 - (v.a / 12) * 1.5);
    glyph = (
      <g>
        {live && <circle cx="160" cy="58" r="46" fill="#FFD27A" opacity=".12" />}
        <rect x="120" y="86" width="80" height="13" rx="4" fill="#8FA9D6" />
        <circle cx="160" cy="58" r="34" fill={BODY_FILL} stroke={BODY_STROKE} strokeWidth="2.2" />
        <g>
          {[0, 120, 240].map((a) => (
            <line
              key={a}
              x1="160" y1="58"
              x2={160 + Math.cos((a * Math.PI) / 180) * 24}
              y2={58 + Math.sin((a * Math.PI) / 180) * 24}
              stroke={C.amber} strokeWidth="4" strokeLinecap="round"
            />
          ))}
          {live && <animateTransform attributeName="transform" type="rotate" from="0 160 58" to="360 160 58" dur={`${spinDur}s`} repeatCount="indefinite" />}
        </g>
        <circle cx="160" cy="58" r="5" fill={C.amber} />
      </g>
    );
  } else if (variant === 'electro') {
    glyph = (
      <g>
        <rect x="112" y="26" width="96" height="70" rx="10" fill="rgba(125,181,255,.1)" stroke={C.glassLine} strokeWidth="2" />
        <rect x="126" y="38" width="7" height="52" rx="2" fill="#FF8B7A" />
        <rect x="187" y="38" width="7" height="52" rx="2" fill="#7DB5FF" />
        {live && [0, 1, 2].map((i) => (
          <circle key={i} cx={i % 2 ? 180 : 140} cy="80" r="2.8" fill="#fff" opacity=".7">
            <animate attributeName="cy" values="84;46" dur={`${1.2 + i * 0.3}s`} repeatCount="indefinite" />
            <animate attributeName="opacity" values=".8;0" dur={`${1.2 + i * 0.3}s`} repeatCount="indefinite" />
          </circle>
        ))}
      </g>
    );
  } else {
    glyph = (
      <g>
        <Panel />
        <circle cx="160" cy="60" r="20" fill="#0E2650" stroke="#BFD9FF" strokeWidth="2" />
        {live && <circle cx="160" cy="60" r="50" fill="#FFD27A" opacity=".14" />}
      </g>
    );
  }

  return (
    <g>
      {leads}
      {glyph}
    </g>
  );
}
