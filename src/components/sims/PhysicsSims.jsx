import { useMemo } from 'react';
import { SIM_COLORS as C, fmt } from './shared.js';
import { CircuitSim } from './circuitSim.jsx';
import { GlasswareGlyph } from './GlasswareSims.jsx';
import { CartSim, PulleySim, TickerSim, AirTrackSim, PhotogateSim, StandSim } from './MechanicsSims.jsx';
import { tableGeometry } from '../../engine/colliders.js';

const rr = (x, y, w, h, r) => `M${x + r} ${y}h${w - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${h - 2 * r}a${r} ${r} 0 0 1 ${-r} ${r}h${-(w - 2 * r)}a${r} ${r} 0 0 1 ${-r} ${-r}v${-(h - 2 * r)}a${r} ${r} 0 0 1 ${r} ${-r}z`;

/* ---------------------------- 声波与振动 ---------------------------- */
const sinePath = (x0, x1, y, cycles, amp, steps = 120) => {
  let d = '';
  for (let i = 0; i <= steps; i += 1) {
    const x = x0 + ((x1 - x0) * i) / steps;
    const yy = y + Math.sin((i / steps) * cycles * Math.PI * 2) * amp;
    d += `${i === 0 ? 'M' : 'L'}${x.toFixed(1)} ${yy.toFixed(1)} `;
  }
  return d;
};

function WaveFork({ v }) {
  const path = useMemo(() => {
    const cycles = Math.min(9, Math.max(1.5, v.a / 110));
    const amp = v.b * 3;
    let d = '';
    for (let i = 0; i <= 140; i += 1) {
      const x = 118 + (i / 140) * 190;
      const y = 78 + Math.sin((i / 140) * cycles * Math.PI * 2) * amp;
      d += `${i === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)} `;
    }
    return d;
  }, [v.a, v.b]);
  return (
    <g>
      <line x1="118" y1="78" x2="310" y2="78" stroke="rgba(125,181,255,.25)" strokeDasharray="2 4" />
      <g>
        <rect x="54" y="52" width="9" height="52" rx="4" fill="#9CC5FF" />
        <rect x="70" y="52" width="9" height="52" rx="4" fill="#9CC5FF" />
        <rect x="54" y="98" width="25" height="8" rx="3" fill="#6E9BE0" />
        <rect x="62" y="106" width="9" height="26" rx="3" fill="#6E9BE0" />
        <rect x="46" y="132" width="41" height="6" rx="3" fill="#4F79BD" />
        {v.on && <animateTransform attributeName="transform" type="translate" values="0 0;-2 0;2 0;-2 0;0 0" dur="0.16s" repeatCount="indefinite" />}
      </g>
      <path d={path} fill="none" stroke={C.cyan} strokeWidth="2.6" strokeLinecap="round" opacity={v.on ? 1 : 0.35} className={v.on ? 'sim-dash-flow' : ''} />
      <circle cx="118" cy="78" r="3" fill={C.cyan} />
    </g>
  );
}

function ResonanceBox({ v, out }) {
  const on = v.on;
  const gain = out?.gain ?? 0;
  const f0 = out?.f0 ?? 340 / (4 * (v.b / 100));
  const near = Math.abs(v.a - f0) <= 15;
  return (
    <g>
      {/* 共鸣箱体与出声孔 */}
      <rect x="56" y="86" width="198" height="48" rx="8" fill="#4A3A2A" stroke="#D9B98A" strokeWidth="2.2" />
      <rect x="62" y="91" width="186" height="7" rx="3.5" fill="#fff" opacity=".14" />
      <circle cx="104" cy="112" r="13" fill="#1B1208" stroke="#D9B98A" strokeWidth="1.8" />
      <circle cx="104" cy="112" r="7" fill="none" stroke="rgba(217,185,138,.45)" strokeWidth="1.4" />
      {/* 箱内空气柱振动线 */}
      {[128, 154, 180, 206, 230].map((x, i) => (
        <line key={x} x1={x} y1="102" x2={x} y2="124" stroke={on && near ? C.amber : C.cyan} strokeWidth={1.2 + gain * 2.2} opacity={on ? 0.2 + gain * 0.7 : 0.25}>
          {on && <animate attributeName="opacity" values={`${0.2 + gain * 0.35};${0.5 + gain * 0.45};${0.2 + gain * 0.35}`} dur={`${0.22 + i * 0.04}s`} repeatCount="indefinite" />}
        </line>
      ))}
      {/* 音叉 */}
      <g>
        <rect x="138" y="84" width="44" height="11" rx="3" fill="#4F79BD" stroke={C.glassLine} strokeWidth="1.6" />
        <rect x="155" y="74" width="10" height="12" rx="2" fill="#9CC5FF" />
        <rect x="141" y="34" width="9" height="44" rx="4" fill="#BFD9FF" stroke="#EAF3FF" strokeWidth="1.2" />
        <rect x="170" y="34" width="9" height="44" rx="4" fill="#BFD9FF" stroke="#EAF3FF" strokeWidth="1.2" />
        {on && <animateTransform attributeName="transform" type="translate" values="-1.5 0;1.5 0;-1.5 0" dur="0.11s" repeatCount="indefinite" />}
      </g>
      {/* 向右辐射的声波 */}
      {[0, 1, 2].map((i) => (
        <path key={i} d={`M${266 + i * 10} ${90 - i * 5} q${8 + gain * 8} ${22 + i * 5} 0 ${44 + i * 10}`} fill="none" stroke={C.cyan} strokeWidth="2" strokeLinecap="round" opacity={on ? 0.15 + gain * 0.7 - i * 0.05 : 0.15}>
          {on && <animate attributeName="opacity" values={`${0.16 + gain * 0.5};${0.32 + gain * 0.58};${0.16 + gain * 0.5}`} dur={`${1.1 + i * 0.25}s`} repeatCount="indefinite" />}
        </path>
      ))}
      <text x="160" y="22" fontSize="11" fontWeight="700" fill={on && near ? C.amber : C.dim} textAnchor="middle">
        {on && near ? '共振：振幅显著增强' : `f₀ = ${fmt(f0, 0)} Hz`}
      </text>
    </g>
  );
}

function Oscilloscope({ v }) {
  const on = v.on;
  const cycles = Math.max(1.2, Math.min(6, 0.8 + v.a / 190));
  const amp = 3 + v.b * 3;
  const wave = sinePath(86, 178, 68, cycles, amp, 110);
  return (
    <g>
      <rect x="66" y="18" width="188" height="120" rx="12" fill="#17376F" stroke={C.glassLine} strokeWidth="2.2" />
      <rect x="70" y="22" width="180" height="7" rx="3.5" fill="#fff" opacity=".08" />
      {/* 屏幕 */}
      <rect x="80" y="30" width="104" height="80" rx="6" fill="#04122C" stroke="rgba(95,224,174,.35)" strokeWidth="1.4" />
      {[1, 2, 3, 4].map((i) => <line key={`v${i}`} x1={80 + i * 20.8} y1="31" x2={80 + i * 20.8} y2="109" stroke="rgba(95,224,174,.12)" strokeWidth="1" />)}
      {[1, 2, 3].map((i) => <line key={`h${i}`} x1="81" y1={30 + i * 20} x2="183" y2={30 + i * 20} stroke="rgba(95,224,174,.12)" strokeWidth="1" />)}
      <line x1="82" y1="70" x2="182" y2="70" stroke="rgba(95,224,174,.25)" strokeDasharray="2 4" />
      {on ? (
        <path d={wave} fill="none" stroke="#7CF0C8" strokeWidth="2.2" strokeLinecap="round" />
      ) : (
        <line x1="86" y1="70" x2="178" y2="70" stroke="rgba(124,240,200,.4)" strokeWidth="1.6" />
      )}
      {/* 右侧旋钮 */}
      {[{ cx: 208, cy: 46, r: 9, a: -40 }, { cx: 208, cy: 78, r: 9, a: 30 }, { cx: 208, cy: 110, r: 9, a: 120 }].map((k, i) => (
        <g key={i}>
          <circle cx={k.cx} cy={k.cy} r={k.r} fill="#0E2650" stroke="#9CC5FF" strokeWidth="1.8" />
          <line x1={k.cx} y1={k.cy} x2={k.cx + Math.cos((k.a * Math.PI) / 180) * (k.r - 2)} y2={k.cy + Math.sin((k.a * Math.PI) / 180) * (k.r - 2)} stroke={C.amber} strokeWidth="2" strokeLinecap="round" />
        </g>
      ))}
      <circle cx="236" cy="44" r="3.4" fill={on ? '#7CF0C8' : '#3A4B6B'} />
      <rect x="84" y="138" width="24" height="6" rx="3" fill="#2F5FA8" />
      <rect x="212" y="138" width="24" height="6" rx="3" fill="#2F5FA8" />
      <text x="160" y="13" fontSize="10" fill={C.dim} textAnchor="middle">示波器 · T = {fmt(1000 / Math.max(v.a, 1), 2)} ms</text>
    </g>
  );
}

function SignalGenerator({ v }) {
  const on = v.on;
  const wave = sinePath(238, 312, 74, Math.max(1.2, Math.min(5, 0.8 + v.a / 220)), 2 + v.b * 0.9, 70);
  const angle = -120 + ((v.a - 100) / 900) * 240;
  return (
    <g>
      <rect x="52" y="44" width="164" height="88" rx="10" fill="#1B3A72" stroke={C.glassLine} strokeWidth="2.2" />
      <rect x="56" y="48" width="156" height="6" rx="3" fill="#fff" opacity=".08" />
      {/* 频率显示屏 */}
      <rect x="64" y="56" width="76" height="36" rx="5" fill="#04122C" stroke="rgba(95,224,174,.4)" strokeWidth="1.2" />
      <text x="102" y="72" fontSize="13" fontWeight="700" fill="#7CF0C8" textAnchor="middle" fontFamily="ui-monospace, Consolas, monospace">{v.a} Hz</text>
      <text x="102" y="85" fontSize="8" fill={C.dim} textAnchor="middle">OUTPUT {fmt(v.b, 1)} V</text>
      {/* 调节旋钮与按键 */}
      <circle cx="170" cy="72" r="14" fill="#0E2650" stroke="#9CC5FF" strokeWidth="2" />
      <line x1="170" y1="72" x2={170 + Math.cos((angle * Math.PI) / 180) * 11} y2={72 + Math.sin((angle * Math.PI) / 180) * 11} stroke={C.amber} strokeWidth="2.4" strokeLinecap="round" />
      {[66, 80, 94].map((x, i) => <circle key={x} cx={x} cy="108" r="4.2" fill={i === 0 ? (on ? C.green : '#51678F') : '#2F5FA8'} stroke="#9CC5FF" strokeWidth="1.2" />)}
      {/* 输出端子 */}
      <circle cx="170" cy="110" r="7" fill="#0E2650" stroke={C.amber} strokeWidth="2" />
      <circle cx="170" cy="110" r="2.4" fill={C.amber} />
      <path d="M170 117 Q170 136 196 134" fill="none" stroke="#E8D7B0" strokeWidth="2" opacity=".8" />
      {on && <path d={wave} fill="none" stroke={C.cyan} strokeWidth="2.2" strokeLinecap="round" className="sim-dash-flow" />}
      {on && <circle cx="236" cy="74" r="3" fill={C.amber} />}
      <text x="274" y="104" fontSize="9" fill={C.dim} textAnchor="middle">{on ? '正弦输出' : '已停止'}</text>
    </g>
  );
}

function MicrophoneSim({ v, out }) {
  const on = v.on;
  const level = Math.max(0, Math.min(1, (v.a - 40) / 60));
  const mV = on ? (out?.mV ?? 0) : 0;
  const amp = 2 + Math.min(9, mV * 0.9);
  const wave = sinePath(198, 300, 92, Math.max(1.5, Math.min(5, v.b / 180)), amp, 70);
  return (
    <g>
      {/* 支架 */}
      <rect x="130" y="136" width="64" height="8" rx="4" fill="#2F5FA8" stroke={C.glassLine} strokeWidth="1.4" />
      <rect x="158" y="98" width="8" height="42" rx="3" fill="#4F79BD" stroke={C.glassLine} strokeWidth="1.2" />
      {/* 话筒头 */}
      <rect x="138" y="30" width="48" height="72" rx="24" fill="#3B6BB8" stroke="#D7E8FF" strokeWidth="2.2" />
      {Array.from({ length: 7 }).map((_, i) => (
        <line key={i} x1="146" y1={44 + i * 8} x2="178" y2={44 + i * 8} stroke="rgba(234,243,255,.35)" strokeWidth="1.6" />
      ))}
      <rect x="136" y="86" width="52" height="9" rx="4.5" fill="#17376F" stroke="#D7E8FF" strokeWidth="1.6" />
      <circle cx="162" cy="74" r="3" fill={on ? C.green : '#51678F'} />
      {/* 左侧入射声波 */}
      {[0, 1, 2].map((i) => (
        <path key={i} d={`M${116 - i * 14} ${62 - i * 6} q${-9 - level * 6} ${34 + i * 8} 0 ${68 + i * 16}`} fill="none" stroke={C.cyan} strokeWidth="2" strokeLinecap="round" opacity={on ? 0.25 + level * 0.65 - i * 0.06 : 0.15}>
          {on && <animate attributeName="opacity" values={`${0.25 + level * 0.4};${0.45 + level * 0.5};${0.25 + level * 0.4}`} dur={`${1 + i * 0.22}s`} repeatCount="indefinite" />}
        </path>
      ))}
      {/* 输出电信号 */}
      <line x1="186" y1="92" x2="200" y2="92" stroke="rgba(125,181,255,.5)" strokeWidth="1.6" />
      {on && mV > 0.05 && <path d={wave} fill="none" stroke="#7CF0C8" strokeWidth="2" strokeLinecap="round" />}
      <text x="252" y="66" fontSize="11" fontWeight="700" fill={on ? '#7CF0C8' : C.dim} textAnchor="middle">{fmt(mV, 1)} mV</text>
    </g>
  );
}

function SoundLevelMeter({ v, out }) {
  const on = v.on;
  const dB = on ? (out?.dB ?? v.a) : null;
  const level = Math.max(0, Math.min(1, ((dB ?? 0) - 30) / 70));
  return (
    <g>
      {/* 左侧声源 */}
      <rect x="44" y="86" width="16" height="26" rx="3" fill="#2F5FA8" stroke={C.glassLine} strokeWidth="1.4" />
      <polygon points="60,90 76,80 76,118 60,108" fill="#4F79BD" stroke={C.glassLine} strokeWidth="1.6" />
      {on && [0, 1, 2].map((i) => (
        <path key={i} d={`M${82 + i * 9} ${88 - i * 5} q${6 + level * 6} ${13 + i * 4} 0 ${26 + i * 8}`} fill="none" stroke={C.cyan} strokeWidth="1.8" strokeLinecap="round" opacity={0.2 + level * 0.6 - i * 0.05}>
          <animate attributeName="opacity" values=".2;.75;.2" dur={`${1 + i * 0.25}s`} repeatCount="indefinite" />
        </path>
      ))}
      {/* 距离标注 */}
      <line x1="78" y1="126" x2="118" y2="126" stroke="rgba(143,174,224,.6)" strokeWidth="1.2" strokeDasharray="3 3" />
      <text x="98" y="138" fontSize="9" fill={C.dim} textAnchor="middle">r = {fmt(v.b, 1)} m</text>
      {/* 声级计 */}
      <rect x="152" y="50" width="16" height="12" rx="3" fill="#4F79BD" />
      <circle cx="160" cy="36" r="17" fill="#3B6BB8" stroke="#D7E8FF" strokeWidth="2" />
      {Array.from({ length: 8 }).map((_, i) => (
        <circle key={i} cx={160 + Math.cos((i * Math.PI) / 4) * 7.6} cy={36 + Math.sin((i * Math.PI) / 4) * 7.6} r="1.4" fill="rgba(234,243,255,.5)" />
      ))}
      <rect x="122" y="58" width="76" height="82" rx="12" fill="#2A4B86" stroke="#C7DEFF" strokeWidth="2.2" />
      <rect x="130" y="68" width="60" height="32" rx="4" fill="#04122C" stroke="rgba(95,224,174,.4)" strokeWidth="1.2" />
      <text x="160" y="89" fontSize="15" fontWeight="700" fill={on ? '#7CF0C8' : C.dim} textAnchor="middle" fontFamily="ui-monospace, Consolas, monospace">{on ? fmt(dB, 1) : '--'}</text>
      <text x="184" y="84" fontSize="8" fill={C.dim} textAnchor="end">dB</text>
      {[0, 1, 2].map((i) => <circle key={i} cx={140 + i * 20} cy="118" r="4.6" fill={i === 0 ? (on ? C.amber : '#51678F') : '#17376F'} stroke="#9CC5FF" strokeWidth="1.2" />)}
      <text x="160" y="146" fontSize="9" fill={C.dim} textAnchor="middle">声级计</text>
    </g>
  );
}

function DataCollector({ v, out }) {
  const on = v.on;
  const pts = out?.points ?? Math.round(v.a * v.b);
  const dots = Array.from({ length: 36 }).map((_, i) => ({
    x: 78 + i * 4.6,
    y: 108 + Math.sin(i * 0.55 + v.a * 0.01) * 9,
  }));
  return (
    <g>
      <rect x="56" y="38" width="208" height="96" rx="10" fill="#17376F" stroke={C.glassLine} strokeWidth="2.2" />
      <rect x="60" y="42" width="200" height="7" rx="3.5" fill="#fff" opacity=".08" />
      {/* 显示屏 */}
      <rect x="68" y="54" width="78" height="32" rx="4" fill="#04122C" stroke="rgba(95,224,174,.4)" strokeWidth="1.2" />
      <text x="107" y="69" fontSize="11" fontWeight="700" fill="#7CF0C8" textAnchor="middle" fontFamily="ui-monospace, Consolas, monospace">fs {v.a} Hz</text>
      <text x="107" y="82" fontSize="8" fill={C.dim} textAnchor="middle">{on ? `已采 ${pts} 点` : '待机'}</text>
      {/* 通道接口 */}
      {['A', 'B', 'C'].map((ch, i) => (
        <g key={ch}>
          <circle cx={170 + i * 30} cy="64" r="7" fill="#0E2650" stroke={i === 0 ? C.amber : '#9CC5FF'} strokeWidth="1.8" />
          <circle cx={170 + i * 30} cy="64" r="2.4" fill={i === 0 ? C.amber : '#9CC5FF'} />
          <text x={170 + i * 30} y="82" fontSize="8" fill={C.dim} textAnchor="middle">{ch}</text>
        </g>
      ))}
      <circle cx="248" cy="56" r="3.6" fill={on ? C.green : '#3A4B6B'} />
      {/* 采样数据条 */}
      <rect x="68" y="92" width="184" height="34" rx="4" fill="#04122C" stroke="rgba(125,181,255,.25)" strokeWidth="1.2" />
      {on && dots.map((d, i) => <circle key={i} cx={d.x.toFixed(1)} cy={d.y.toFixed(1)} r="1.7" fill={C.cyan} opacity={0.35 + (i / 36) * 0.6} />)}
      {on && <polyline points={dots.map((d) => `${d.x.toFixed(1)},${d.y.toFixed(1)}`).join(' ')} fill="none" stroke="rgba(90,216,245,.35)" strokeWidth="1" />}
      {on && (
        <rect x="76" y="93" width="3" height="32" fill="rgba(124,240,200,.55)">
          <animate attributeName="x" values="76;246;76" dur="1.6s" repeatCount="indefinite" />
        </rect>
      )}
      <text x="160" y="144" fontSize="9" fill={C.dim} textAnchor="middle">数据采集器 · 奈奎斯特频率 {fmt(v.a / 2, 0)} Hz</text>
    </g>
  );
}

export function WaveSim({ variant, v, out }) {
  if (variant === 'box') return <ResonanceBox v={v} out={out} />;
  if (variant === 'oscilloscope') return <Oscilloscope v={v} />;
  if (variant === 'generator') return <SignalGenerator v={v} />;
  if (variant === 'mic') return <MicrophoneSim v={v} out={out} />;
  if (variant === 'slm') return <SoundLevelMeter v={v} out={out} />;
  if (variant === 'collector') return <DataCollector v={v} out={out} />;
  return <WaveFork v={v} />;
}

/* ---------------------------- 光学 ---------------------------- */
function LensSvg({ variant, v, out }) {
  const axisY = 78;
  const lensX = 150;
  const s = 1.15;
  const h = 24;
  const u = v.a;
  const f = variant === 'concave' ? -v.b : v.b;
  const ox = Math.max(12, lensX - u * s);
  const tipY = axisY - h;
  const far = 306;
  const noImage = Boolean(out.noImage);
  const w = out.w;
  const real = Number.isFinite(w) && w > 0;
  const ix = noImage ? null : lensX + w * s;
  const magAbs = Number.isFinite(out.mag) ? Math.min(2.2, Math.abs(out.mag)) : 0;
  const fpx = lensX + f * s;
  const clampY = (y) => Math.max(8, Math.min(144, y));
  let r1 = { x2: far, y2: tipY };
  if (!noImage) {
    const k = (axisY - tipY) / (fpx - lensX || 1);
    r1 = { x2: far, y2: clampY(tipY + k * (far - lensX)) };
  }
  const k2 = (axisY - tipY) / (lensX - ox || 1);
  const r2 = { x2: far, y2: clampY(tipY + k2 * (far - ox)) };
  return (
    <g>
      <line x1="8" y1={axisY} x2="312" y2={axisY} stroke="rgba(125,181,255,.32)" strokeDasharray="3 4" />
      {variant === 'concave' ? (
        <path d={`M${lensX} 30 Q${lensX - 13} ${axisY} ${lensX} 126 Q${lensX + 13} ${axisY} ${lensX} 30 Z`} fill="rgba(90,216,245,.16)" stroke={C.glassLine} strokeWidth="2" />
      ) : (
        <path d={`M${lensX} 30 Q${lensX + 16} ${axisY} ${lensX} 126 Q${lensX - 16} ${axisY} ${lensX} 30 Z`} fill="rgba(90,216,245,.16)" stroke={C.glassLine} strokeWidth="2" />
      )}
      {fpx > 8 && fpx < 312 && <circle cx={fpx} cy={axisY} r="2.8" fill={C.amber} />}
      {fpx > 8 && fpx < 312 && <circle cx={lensX - (fpx - lensX) * -1} cy={axisY} r="2.2" fill="rgba(255,196,107,.5)" />}
      <line x1={ox} y1={axisY} x2={ox} y2={tipY} stroke={C.green} strokeWidth="2.6" strokeLinecap="round" />
      <polygon points={`${ox},${tipY - 7} ${ox - 4},${tipY + 2} ${ox + 4},${tipY + 2}`} fill={C.green} />
      <line x1={ox} y1={tipY} x2={lensX} y2={tipY} stroke={C.amber} strokeWidth="1.6" className="sim-dash-flow" />
      <line x1={lensX} y1={tipY} x2={r1.x2} y2={r1.y2} stroke={C.amber} strokeWidth="1.6" className={noImage ? '' : 'sim-dash-flow'} />
      <line x1={ox} y1={tipY} x2={r2.x2} y2={r2.y2} stroke={C.red} strokeWidth="1.4" opacity=".85" className="sim-dash-flow" />
      {!noImage && Number.isFinite(ix) && ix > 6 && ix < 314 && (
        real ? (
          <g>
            <line x1={ix} y1={axisY} x2={ix} y2={axisY + h * magAbs} stroke={C.cyan} strokeWidth="2.6" strokeLinecap="round" />
            <polygon points={`${ix},${axisY + h * magAbs + 7} ${ix - 4},${axisY + h * magAbs - 2} ${ix + 4},${axisY + h * magAbs - 2}`} fill={C.cyan} />
          </g>
        ) : (
          <g>
            <line x1={ix} y1={axisY} x2={ix} y2={axisY - h * magAbs} stroke={C.cyan} strokeWidth="2.2" strokeDasharray="4 3" />
            <polygon points={`${ix},${axisY - h * magAbs - 7} ${ix - 4},${axisY - h * magAbs + 2} ${ix + 4},${axisY - h * magAbs + 2}`} fill={C.cyan} />
          </g>
        )
      )}
    </g>
  );
}

function PrismSvg({ v }) {
  return (
    <g>
      <polygon points="150,28 200,118 100,118" fill="rgba(90,216,245,.14)" stroke={C.glassLine} strokeWidth="2" strokeLinejoin="round" />
      <line x1="8" y1="66" x2="128" y2="80" stroke="#FFFFFF" strokeWidth="2.4" className="sim-dash-flow" />
      <line x1="128" y1="80" x2="168" y2="86" stroke="#FFE9A8" strokeWidth="2.2" />
      {['#FF6B6B', '#FF9F4A', '#FFE066', '#6FE08F', '#5AC8F5', '#7B7BFF', '#C77DFF'].map((col, i) => {
        const ang = ((8 + i * 3.4 + (v.a - 45) * 0.18) * Math.PI) / 180;
        return <line key={col} x1="168" y1="86" x2={168 + Math.cos(ang) * 132} y2={86 + Math.sin(ang) * 132} stroke={col} strokeWidth="2" strokeLinecap="round" opacity=".92" />;
      })}
      <circle cx="128" cy="80" r="2.4" fill="#fff" />
    </g>
  );
}

function GratingSvg({ v }) {
  const theta = (Math.asin(Math.max(-1, Math.min(1, (v.b * 1e-9) / (v.a * 1e-6)))) * 180) / Math.PI;
  const off = Math.min(44, Math.tan((theta * Math.PI) / 180) * 130);
  return (
    <g>
      <line x1="8" y1="78" x2="133" y2="78" stroke="#FFFFFF" strokeWidth="2.4" className="sim-dash-flow" />
      <rect x="134" y="24" width="10" height="104" rx="2" fill="#274B85" />
      {Array.from({ length: 7 }).map((_, i) => <rect key={i} x="137" y={32 + i * 13.5} width="4" height="6" rx="2" fill="#9FE0FF" />)}
      <line x1="146" y1="78" x2="308" y2="78" stroke="#FFF3C4" strokeWidth="2.4" opacity=".9" />
      <line x1="150" y1="78" x2="306" y2="78" stroke="rgba(125,181,255,.25)" strokeDasharray="3 4" />
      {[1, -1].map((sign) => (
        <g key={sign}>
          {['#FFE066', '#FF9F4A', '#FF6B6B'].map((col, ci) => (
            <circle key={col} cx={252 - ci * 26} cy={78 + sign * (off + ci * 3)} r={4 - ci * 0.5} fill={col} opacity={0.95 - ci * 0.22} />
          ))}
        </g>
      ))}
    </g>
  );
}

function PolarSvg({ v }) {
  const th = (v.a * Math.PI) / 180;
  const inten = Math.cos(th) ** 2;
  return (
    <g>
      <line x1="8" y1="78" x2="306" y2="78" stroke="#fff" strokeWidth="2" opacity=".4" strokeDasharray="1 7" className="sim-dash-flow" />
      {[96, 224].map((x, idx) => {
        const ang = idx === 0 ? 0 : th;
        return (
          <g key={x}>
            <circle cx={x} cy="78" r="40" fill="rgba(90,216,245,.08)" stroke={C.glassLine} strokeWidth="2" />
            {Array.from({ length: 7 }).map((_, i) => {
              const p = -30 + i * 10;
              const dx = p * Math.sin(ang);
              const dy = p * Math.cos(ang);
              return <line key={i} x1={x - dx} y1={78 - dy} x2={x + dx} y2={78 + dy} stroke={idx === 0 ? '#9CC5FF' : C.cyan} strokeWidth="1.2" opacity=".72" />;
            })}
          </g>
        );
      })}
      <circle cx="288" cy="78" r="15" fill="#FFE066" opacity={0.06 + inten * 0.3} />
      <circle cx="288" cy="78" r="7" fill="#FFE066" opacity={0.2 + inten * 0.8} />
    </g>
  );
}

function OpticsBench({ v }) {
  const railW = 92 + ((Math.max(60, Math.min(120, v.b)) - 60) / 60) * 184;
  const x0 = 22;
  const x1 = x0 + railW;
  const srcX = x0 + 22;
  const lensX = srcX + 18 + (v.a / 80) * Math.max(30, railW - 112);
  const screenX = Math.min(x1 - 14, lensX + 64);
  return (
    <g>
      {/* 轨道 */}
      <rect x={x0} y="116" width={railW} height="10" rx="5" fill="#143463" stroke="#9CC5FF" strokeWidth="1.8" />
      {Array.from({ length: 21 }).map((_, i) => (
        <line key={i} x1={x0 + 8 + i * ((railW - 16) / 20)} y1="116" x2={x0 + 8 + i * ((railW - 16) / 20)} y2={i % 5 === 0 ? 122 : 119.5} stroke="rgba(156,197,255,.55)" strokeWidth="1" />
      ))}
      <rect x={x0 + 10} y="126" width="18" height="8" rx="2" fill="#1B3A72" stroke="#6E9BE0" strokeWidth="1.2" />
      <rect x={x1 - 28} y="126" width="18" height="8" rx="2" fill="#1B3A72" stroke="#6E9BE0" strokeWidth="1.2" />
      {/* 光轴 */}
      <line x1="26" y1="74" x2="302" y2="74" stroke="rgba(125,181,255,.3)" strokeDasharray="3 4" />
      {/* 光源滑块 */}
      <g>
        <rect x={srcX - 12} y="108" width="24" height="10" rx="3" fill="#2F5FA8" stroke="#9CC5FF" strokeWidth="1.4" />
        <rect x={srcX - 3} y="80" width="6" height="30" rx="2" fill="#9CC5FF" />
        <rect x={srcX - 13} y="54" width="26" height="28" rx="6" fill="#FFC46B" stroke="#FFE9BE" strokeWidth="2" />
        <circle cx={srcX} cy="68" r="6" fill="#FFF3D0" />
        <line x1={srcX} y1="54" x2={srcX} y2="46" stroke="#FFE9BE" strokeWidth="2" />
      </g>
      {/* 凸透镜滑块 */}
      <g>
        <rect x={lensX - 12} y="108" width="24" height="10" rx="3" fill="#2F5FA8" stroke="#9CC5FF" strokeWidth="1.4" />
        <rect x={lensX - 3} y="84" width="6" height="26" rx="2" fill="#9CC5FF" />
        <path d={`M${lensX} 40 Q${lensX + 12} 74 ${lensX} 108 Q${lensX - 12} 74 ${lensX} 40 Z`} fill="rgba(90,216,245,.18)" stroke={C.glassLine} strokeWidth="2.2" />
      </g>
      {/* 光屏滑块 */}
      <g>
        <rect x={screenX - 12} y="108" width="24" height="10" rx="3" fill="#2F5FA8" stroke="#9CC5FF" strokeWidth="1.4" />
        <rect x={screenX - 3} y="96" width="6" height="14" rx="2" fill="#9CC5FF" />
        <rect x={screenX - 16} y="42" width="32" height="56" rx="3" fill="#EAF2FF" stroke="#B7D4FF" strokeWidth="2" />
      </g>
      {/* 光路 */}
      <line x1={srcX} y1="60" x2={lensX} y2="60" stroke={C.amber} strokeWidth="1.8" className="sim-dash-flow" />
      <line x1={lensX} y1="60" x2={screenX} y2="80" stroke={C.amber} strokeWidth="1.8" className="sim-dash-flow" />
      <line x1={srcX} y1="60" x2={lensX} y2="88" stroke={C.red} strokeWidth="1.5" opacity=".85" />
      <line x1={lensX} y1="88" x2={screenX} y2="88" stroke={C.red} strokeWidth="1.5" opacity=".85" className="sim-dash-flow" />
      {/* 物距标注 */}
      <line x1={srcX} y1="138" x2={lensX} y2="138" stroke="rgba(143,174,224,.7)" strokeWidth="1.2" />
      <text x={(srcX + lensX) / 2} y="148" fontSize="9" fill={C.dim} textAnchor="middle">u = {fmt(v.a, 0)} cm</text>
      <text x="160" y="22" fontSize="10" fill={C.dim} textAnchor="middle">光具座 · 轨道 {fmt(v.b, 0)} cm</text>
    </g>
  );
}

function OpticsScreen({ v, out }) {
  const axisY = 74;
  const lensX = 122;
  const srcX = Math.max(40, lensX - (8 + v.a * 1.0));
  const screenX = Math.min(270, lensX + 26 + (v.b / 90) * 112);
  const vi = out?.vi;
  const sharp = Math.max(0, Math.min(1, out?.sharp ?? 0.2));
  const f = 10;
  const hObj = 26;
  const real = Number.isFinite(vi) && vi > 0;
  const mag = real ? Math.min(1.6, Math.abs(vi / Math.max(v.a, 1))) : 0;
  const imgH = Math.max(4, hObj * mag);
  return (
    <g>
      <line x1="34" y1="132" x2="300" y2="132" stroke="rgba(125,181,255,.35)" strokeWidth="2" />
      <line x1="22" y1={axisY} x2="306" y2={axisY} stroke="rgba(125,181,255,.25)" strokeDasharray="3 4" />
      {/* 物体 */}
      <line x1={srcX} y1={axisY} x2={srcX} y2={axisY - hObj} stroke={C.green} strokeWidth="2.6" strokeLinecap="round" />
      <polygon points={`${srcX},${axisY - hObj - 7} ${srcX - 4},${axisY - hObj + 2} ${srcX + 4},${axisY - hObj + 2}`} fill={C.green} />
      {/* 凸透镜 */}
      <rect x={lensX - 9} y="126" width="18" height="8" rx="3" fill="#2F5FA8" stroke="#9CC5FF" strokeWidth="1.2" />
      <rect x={lensX - 2.5} y="102" width="5" height="28" rx="2" fill="#9CC5FF" />
      <path d={`M${lensX} 34 Q${lensX + 12} ${axisY} ${lensX} 114 Q${lensX - 12} ${axisY} ${lensX} 34 Z`} fill="rgba(90,216,245,.16)" stroke={C.glassLine} strokeWidth="2.2" />
      {/* 光屏 */}
      <g>
        <rect x={screenX - 14} y="30" width="28" height="94" rx="3" fill="#EEF4FF" stroke="#B7D4FF" strokeWidth="2" />
        <rect x={screenX - 2} y="124" width="4" height="10" fill="#9CC5FF" />
        {real ? (
          <g opacity={0.18 + sharp * 0.82}>
            <line x1={screenX} y1={axisY} x2={screenX} y2={axisY + imgH} stroke={C.cyan} strokeWidth="3" strokeLinecap="round" />
            <circle cx={screenX} cy={axisY + imgH} r={2.6 + sharp * 2} fill={C.cyan} />
          </g>
        ) : (
          <text x={screenX} y={axisY} fontSize="9" fill="#27508F" textAnchor="middle">无像</text>
        )}
      </g>
      {/* 光路 */}
      <line x1={srcX} y1={axisY - hObj} x2={lensX} y2={axisY - hObj} stroke={C.amber} strokeWidth="1.6" className="sim-dash-flow" />
      {real ? (
        <>
          <line x1={lensX} y1={axisY - hObj} x2={screenX} y2={axisY + imgH} stroke={C.amber} strokeWidth="1.6" opacity=".9" />
          <line x1={srcX} y1={axisY - hObj} x2={lensX} y2={axisY} stroke={C.red} strokeWidth="1.3" opacity=".8" />
          <line x1={lensX} y1={axisY} x2={screenX} y2={axisY + imgH} stroke={C.red} strokeWidth="1.3" opacity=".8" />
        </>
      ) : (
        <line x1={srcX} y1={axisY - hObj} x2={screenX} y2={axisY - hObj + 8} stroke={C.amber} strokeWidth="1.4" opacity=".7" />
      )}
      <line x1={srcX} y1="144" x2={lensX} y2="144" stroke="rgba(143,174,224,.6)" strokeWidth="1.1" />
      <text x={(srcX + lensX) / 2} y="151" fontSize="8.5" fill={C.dim} textAnchor="middle">u={fmt(v.a, 0)}</text>
      <line x1={lensX} y1="144" x2={screenX} y2="144" stroke="rgba(143,174,224,.6)" strokeWidth="1.1" />
      <text x={(lensX + screenX) / 2} y="151" fontSize="8.5" fill={C.dim} textAnchor="middle">v={fmt(v.b, 0)}</text>
      <text x="160" y="15" fontSize="10" fill={C.dim} textAnchor="middle">
        理论像距 {real ? `${fmt(vi, 1)} cm` : '∞'} · 清晰度 {fmt(sharp * 100, 0)}%
      </text>
    </g>
  );
}

function OpticsSource({ v, out }) {
  const bright = Math.max(0, Math.min(1, v.a / 100));
  const color = v.b < 3300 ? '#FFB46B' : v.b < 5300 ? '#FFF1D6' : '#CFE8FF';
  return (
    <g>
      {/* 底座与立杆 */}
      <rect x="116" y="132" width="88" height="10" rx="4" fill="#2F5FA8" stroke="#9CC5FF" strokeWidth="1.6" />
      <rect x="156" y="104" width="8" height="30" rx="3" fill="#4F79BD" />
      {/* 灯头 */}
      <rect x="118" y="58" width="84" height="50" rx="12" fill="#17376F" stroke={C.glassLine} strokeWidth="2.2" />
      {Array.from({ length: 5 }).map((_, i) => <line key={i} x1="128" y1={68 + i * 7} x2="150" y2={68 + i * 7} stroke="rgba(156,197,255,.35)" strokeWidth="2" strokeLinecap="round" />)}
      <circle cx="176" cy="83" r={16 + bright * 5} fill={color} opacity={0.14 + bright * 0.2} />
      <circle cx="176" cy="83" r="12" fill={color} opacity={0.55 + bright * 0.45} />
      <circle cx="176" cy="83" r="5" fill="#FFFFFF" opacity={0.65 + bright * 0.35} />
      {/* 发出的光 */}
      {[-38, -18, 0, 18, 38].map((ang, i) => {
        const rad = (ang * Math.PI) / 180;
        return (
          <line key={i} x1={194 + Math.cos(rad) * 8} y1={83 + Math.sin(rad) * 8} x2={194 + Math.cos(rad) * (40 + bright * 28)} y2={83 + Math.sin(rad) * (40 + bright * 28)} stroke={color} strokeWidth="2" strokeLinecap="round" opacity={0.2 + bright * 0.7}>
            <animate attributeName="opacity" values={`${0.15 + bright * 0.45};${0.35 + bright * 0.6};${0.15 + bright * 0.45}`} dur={`${1.2 + i * 0.15}s`} repeatCount="indefinite" />
          </line>
        );
      })}
      <text x="160" y="24" fontSize="11" fontWeight="700" fill={C.dim} textAnchor="middle">{out?.label || '光源'} · {v.b} K</text>
    </g>
  );
}

function LaserPointer({ v, out }) {
  const lambda = v.a;
  const color = lambda < 440 ? '#9B7BFF' : lambda < 490 ? '#4C8DFF' : lambda < 510 ? '#4CE0E0' : lambda < 560 ? '#6FE08F' : lambda < 600 ? '#FFE066' : lambda < 640 ? '#FF9F4A' : '#FF6B6B';
  const w = 2 + v.b * 0.5;
  return (
    <g>
      {/* 激光笔笔身 */}
      <rect x="42" y="70" width="118" height="26" rx="9" fill="#1B3A72" stroke={C.glassLine} strokeWidth="2.2" />
      <rect x="50" y="74" width="94" height="5" rx="2.5" fill="#fff" opacity=".12" />
      {[62, 72, 82, 92].map((x) => <line key={x} x1={x} y1="78" x2={x} y2="88" stroke="rgba(156,197,255,.35)" strokeWidth="2" strokeLinecap="round" />)}
      <rect x="108" y="65" width="24" height="7" rx="3.5" fill={color} opacity=".9" />
      <polygon points="160,74 178,79 178,87 160,92" fill="#2F5FA8" stroke={C.glassLine} strokeWidth="1.8" />
      <rect x="176" y="80" width="8" height="6" rx="2" fill={color} />
      {/* 激光束 */}
      <line x1="184" y1="83" x2="300" y2="83" stroke={color} strokeWidth={w + 4} opacity=".18" strokeLinecap="round" />
      <line x1="184" y1="83" x2="300" y2="83" stroke={color} strokeWidth={w} strokeLinecap="round" />
      <circle cx="298" cy="83" r={4 + v.b * 0.9} fill={color} opacity=".28" />
      <circle cx="298" cy="83" r={2 + v.b * 0.4} fill="#FFFFFF" opacity=".9" />
      {/* 标注 */}
      <text x="160" y="34" fontSize="11" fontWeight="700" fill={C.dim} textAnchor="middle">λ = {lambda} nm · {fmt(v.b, 1)} mW</text>
      <text x="248" y="106" fontSize="9" fill={C.dim} textAnchor="middle">E = {fmt(out?.E ?? 1240 / lambda, 2)} eV</text>
      <rect x="160" y="128" width="120" height="3" rx="1.5" fill="rgba(125,181,255,.18)" />
      <rect x="160" y="128" width={((lambda - 400) / 300) * 120} height="3" rx="1.5" fill={color} />
      <text x="160" y="144" fontSize="8.5" fill={C.dim} textAnchor="end">400</text>
      <text x="280" y="144" fontSize="8.5" fill={C.dim} textAnchor="start">700 nm</text>
    </g>
  );
}

export function OpticsSim({ variant, v, out }) {
  if (variant === 'prism') return <PrismSvg v={v} />;
  if (variant === 'grating') return <GratingSvg v={v} />;
  if (variant === 'polar') return <PolarSvg v={v} />;
  if (variant === 'bench') return <OpticsBench v={v} />;
  if (variant === 'screen') return <OpticsScreen v={v} out={out} />;
  if (variant === 'source') return <OpticsSource v={v} out={out} />;
  if (variant === 'laser') return <LaserPointer v={v} out={out} />;
  return <LensSvg variant={variant} v={v} out={out} />;
}

/* ---------------------------- 振动与摆动 ---------------------------- */
export function OscillatorSim({ variant, v, out }) {
  const T = out.T || 1.5;
  if (variant === 'spring') {
    const topY = 20;
    const len = 62;
    const pts = [];
    for (let i = 0; i <= 12; i += 1) {
      const y = topY + (len * i) / 12;
      const x = 160 + (i === 0 || i === 12 ? 0 : (i % 2 === 0 ? -1 : 1) * 15);
      pts.push(`${i === 0 ? 'M' : 'L'}${x} ${y}`);
    }
    const dur = Math.max(0.45, Math.min(3, T * 0.55));
    return (
      <g>
        <rect x="124" y="9" width="72" height="8" rx="3" fill="#4F79BD" />
        <line x1="212" y1={topY + len + 14} x2="262" y2={topY + len + 14} stroke="rgba(125,181,255,.35)" strokeDasharray="3 4" />
        <g>
          <path d={pts.join(' ')} fill="none" stroke="#9CC5FF" strokeWidth="2.6" strokeLinejoin="round" />
          <rect x="136" y={topY + len} width="48" height="30" rx="8" fill="#1F4E96" stroke={C.glassLine} strokeWidth="2" />
          <text x="160" y={topY + len + 20} fontSize="13" fontWeight="700" fill="#EAF3FF" textAnchor="middle">{fmt(v.a, 1)}kg</text>
          {v.on && <animateTransform attributeName="transform" type="translate" values="0 0;0 22;0 0;0 -10;0 0" dur={`${dur}s`} repeatCount="indefinite" />}
        </g>
      </g>
    );
  }
  const len = Math.max(44, Math.min(102, 30 + v.a * 46));
  const dur = Math.max(0.7, Math.min(3.4, T * 0.72));
  return (
    <g>
      <rect x="122" y="9" width="76" height="8" rx="3" fill="#4F79BD" />
      <line x1="66" y1="18" x2="254" y2="18" stroke="rgba(125,181,255,.25)" strokeDasharray="3 4" />
      <g>
        <line x1="160" y1="18" x2="160" y2={18 + len} stroke="#9CC5FF" strokeWidth="2" />
        <circle cx="160" cy={18 + len} r="11" fill={C.amber} stroke="#FFE3B0" strokeWidth="1.5" />
        {v.on && <animateTransform attributeName="transform" type="rotate" values="-22 160 18;22 160 18;-22 160 18" dur={`${dur}s`} repeatCount="indefinite" />}
      </g>
    </g>
  );
}

/* ---------------------------- 实验桌（力学平台） ---------------------------- */
export function TableSim({ v }) {
  const g = tableGeometry(v || {});
  const cx = 160;
  const inks = [g.leftLegX, g.rightLegX];
  return (
    <g>
      {/* 桌下阴影 */}
      <ellipse cx={cx} cy="142" rx={Math.min(150, g.topW * 0.62)} ry="5" fill="#04122C" opacity=".6" />
      {/* 桌腿 */}
      {inks.map((lx) => (
        <g key={lx}>
          <rect x={lx} y={g.legTop} width={g.legW} height={g.legBottom - g.legTop} rx="3" fill="#1B3A72" stroke="#7FA8E8" strokeWidth="1.8" />
          <line x1={lx + 4} y1={g.legTop + 7} x2={lx + 4} y2={g.legBottom - 10} stroke="#FFFFFF" strokeWidth="1.4" opacity=".16" />
          <rect x={lx - 3} y={g.legBottom - 5} width={g.legW + 6} height="5" rx="2.5" fill="#0E2550" stroke="#6E9BE0" strokeWidth="1.2" />
        </g>
      ))}
      {/* 横撑 */}
      <rect x={g.leftLegX + g.legW} y={g.legBottom - 25} width={Math.max(8, g.rightLegX - (g.leftLegX + g.legW))} height="7" rx="3" fill="#173566" stroke="#6E9BE0" strokeWidth="1.4" />
      {/* 桌面 */}
      <rect x={g.topX} y={g.topY} width={g.topW} height={g.topH} rx="4" fill="#3967AC" stroke="#B7D4FF" strokeWidth="2.2" />
      <rect x={g.topX + 4} y={g.topY + 2.4} width={g.topW - 8} height="3.4" rx="1.7" fill="#FFFFFF" opacity=".24" />
      <line x1={g.topX + 2} y1={g.topY + g.topH + 3.5} x2={g.topX + g.topW - 2} y2={g.topY + g.topH + 3.5} stroke="rgba(4,14,34,.65)" strokeWidth="2.6" strokeLinecap="round" />
      {/* 桌面防滑刻线 */}
      {Array.from({ length: 9 }).map((_, i) => {
        const x = g.topX + 14 + i * ((g.topW - 28) / 8);
        return <line key={i} x1={x} y1={g.topY + 5} x2={x} y2={g.topY + g.topH - 2.5} stroke="rgba(255,255,255,.18)" strokeWidth="1.2" />;
      })}
    </g>
  );
}

/* ---------------------------- 斜面小车 ---------------------------- */
export function InclineSim({ v, out, link }) {
  const theta = (v.a * Math.PI) / 180;
  const baseY = 132;
  const x0 = 24;
  const x1 = 298;
  const run = x1 - x0;
  const rise = Math.min(102, Math.max(22, Math.tan(theta) * run));
  const total = Math.hypot(run, rise);
  const dirX = run / total;
  const dirY = -rise / total;
  const rider = link?.rider || null;

  // 与其它器材联动（桌面上的「小车」被放上本斜面）：显示一辆高亮小车沿斜面下滑一次
  if (rider) {
    const startDist = total * 0.9;
    const sx = x0 + dirX * startDist;
    const sy = baseY + dirY * startDist;
    const travel = total * 0.76;
    const dx = -dirX * travel;
    const dy = -dirY * travel;
    const slide = rider.moving && v.on;
    return (
      <g>
        <polygon points={`${x0},${baseY} ${x1},${baseY} ${x1},${baseY - rise}`} fill="rgba(125,181,255,.13)" stroke={C.blue} strokeWidth="2" strokeLinejoin="round" />
        <line x1="14" y1={baseY} x2="306" y2={baseY} stroke="rgba(125,181,255,.35)" strokeWidth="2" />
        <g key={rider.key}>
          <g transform={`translate(${sx} ${sy}) rotate(${-v.a})`}>
            <rect x="-18" y="-25" width="36" height="23" rx="5" fill="#FFC46B" stroke="#FFE9BE" strokeWidth="2" />
            <rect x="-11" y="-20" width="10" height="8" rx="2" fill="rgba(8,24,56,.55)" />
            <circle cx="-9" cy="-2" r="4.2" fill={C.ink} stroke="#FFE9BE" strokeWidth="1.5" />
            <circle cx="9" cy="-2" r="4.2" fill={C.ink} stroke="#FFE9BE" strokeWidth="1.5" />
          </g>
          {slide && (
            <animateTransform
              attributeName="transform"
              type="translate"
              values={`0 0;${dx.toFixed(1)} ${dy.toFixed(1)}`}
              dur={`${Math.max(0.4, rider.duration || out.T || 1)}s`}
              repeatCount="1"
              fill="freeze"
            />
          )}
        </g>
        {slide && (
          <line x1={sx + 4} y1={sy - 34} x2={sx + 4 + dx * 0.22} y2={sy - 34 + dy * 0.22} stroke={C.cyan} strokeWidth="2" strokeLinecap="round" opacity=".85" />
        )}
        {!slide && <text x="160" y="148" fontSize="10" fill={C.dim} textAnchor="middle">{v.on ? '摩擦力足够大，小车静止在斜面上' : '斜面释放开关已关闭'}</text>}
      </g>
    );
  }

  // 单独摆放的斜面只画斜面本体（倾角弧 + 角度标注 + 地面摩擦纹），不内置小车；
  // 只有把「小车」拖到斜面上时，才在上方显示高亮小车并演示下滑。
  const arc = 34;
  const labelR = 45;
  return (
    <g>
      <polygon points={`${x0},${baseY} ${x1},${baseY} ${x1},${baseY - rise}`} fill="rgba(125,181,255,.13)" stroke={C.blue} strokeWidth="2" strokeLinejoin="round" />
      <line x1="14" y1={baseY} x2="306" y2={baseY} stroke="rgba(125,181,255,.35)" strokeWidth="2" />
      {/* 斜面表面高光 */}
      <line x1={x0} y1={baseY} x2={x1} y2={baseY - rise} stroke="rgba(255,255,255,.26)" strokeWidth="1.5" />
      {/* 地面摩擦纹 */}
      {Array.from({ length: 12 }).map((_, i) => (
        <line key={i} x1={26 + i * 24} y1={baseY + 5} x2={18 + i * 24} y2={baseY + 12} stroke="rgba(143,174,224,.32)" strokeWidth="1.4" strokeLinecap="round" />
      ))}
      {/* 倾角弧与度数 */}
      <path d={`M${x0 + arc} ${baseY} A${arc} ${arc} 0 0 0 ${x0 + Math.cos(theta) * arc} ${baseY - Math.sin(theta) * arc}`} fill="none" stroke={C.cyan} strokeWidth="1.8" opacity=".85" />
      <text x={x0 + Math.cos(theta / 2) * labelR} y={baseY - Math.sin(theta / 2) * labelR + 3} fontSize="10.5" fontWeight="700" fill={C.cyan}>{v.a}°</text>
    </g>
  );
}

/* ---------------------------- 长度测量 ---------------------------- */
export function MeasureSim({ variant, v }) {
  if (variant === 'caliper') {
    const pxPerMm = 3.3;
    const x0 = 58;
    const objW = v.a * pxPerMm;
    return (
      <g>
        <rect x={x0 - 14} y="44" width={objW + 28} height="26" rx="4" fill="rgba(255,196,107,.28)" stroke={C.amber} strokeWidth="1.6" />
        <rect x="40" y="86" width="236" height="22" rx="4" fill="#143463" stroke="#6E9BE0" strokeWidth="1.5" />
        {Array.from({ length: 31 }).map((_, i) => {
          const x = 52 + i * 7.2;
          return <line key={i} x1={x} y1="86" x2={x} y2={i % 5 === 0 ? 96 : 92} stroke="#9CC5FF" strokeWidth={i % 5 === 0 ? 1.4 : 1} />;
        })}
        <rect x={x0 - 8} y="30" width="10" height="82" rx="3" fill="#4F79BD" stroke={C.glassLine} strokeWidth="1.4" />
        <rect x={x0 + objW - 2} y="30" width="10" height="96" rx="3" fill="#4F79BD" stroke={C.glassLine} strokeWidth="1.4" />
        <rect x={x0 - 8} y="100" width={objW + 16} height="16" rx="3" fill="#1D4285" stroke={C.glassLine} strokeWidth="1.2" />
        {Array.from({ length: 11 }).map((_, i) => (
          <line key={i} x1={x0 + (objW * i) / 10} y1="100" x2={x0 + (objW * i) / 10} y2="108" stroke="#BFD9FF" strokeWidth="1" />
        ))}
      </g>
    );
  }
  if (variant === 'micrometer') {
    const gap = 10 + v.a * 15;
    const rot = (v.a / 10) * 320;
    return (
      <g>
        <path d="M52 28 H118 V54 H78 V98 H118 V124 H52 Z" fill="#1D4285" stroke={C.glassLine} strokeWidth="2" strokeLinejoin="round" />
        <rect x="118" y="64" width={gap} height="22" rx="2" fill="rgba(255,196,107,.35)" stroke={C.amber} strokeWidth="1.6" />
        <rect x={118 + gap} y="60" width="66" height="30" rx="4" fill="#143463" stroke="#6E9BE0" strokeWidth="1.5" />
        {Array.from({ length: 9 }).map((_, i) => <line key={i} x1={188 + i * 6} y1="60" x2={188 + i * 6} y2="68" stroke="#9CC5FF" strokeWidth="1.2" />)}
        <g transform={`rotate(${rot} 208 75)`}>
          <rect x="190" y="48" width="36" height="54" rx="6" fill="#1F4E96" stroke={C.glassLine} strokeWidth="1.6" />
          <line x1="190" y1="75" x2="226" y2="75" stroke="#BFD9FF" strokeWidth="1.4" />
        </g>
        <rect x="248" y="58" width="22" height="34" rx="8" fill="#2F5FA8" stroke={C.glassLine} strokeWidth="1.6" />
      </g>
    );
  }
  const pxPerMm = 2.2;
  return (
    <g>
      <rect x="30" y="36" width={v.a * pxPerMm} height="30" rx="3" fill="rgba(255,196,107,.28)" stroke={C.amber} strokeWidth="1.6" />
      <rect x="30" y="88" width="236" height="24" rx="3" fill="#143463" stroke="#6E9BE0" strokeWidth="1.5" />
      {Array.from({ length: 48 }).map((_, i) => {
        const x = 34 + i * 4.4;
        const len = i % 10 === 0 ? 14 : i % 5 === 0 ? 10 : 6;
        return <line key={i} x1={x} y1="88" x2={x} y2={88 + len} stroke="#9CC5FF" strokeWidth={i % 10 === 0 ? 1.5 : 1} />;
      })}
      {Array.from({ length: 5 }).map((_, i) => (
        <text key={i} x={34 + i * 44} y="124" fontSize="9" fill="#9FBEF0" textAnchor="middle">{i}</text>
      ))}
      <line x1={30 + v.a * pxPerMm} y1="30" x2={30 + v.a * pxPerMm} y2="84" stroke={C.cyan} strokeWidth="1.6" strokeDasharray="3 3" />
    </g>
  );
}

/* ---------------------------- 称量与测力 ---------------------------- */
export function ScaleSim({ variant, v, out }) {
  if (variant === 'pan') {
    const ang = (Math.max(-1, Math.min(1, out.diff / 40)) * 7 * Math.PI) / 180;
    const half = 84;
    const lx = 160 - Math.cos(ang) * half;
    const ly = 56 + Math.sin(ang) * half;
    const rx = 160 + Math.cos(ang) * half;
    const ry = 56 - Math.sin(ang) * half;
    return (
      <g>
        <rect x="150" y="56" width="20" height="78" rx="4" fill="#2F5FA8" />
        <rect x="112" y="130" width="96" height="10" rx="4" fill="#1D4285" stroke={C.glassLine} strokeWidth="1.4" />
        <line x1={lx} y1={ly} x2={rx} y2={ry} stroke="#BFD9FF" strokeWidth="3" strokeLinecap="round" />
        <circle cx="160" cy="56" r="6" fill={C.cyan} />
        {[{ x: lx, y: ly }, { x: rx, y: ry }].map((p, idx) => (
          <g key={idx}>
            <line x1={p.x} y1={p.y} x2={p.x - 20} y2={p.y + 34} stroke="#8FAEE0" strokeWidth="1.4" />
            <line x1={p.x} y1={p.y} x2={p.x + 20} y2={p.y + 34} stroke="#8FAEE0" strokeWidth="1.4" />
            <path d={`M${p.x - 28} ${p.y + 34} h56 a28 10 0 0 1 -56 0 z`} fill="#1F4E96" stroke={C.glassLine} strokeWidth="1.6" />
            {idx === 0 ? (
              <rect x={p.x - 13} y={p.y + 14} width="26" height="20" rx="3" fill="rgba(255,196,107,.55)" stroke={C.amber} strokeWidth="1.4" />
            ) : (
              <>
                <rect x={p.x - 15} y={p.y + 22} width="18" height="12" rx="2" fill="#7DB5FF" />
                <rect x={p.x + 4} y={p.y + 24} width="12" height="10" rx="2" fill="#5AD8F5" />
                <rect x={p.x - 6} y={p.y + 12} width="14" height="10" rx="2" fill="#B79CFF" />
              </>
            )}
          </g>
        ))}
      </g>
    );
  }
  if (variant === 'digital') {
    const shown = Number.isFinite(out.reading) ? out.reading.toFixed(3) : '0.000';
    return (
      <g>
        <rect x="74" y="98" width="172" height="42" rx="10" fill="#143463" stroke={C.glassLine} strokeWidth="1.8" />
        <rect x="104" y="88" width="112" height="10" rx="4" fill="#4F79BD" stroke={C.glassLine} strokeWidth="1.4" />
        <rect x={126} y={88 - Math.min(30, 8 + v.a * 0.12)} width={68} height={Math.min(30, 8 + v.a * 0.12)} rx="4" fill="rgba(255,196,107,.4)" stroke={C.amber} strokeWidth="1.4" />
        <rect x="88" y="106" width="144" height="26" rx="5" fill={C.deep} stroke="rgba(95,224,174,.5)" strokeWidth="1.2" />
        <text x="206" y="124" fontSize="17" fontWeight="700" fill="#7CF0C8" textAnchor="end" fontFamily="ui-monospace, Consolas, monospace">{shown} g</text>
        <circle cx="84" cy="119" r="3" fill={C.amber} />
      </g>
    );
  }
  if (variant === 'weights') {
    const count = Math.max(1, Math.round(v.b));
    const cylW = 26 + Math.min(10, (v.a / 200) * 10);
    const cylH = 16 + Math.min(6, (v.a / 200) * 6);
    return (
      <g>
        {/* 砝码盒底座 */}
        <rect x="88" y="118" width="144" height="16" rx="5" fill="#143463" stroke="#9CC5FF" strokeWidth="1.6" />
        <rect x="94" y="122" width="132" height="3" rx="1.5" fill="#fff" opacity=".14" />
        {/* 叠放的圆柱砝码 */}
        {Array.from({ length: count }).map((_, i) => {
          const y = 118 - (i + 1) * (cylH + 2);
          return (
            <g key={i}>
              <rect x={160 - cylW} y={y} width={cylW * 2} height={cylH} rx="4" fill="#B9C8DE" stroke="#EDF4FF" strokeWidth="1.6" opacity={0.94} />
              <ellipse cx="160" cy={y + 1} rx={cylW} ry="4.6" fill="#DCE8FA" stroke="#EDF4FF" strokeWidth="1.4" />
              <rect x={160 - cylW + 3} y={y + 3} width="5" height={cylH - 6} rx="2.5" fill="#fff" opacity=".35" />
            </g>
          );
        })}
        {/* 顶钮 */}
        <rect x="153" y={118 - count * (cylH + 2) - 8} width="14" height="10" rx="3" fill="#8FAEE0" stroke="#EDF4FF" strokeWidth="1.4" />
        <text x="160" y="24" fontSize="11" fontWeight="700" fill="#DCEBFF" textAnchor="middle">{fmt(v.a, 0)} g × {count}</text>
        <text x="160" y="146" fontSize="10" fill={C.dim} textAnchor="middle">总质量 {fmt(v.a * count, 0)} g · G = {fmt((v.a * count / 1000) * 9.8, 2)} N</text>
      </g>
    );
  }
  if (variant === 'springscale') {
    const F = Math.max(0, v.a);
    const k = Math.max(1, v.b);
    const xPx = Math.min(46, (F / k) * 100 * 5.2);
    const pointerY = 52 + xPx;
    return (
      <g>
        {/* 提环与外壳 */}
        <circle cx="160" cy="14" r="8" fill="none" stroke="#9CC5FF" strokeWidth="3" />
        <rect x="133" y="22" width="54" height="114" rx="10" fill="rgba(125,181,255,.08)" stroke={C.glassLine} strokeWidth="2.2" />
        <rect x="140" y="30" width="40" height="98" rx="6" fill="#0E2650" stroke="rgba(125,181,255,.25)" strokeWidth="1.2" />
        {/* 刻度 */}
        {Array.from({ length: 11 }).map((_, i) => (
          <g key={i}>
            <line x1="140" y1={48 + i * 7.6} x2={i % 5 === 0 ? 152 : 147} y2={48 + i * 7.6} stroke="#9CC5FF" strokeWidth={i % 5 === 0 ? 1.4 : 1} />
            {i % 5 === 0 && <text x="155" y={50 + i * 7.6} fontSize="8" fill={C.text}>{Math.round((k * i) / 10)}</text>}
          </g>
        ))}
        {/* 弹簧与指针 */}
        <path d={`M160 32 ${Array.from({ length: 8 }).map((_, i) => `L${160 + (i % 2 ? 8 : -8)} ${36 + i * 3}`).join(' ')}`} fill="none" stroke="#9CC5FF" strokeWidth="2" opacity=".7" />
        <line x1="140" y1={pointerY} x2="180" y2={pointerY} stroke="#FF6B6B" strokeWidth="2.6" strokeLinecap="round" />
        <circle cx="180" cy={pointerY} r="3.4" fill="#FF6B6B" />
        {/* 挂钩 */}
        <line x1="160" y1="136" x2="160" y2="144" stroke="#9CC5FF" strokeWidth="2.4" />
        <path d="M160 144 q0 8 -7 8 q-5 0 -5 -5" fill="none" stroke="#BFD9FF" strokeWidth="2.4" strokeLinecap="round" />
        <text x="212" y="52" fontSize="11" fontWeight="700" fill={C.dim}>F = {fmt(F, 1)} N</text>
        <text x="212" y="70" fontSize="10" fill="rgba(143,174,224,.8)">x = {fmt((F / k) * 100, 2)} cm</text>
      </g>
    );
  }
  if (variant === 'forcer') {
    const U = v.on ? out.U || 0 : 0;
    const N = v.a;
    return (
      <g>
        {/* 传感器主体 */}
        <rect x="88" y="44" width="124" height="70" rx="10" fill="#17376F" stroke={C.glassLine} strokeWidth="2.2" />
        <rect x="96" y="52" width="78" height="32" rx="4" fill="#04122C" stroke="rgba(95,224,174,.4)" strokeWidth="1.2" />
        <text x="135" y="73" fontSize="15" fontWeight="700" fill={v.on ? '#7CF0C8' : C.dim} textAnchor="middle" fontFamily="ui-monospace, Consolas, monospace">{fmt(N, 1)} N</text>
        <circle cx="196" cy="60" r="4" fill={v.on ? C.green : '#51678F'} />
        <circle cx="196" cy="76" r="4" fill="#2F5FA8" />
        {/* 测力钩与弹性元件 */}
        <rect x="108" y="114" width="10" height="11" rx="2" fill="#4F79BD" />
        <path d="M113 125 q0 11 -9 11 q-6 0 -6 -6" fill="none" stroke="#DCEBFF" strokeWidth="2.8" strokeLinecap="round" />
        <path d="M126 114 L126 132 L182 132 L182 114" fill="none" stroke="#9CC5FF" strokeWidth="2" opacity=".65" />
        {/* 输出电缆 */}
        <path d="M212 68 Q250 68 252 100 T280 120" fill="none" stroke="#E8D7B0" strokeWidth="2.4" />
        <rect x="270" y="112" width="24" height="14" rx="3" fill="#2F5FA8" stroke="#9CC5FF" strokeWidth="1.4" />
        <text x="150" y="148" fontSize="9" fill={C.dim} textAnchor="middle">输出电压 {fmt(U, 2)} V · 采样率 {fmt(v.b, 0)} Hz</text>
      </g>
    );
  }
  const len = 34 + Math.min(54, (Number.isFinite(out.x) ? out.x : 0) * 2.1);
  const pts = [];
  for (let i = 0; i <= 12; i += 1) {
    const y = 18 + ((len - 14) * i) / 12;
    const x = 120 + (i === 0 || i === 12 ? 0 : (i % 2 === 0 ? -1 : 1) * 13);
    pts.push(`${i === 0 ? 'M' : 'L'}${x} ${y}`);
  }
  const mass = Math.max(10, 18 + v.a * 0.05);
  return (
    <g>
      <rect x="92" y="8" width="56" height="7" rx="3" fill="#4F79BD" />
      <path d={pts.join(' ')} fill="none" stroke="#9CC5FF" strokeWidth="2.6" strokeLinejoin="round" />
      <line x1="120" y1={len + 2} x2="120" y2={len + 14} stroke="#9CC5FF" strokeWidth="2" />
      <rect x="102" y={len + 14} width="36" height={mass} rx="6" fill="#1F4E96" stroke={C.glassLine} strokeWidth="1.8" />
      <text x="120" y={len + 14 + mass / 2 + 4} fontSize="10" fontWeight="700" fill="#EAF3FF" textAnchor="middle">{fmt(v.a, 0)}g</text>
      <rect x="184" y="18" width="22" height="106" rx="5" fill="#143463" stroke="#6E9BE0" strokeWidth="1.4" />
      {Array.from({ length: 11 }).map((_, i) => (
        <line key={i} x1="184" y1={22 + i * 10} x2={i % 5 === 0 ? 198 : 193} y2={22 + i * 10} stroke="#9CC5FF" strokeWidth="1" />
      ))}
      <polygon points={`176,${len + 14} 184,${len + 9} 184,${len + 19}`} fill={C.cyan} />
    </g>
  );
}

/* ---------------------------- 热学 ---------------------------- */
export function ThermalSim({ variant, v, out, tag = '' }) {
  if (variant === 'flame') {
    const flameH = 12 + v.a * 0.42;
    const temp = Number.isFinite(out.temp) ? out.temp : 25;
    return (
      <g>
        <rect x="82" y="126" width="56" height="10" rx="4" fill="#2F5FA8" />
        <rect x="100" y="108" width="20" height="20" rx="4" fill="#4F79BD" />
        {v.on ? (
          <g>
            <path d={`M110 ${112 - flameH} C126 ${112 - flameH * 0.45} 122 106 110 108 C98 106 94 ${112 - flameH * 0.45} 110 ${112 - flameH} Z`} fill={C.amber} opacity=".9">
              <animate attributeName="opacity" values=".95;.65;.95" dur="0.9s" repeatCount="indefinite" />
            </path>
            <path d={`M110 ${108 - flameH * 0.55} C116 ${108 - flameH * 0.25} 114 106 110 108 C106 106 104 ${108 - flameH * 0.25} 110 ${108 - flameH * 0.55} Z`} fill="#FFF1C2" />
          </g>
        ) : null}
        <rect x="168" y="38" width="78" height="4" rx="2" fill="#4F79BD" />
        <path d="M176 42 V96 Q176 104 184 104 H230 Q238 104 238 96 V42" fill="rgba(125,181,255,.07)" stroke={C.glassLine} strokeWidth="2" />
        <path d="M179 64 H235 V96 Q235 101 230 101 H184 Q179 101 179 96 Z" fill={temp > 70 ? '#FF9A6B' : '#4FB6E8'} opacity=".7" />
        {temp > 70 && on_anim(v.on) && [0, 1, 2].map((i) => (
          <circle key={i} cx={192 + i * 15} cy="92" r={2.4 + i * 0.4} fill="#FFF" opacity=".7">
            <animate attributeName="cy" values="92;66" dur={`${1.4 + i * 0.3}s`} repeatCount="indefinite" />
            <animate attributeName="opacity" values=".8;0" dur={`${1.4 + i * 0.3}s`} repeatCount="indefinite" />
          </circle>
        ))}
        <rect x="46" y="114" width="44" height="18" rx="6" fill="#143463" stroke="#6E9BE0" strokeWidth="1.4" />
        <rect x="86" y="118" width="30" height="6" rx="3" fill="#4F79BD" />
      </g>
    );
  }
  if (variant === 'gas') {
    const pistonX = 52 + v.a * 1.82;
    const pFrac = Math.max(0.04, Math.min(1, (Number.isFinite(out.p) ? out.p : 0) / 260));
    const needle = -120 + pFrac * 240;
    return (
      <g>
        <rect x="40" y="56" width="198" height="46" rx="8" fill="rgba(125,181,255,.08)" stroke={C.glassLine} strokeWidth="2" />
        {Array.from({ length: 7 }).map((_, i) => (
          <circle key={i} cx={56 + ((i * 37) % Math.max(30, pistonX - 62))} cy={68 + ((i * 19) % 24)} r="2.6" fill={C.cyan} opacity=".85">
            <animate attributeName="cx" values={`${54 + ((i * 37) % 60)};${58 + ((i * 61) % 70)};${54 + ((i * 37) % 60)}`} dur={`${1.6 + (i % 3) * 0.4}s`} repeatCount="indefinite" />
          </circle>
        ))}
        <rect x={pistonX} y="58" width="10" height="42" rx="3" fill="#BFD9FF" />
        <rect x={pistonX + 10} y="72" width={238 - pistonX - 10} height="14" rx="4" fill="#4F79BD" />
        <rect x="40" y="102" width="60" height="8" rx="4" fill="#2F5FA8" />
        <circle cx="282" cy="80" r="22" fill="#0E2650" stroke={C.glassLine} strokeWidth="2" />
        <circle cx="282" cy="80" r="17" fill="none" stroke="rgba(125,181,255,.3)" strokeDasharray="2 3" />
        <line x1="282" y1="80" x2={282 + Math.sin((needle * Math.PI) / 180) * 15} y2={80 - Math.cos((needle * Math.PI) / 180) * 15} stroke={C.amber} strokeWidth="2.2" strokeLinecap="round" />
        <circle cx="282" cy="80" r="3" fill={C.amber} />
      </g>
    );
  }
  if (variant === 'calorimeter') {
    const temp = Number.isFinite(out.temp) ? out.temp : 25;
    const frac = Math.max(0.08, Math.min(1, (temp - 25) / 75));
    const hot = temp > 70;
    return (
      <g>
        {/* 绝热外套与杯盖 */}
        <rect x="100" y="66" width="120" height="70" rx="10" fill="#17376F" stroke={C.glassLine} strokeWidth="2.2" />
        <rect x="94" y="54" width="132" height="13" rx="5" fill="#4F79BD" stroke={C.glassLine} strokeWidth="1.8" />
        <rect x="110" y="69" width="100" height="4" rx="2" fill="#fff" opacity=".14" />
        {/* 内杯与液体 */}
        <rect x="108" y="78" width="104" height="52" rx="5" fill="rgba(125,181,255,.08)" stroke={C.glassLine} strokeWidth="1.6" />
        <rect x="110" y={130 - Math.min(48, frac * 44 + 10)} width="100" height={Math.min(48, frac * 44 + 10)} rx="4" fill={hot ? '#FF9A6B' : '#4FB6E8'} opacity=".7" />
        {/* 温度计 */}
        <rect x="194" y="26" width="12" height="80" rx="6" fill="rgba(125,181,255,.1)" stroke={C.glassLine} strokeWidth="1.8" />
        <rect x="198" y={98 - frac * 62} width="4" height={Math.max(8, 28 + frac * 62)} rx="2" fill="#FF6B5E" />
        <circle cx="200" cy="112" r="8" fill="#FF6B5E" stroke="#FFD0C6" strokeWidth="1.4" />
        {/* 搅拌器 */}
        <g>
          <line x1="130" y1="34" x2="130" y2="118" stroke="#BFD9FF" strokeWidth="2.4" strokeLinecap="round" />
          <ellipse cx="130" cy="122" rx="12" ry="5" fill="none" stroke="#BFD9FF" strokeWidth="2.2" />
          {v.on && <animateTransform attributeName="transform" type="translate" values="0 0;0 6;0 0" dur="1.4s" repeatCount="indefinite" />}
        </g>
        {/* 底部电加热丝 */}
        <path d="M116 136 q8 7 16 0 t16 0 t16 0 t16 0 t16 0" fill="none" stroke={v.on ? C.amber : '#51678F'} strokeWidth="3" strokeLinecap="round" opacity={v.on ? 0.95 : 0.5} />
        {hot && v.on && [0, 1, 2].map((i) => (
          <path key={i} d={`M${140 + i * 22} 52 q-6 -9 0 -16 q6 -7 0 -13`} fill="none" stroke="#BFD9FF" strokeWidth="2" strokeLinecap="round" opacity=".4">
            <animate attributeName="opacity" values=".08;.55;.08" dur={`${1.7 + i * 0.3}s`} repeatCount="indefinite" />
          </path>
        ))}
        <text x="160" y="22" fontSize="10" fill={C.dim} textAnchor="middle">量热器 · 水 {fmt(v.a, 0)} g</text>
      </g>
    );
  }
  if (variant === 'heater') {
    const on = v.on;
    return (
      <g>
        {/* 控制盒 */}
        <rect x="38" y="72" width="98" height="58" rx="9" fill="#17376F" stroke={C.glassLine} strokeWidth="2.2" />
        <rect x="44" y="76" width="86" height="5" rx="2.5" fill="#fff" opacity=".1" />
        <circle cx="68" cy="102" r="14" fill="#0E2650" stroke="#9CC5FF" strokeWidth="2" />
        <line x1="68" y1="102" x2={68 + Math.cos(((v.a / 1000) * 240 - 120) * Math.PI / 180) * 10} y2={102 + Math.sin(((v.a / 1000) * 240 - 120) * Math.PI / 180) * 10} stroke={C.amber} strokeWidth="2.4" strokeLinecap="round" />
        <text x="68" y="124" fontSize="8.5" fill={C.dim} textAnchor="middle">{fmt(v.a, 0)} W</text>
        <circle cx="112" cy="90" r="4.4" fill={on ? C.green : '#51678F'} />
        <circle cx="112" cy="106" r="4.4" fill="#2F5FA8" />
        {/* 电源线 */}
        <path d="M136 100 Q186 140 214 102" fill="none" stroke="#E8D7B0" strokeWidth="2.6" />
        {/* 电热管与提柄 */}
        <rect x="198" y="26" width="26" height="12" rx="5" fill="#4F79BD" stroke="#C7DEFF" strokeWidth="1.6" />
        <rect x="207" y="38" width="8" height="20" rx="4" fill="#9CC5FF" />
        <path d="M203 58 H219 L225 80 Q229 104 211 104 Q193 104 197 80 Z" fill="rgba(125,181,255,.1)" stroke={C.glassLine} strokeWidth="2" />
        {/* 发热电阻丝 */}
        <path d="M204 68 q8 6 14 0 t0 10 q-8 6 -14 0 t0 10 q8 6 14 0" fill="none" stroke={on ? '#FF7A5C' : '#51678F'} strokeWidth="3.2" strokeLinecap="round" />
        {on && <circle cx="211" cy="84" r="16" fill="#FF8B5C" opacity=".18">
          <animate attributeName="opacity" values=".1;.3;.1" dur="1.1s" repeatCount="indefinite" />
        </circle>}
        {/* 热辐射波纹 */}
        {on && [0, 1, 2].map((i) => (
          <path key={i} d={`M${236 + i * 10} ${70 - i * 5} q${8} ${14 + i * 4} 0 ${28 + i * 8}`} fill="none" stroke="#FFC08A" strokeWidth="2" strokeLinecap="round" opacity=".6">
            <animate attributeName="opacity" values=".15;.65;.15" dur={`${1.2 + i * 0.25}s`} repeatCount="indefinite" />
          </path>
        ))}
        <text x="160" y="148" fontSize="9" fill={C.dim} textAnchor="middle">{on ? '通电加热中 · 电能转化为内能' : '已断电'}</text>
      </g>
    );
  }
  // ---- 化学热学器具：按名称区分外形（温度计 / 坩埚 / 蒸发皿 / 水浴锅 / 石棉网 / 坩埚钳） ----
  const temp = Number.isFinite(v.a) ? v.a : 25;
  if (/坩埚钳/.test(tag)) {
    return <GlasswareGlyph tag={tag} variant="liquid" v={v} out={out} link={null} />;
  }
  if (/温度计/.test(tag)) {
    const frac = Math.max(0.04, Math.min(1, (temp + 20) / 140));
    const mercuryTop = 118 - frac * 90;
    return (
      <g>
        <rect x="147" y="16" width="26" height="116" rx="13" fill="rgba(125,181,255,.08)" stroke={C.glassLine} strokeWidth="2.2" />
        <rect x="155" y={mercuryTop} width="10" height={Math.max(8, 126 - mercuryTop)} rx="5" fill="#FF6B5E" />
        <circle cx="160" cy="130" r="13" fill="#FF6B5E" stroke="#FFD0C6" strokeWidth="1.8" />
        <circle cx="156" cy="126" r="3.4" fill="#fff" opacity=".25" />
        {[0, 1, 2, 3, 4, 5, 6].map((i) => (
          <line key={i} x1="173" y1={28 + i * 14} x2={i % 2 ? 181 : 188} y2={28 + i * 14} stroke="rgba(191,217,255,.6)" strokeWidth="1.4" strokeLinecap="round" />
        ))}
        {[-20, 0, 40, 80, 120].map((mark, i) => (
          <text key={mark} x="196" y={32 + i * 22} fontSize="8.5" fill={C.dim}>{mark}</text>
        ))}
        <text x="196" y="126" fontSize="9.5" fontWeight="800" fill={C.amber}>°C</text>
      </g>
    );
  }
  if (/坩埚/.test(tag)) {
    const glow = v.on ? Math.max(0, Math.min(1, (temp + 20) / 140)) : 0;
    return (
      <g>
        {v.on && <ellipse cx="160" cy="132" rx="48" ry="10" fill="#FF8B6B" opacity={0.12 + glow * 0.26} />}
        {/* 三脚架 + 泥三角 */}
        <path d="M100 122 H220 M112 122 L98 140 M208 122 L222 140 M160 122 V140" fill="none" stroke="#4F79BD" strokeWidth="4" strokeLinecap="round" />
        <path d="M130 122 H190" stroke="#C9D6EA" strokeWidth="4" strokeLinecap="round" />
        {/* 坩埚 + 坩埚盖 */}
        <path d="M124 76 H196 L187 118 Q185 126 176 126 H144 Q135 126 133 118 Z" fill="rgba(230,236,245,.16)" stroke={C.glassLine} strokeWidth="2.2" />
        <ellipse cx="160" cy="76" rx="36" ry="9" fill="rgba(230,236,245,.2)" stroke={C.glassLine} strokeWidth="2" />
        <ellipse cx="160" cy="79" rx="28" ry="6" fill={temp > 60 ? '#FFB070' : '#9AA9BF'} opacity=".68" />
        <g transform="rotate(-14 160 58)">
          <path d="M136 56 Q160 42 184 56 L188 64 H132 Z" fill="rgba(230,236,245,.2)" stroke={C.glassLine} strokeWidth="2" />
          <circle cx="160" cy="48" r="5" fill="rgba(230,236,245,.22)" stroke={C.glassLine} strokeWidth="1.4" />
        </g>
        {v.on && [0, 1, 2].map((i) => (
          <path key={i} d={`M${144 + i * 16} 68 q-5 -8 0 -15 q5 -7 0 -12`} fill="none" stroke="#BFD9FF" strokeWidth="2" strokeLinecap="round" opacity=".45">
            <animate attributeName="opacity" values=".1;.6;.1" dur={`${1.7 + i * 0.4}s`} repeatCount="indefinite" />
          </path>
        ))}
      </g>
    );
  }
  if (/蒸发皿/.test(tag)) {
    const fill = Math.max(0.18, Math.min(0.85, (v.b || 200) / 600 + 0.12));
    return (
      <g>
        {/* 铁圈托架 */}
        <path d="M96 112 H224 M112 112 L100 140 M208 112 L220 140" fill="none" stroke="#4F79BD" strokeWidth="4" strokeLinecap="round" />
        {/* 蒸发皿：浅口瓷皿 + 皿嘴 */}
        <path d="M98 94 Q106 124 160 126 Q214 124 222 94 Z" fill="rgba(230,236,245,.14)" stroke={C.glassLine} strokeWidth="2.2" />
        <ellipse cx="160" cy="94" rx="62" ry="10" fill="rgba(230,236,245,.16)" stroke={C.glassLine} strokeWidth="2" />
        {v.on && <path d="M222 95 L240 86 L232 100 Z" fill="rgba(230,236,245,.18)" stroke={C.glassLine} strokeWidth="1.8" strokeLinejoin="round" />}
        <ellipse cx="160" cy="97" rx={32 + fill * 22} ry={4 + fill * 3} fill={temp > 70 ? '#FF9A6B' : '#4FB6E8'} opacity=".72" />
        {v.on && [[148, 88], [160, 84], [172, 88]].map(([cx, cy], i) => (
          <path key={i} d={`M${cx} ${cy} q-6 -9 0 -17 q6 -8 0 -14`} fill="none" stroke="#BFD9FF" strokeWidth="2.1" strokeLinecap="round" opacity=".45">
            <animate attributeName="opacity" values=".12;.62;.12" dur={`${1.8 + i * 0.35}s`} repeatCount="indefinite" />
          </path>
        ))}
      </g>
    );
  }
  if (/水浴锅/.test(tag)) {
    const water = temp > 70 ? '#FF9A6B' : '#4FB6E8';
    return (
      <g>
        {/* 外壳 + 水浴槽 */}
        <path d="M96 78 H224 V124 Q224 136 212 136 H108 Q96 136 96 124 Z" fill="#143463" stroke={C.glassLine} strokeWidth="2.2" />
        <ellipse cx="160" cy="78" rx="64" ry="11" fill="rgba(125,181,255,.1)" stroke={C.glassLine} strokeWidth="2" />
        <ellipse cx="160" cy="86" rx="55" ry="8" fill={water} opacity=".6" />
        {/* 水浴中的烧杯 */}
        <path d="M138 56 V110 Q138 117 146 117 H174 Q182 117 182 110 V56" fill="rgba(125,181,255,.1)" stroke={C.glassLine} strokeWidth="1.8" />
        <line x1="132" y1="56" x2="188" y2="56" stroke={C.glassLine} strokeWidth="2" />
        <rect x="141" y="84" width="38" height="30" rx="3" fill="#7FD4F5" opacity=".7" />
        {/* 面板 */}
        <rect x="184" y="106" width="26" height="14" rx="3" fill="#0B2148" stroke="rgba(140,190,255,.4)" strokeWidth="1.2" />
        <text x="197" y="117" fontSize="9" fill={v.on ? '#FFD27A' : C.dim} textAnchor="middle">{Math.round(temp)}°</text>
        <circle cx="110" cy="114" r="4.4" fill={v.on ? C.amber : '#51678F'} />
        {/* 加热气泡 + 蒸汽 */}
        {v.on && [[150, 104], [160, 100], [170, 104], [155, 94], [166, 94]].map(([cx, cy], i) => (
          <circle key={i} cx={cx} cy={cy} r={1.8 + (i % 2) * 0.6} fill="#EAF6FF" opacity=".8">
            <animate attributeName="cy" values={`${cy};${72 + (i % 2) * 4}`} dur={`${1.3 + i * 0.18}s`} repeatCount="indefinite" />
            <animate attributeName="opacity" values=".8;0" dur={`${1.3 + i * 0.18}s`} repeatCount="indefinite" />
          </circle>
        ))}
        {v.on && temp >= 60 && [[150, 48], [172, 48]].map(([cx, cy], i) => (
          <path key={i} d={`M${cx} ${cy} q-6 -9 0 -17 q6 -8 0 -13`} fill="none" stroke="#BFD9FF" strokeWidth="2.1" strokeLinecap="round" opacity=".48">
            <animate attributeName="opacity" values=".12;.64;.12" dur={`${1.9 + i * 0.4}s`} repeatCount="indefinite" />
          </path>
        ))}
      </g>
    );
  }
  if (/石棉网/.test(tag)) {
    return (
      <g>
        {/* 三脚架 */}
        <path d="M110 98 H210 M122 98 L104 140 M198 98 L216 140 M160 98 V118 L146 140 M160 118 L174 140" fill="none" stroke="#4F79BD" strokeWidth="4.4" strokeLinecap="round" strokeLinejoin="round" />
        {/* 铁丝网 + 石棉芯 */}
        <rect x="94" y="82" width="132" height="16" rx="4" fill="rgba(125,181,255,.08)" stroke={C.glassLine} strokeWidth="2" />
        {Array.from({ length: 9 }).map((_, i) => <line key={i} x1={103 + i * 14} y1="84" x2={103 + i * 14} y2="96" stroke="rgba(191,217,255,.45)" strokeWidth="1.2" />)}
        <line x1="96" y1="90" x2="224" y2="90" stroke="rgba(191,217,255,.45)" strokeWidth="1.2" />
        <ellipse cx="160" cy="90" rx="30" ry="5.6" fill="#E6D8C2" opacity=".65" />
        {v.on && (
          <ellipse cx="160" cy="90" rx="34" ry="7.5" fill="#FF9A6B" opacity=".3">
            <animate attributeName="opacity" values=".16;.42;.16" dur="1.6s" repeatCount="indefinite" />
          </ellipse>
        )}
      </g>
    );
  }
  // 兜底：其他恒温加热器具（烧杯 + 温度计）
  const frac = Math.max(0.06, Math.min(0.95, (temp + 20) / 140));
  const hot = Math.max(0, Math.min(1, (temp + 20) / 140));
  const liquid = hot > 0.6 ? '#FF9A6B' : '#4FB6E8';
  const mercuryTop = 122 - ((temp + 20) / 140) * 94;
  return (
    <g>
      <path d="M114 44 H214 V120 Q214 130 204 130 H124 Q114 130 114 120 Z" fill="rgba(125,181,255,.07)" stroke={C.glassLine} strokeWidth="2" />
      <rect x="117" y={126 - frac * 78} width="94" height={frac * 78} rx="3" fill={liquid} opacity=".72" />
      {v.on && <rect x="104" y="130" width="124" height="8" rx="4" fill="rgba(255,196,107,.35)" />}
      {temp >= 80 && v.on && [0, 1, 2, 3].map((i) => (
        <circle key={i} cx={136 + i * 19} cy="118" r={2.6 + (i % 2)} fill="#FFF" opacity=".75">
          <animate attributeName="cy" values="120;64" dur={`${1.5 + i * 0.25}s`} repeatCount="indefinite" />
          <animate attributeName="opacity" values=".8;0" dur={`${1.5 + i * 0.25}s`} repeatCount="indefinite" />
        </circle>
      ))}
      {temp >= 85 && [0, 1].map((i) => (
        <path key={i} d={`M${142 + i * 36} 44 q-7 -10 0 -19 q7 -9 0 -17`} fill="none" stroke="#BFD9FF" strokeWidth="2.2" strokeLinecap="round" opacity=".55">
          <animate attributeName="opacity" values=".15;.7;.15" dur={`${2 + i * 0.4}s`} repeatCount="indefinite" />
        </path>
      ))}
      <rect x="238" y="22" width="18" height="96" rx="9" fill="rgba(125,181,255,.1)" stroke={C.glassLine} strokeWidth="2" />
      <rect x="243" y={mercuryTop} width="8" height={Math.max(6, 124 - mercuryTop)} rx="4" fill={C.red} />
      <circle cx="247" cy="126" r="11" fill={C.red} stroke="#FFD0C6" strokeWidth="1.5" />
      {[0, 1, 2, 3, 4].map((i) => <line key={i} x1="238" y1={36 + i * 18} x2="231" y2={36 + i * 18} stroke="rgba(125,181,255,.4)" strokeWidth="1.2" />)}
    </g>
  );
}
const on_anim = (on) => Boolean(on);

/* ---------------------------- 磁场 ---------------------------- */
export function MagnetSim({ variant, v, out }) {
  if (variant === 'force') {
    const r = Math.max(16, Math.min(52, Number.isFinite(out.r) ? out.r * 2.4 : 30));
    const cw = v.on ? 1 : 0;
    const orbit = `M${160 + r} 78 A${r} ${r} 0 1 ${cw} ${160 + r} 78`;
    return (
      <g>
        {Array.from({ length: 6 }).map((_, row) => Array.from({ length: 8 }).map((_, col) => (
          <g key={`${row}-${col}`} transform={`translate(${28 + col * 38} ${30 + row * 19})`} opacity={v.on ? 0.7 : 0.55}>
            <circle r="4.6" fill="none" stroke={C.blue} strokeWidth="1.2" />
            {v.on ? (
              <>
                <line x1="-3" y1="-3" x2="3" y2="3" stroke={C.blue} strokeWidth="1.4" />
                <line x1="-3" y1="3" x2="3" y2="-3" stroke={C.blue} strokeWidth="1.4" />
              </>
            ) : (
              <circle r="1.8" fill={C.blue} />
            )}
          </g>
        )))}
        <circle cx="160" cy="78" r={r} fill="none" stroke={C.cyan} strokeWidth="1.6" strokeDasharray="4 5" opacity=".8" />
        <g>
          <circle cx={160 + r} cy="78" r="6" fill={C.amber} stroke="#FFF0CC" strokeWidth="1.6" />
          {v.a > 0.001 && <animateMotion dur="2.4s" repeatCount="indefinite" path={orbit} />}
        </g>
        <circle cx="160" cy="78" r="4" fill="rgba(125,181,255,.5)" />
        <text x="160" y="146" fontSize="10" fill={C.dim} textAnchor="middle">{v.on ? '磁场向里 ⊗ · 顺时针' : '磁场向外 ⊙ · 逆时针'}</text>
      </g>
    );
  }
  const B = v.a;
  const swapped = Boolean(v.on);
  const nColor = swapped ? C.blue : C.red;
  const sColor = swapped ? C.red : C.blue;
  const arcs = [16, 30, 44];
  return (
    <g>
      {/* 磁感线 */}
      {arcs.map((d, i) => (
        <g key={i} fill="none" stroke={C.cyan} strokeWidth={1 + B * 2.2} opacity={0.22 + B * 0.9} strokeDasharray="5 5" className="sim-dash-flow">
          <path d={`M126 ${54 - d * 0.5} C104 ${20 - d} 216 ${20 - d} 194 ${54 - d * 0.5}`} />
          <path d={`M126 ${102 + d * 0.5} C104 ${136 + d} 216 ${136 + d} 194 ${102 + d * 0.5}`} />
        </g>
      ))}
      {/* 条形磁铁 */}
      <rect x="118" y="60" width="42" height="36" rx="5" fill={nColor} />
      <rect x="160" y="60" width="42" height="36" rx="5" fill={sColor} />
      <text x="139" y="84" fontSize="16" fontWeight="800" fill="#fff" textAnchor="middle">{swapped ? 'S' : 'N'}</text>
      <text x="181" y="84" fontSize="16" fontWeight="800" fill="#fff" textAnchor="middle">{swapped ? 'N' : 'S'}</text>
      {/* 小磁针 */}
      <g transform={`translate(270 78) rotate(${swapped ? 180 : 0})`}>
        <circle r="19" fill="#0E2650" stroke={C.glassLine} strokeWidth="1.6" />
        <polygon points="0,-15 5,0 -5,0" fill={C.red} />
        <polygon points="0,15 5,0 -5,0" fill={C.blue} />
      </g>
      <text x="270" y="112" fontSize="10" fill={C.dim} textAnchor="middle">小磁针</text>
      {B < 0.01 && <text x="160" y="144" fontSize="11" fill={C.dim} textAnchor="middle">B = 0，无磁场</text>}
    </g>
  );
}

export const PHYSICS_RENDERERS = {
  wave: WaveSim,
  optics: OpticsSim,
  oscillator: OscillatorSim,
  incline: InclineSim,
  cart: CartSim,
  pulley: PulleySim,
  ticker: TickerSim,
  airtrack: AirTrackSim,
  photogate: PhotogateSim,
  stand: StandSim,
  measure: MeasureSim,
  scale: ScaleSim,
  thermal: ThermalSim,
  table: TableSim,
  circuit: CircuitSim,
  magnet: MagnetSim,
};
