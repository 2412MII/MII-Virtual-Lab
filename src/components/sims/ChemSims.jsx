import { SIM_COLORS as C, fmt } from './shared.js';
import { useSvgId } from './shared.js';
import { GlasswareGlyph } from './GlasswareSims.jsx';

/* ---------------------------- 玻璃仪器与反应容器 ---------------------------- */
// 化学玻璃仪器各自独立渲染（见 GlasswareSims.jsx 与 engine/glassware.js）；离心机 / 磁力搅拌器保留专用图形。
export function VesselSim({ variant, v, out, link, tag = '' }) {
  if (variant === 'spin' || variant === 'stir') {
    const dur = Math.max(0.18, 2.4 / Math.max(v.a / 20, 0.25));
    if (variant === 'stir') {
      return (
        <g>
          <path d="M108 62 H212 V124 Q212 134 202 134 H118 Q108 134 108 124 Z" fill="rgba(125,181,255,.07)" stroke={C.glassLine} strokeWidth="2" />
          <rect x="111" y="92" width="98" height="40" rx="4" fill="#4FB6E8" opacity=".55" />
          {v.on && v.a > 0 && (
            <g fill="none" stroke="#DDF3FF" strokeWidth="1.6" opacity=".65">
              <ellipse cx="160" cy="96" rx={10 + v.a * 0.14} ry="3.4">
                <animate attributeName="rx" values={`${8 + v.a * 0.1};${14 + v.a * 0.16};${8 + v.a * 0.1}`} dur={`${dur}s`} repeatCount="indefinite" />
              </ellipse>
              <ellipse cx="160" cy="104" rx={6 + v.a * 0.08} ry="2.4" />
            </g>
          )}
          <g>
            <rect x="140" y="128" width="40" height="7" rx="3.5" fill="#BFD9FF" />
            {v.on && v.a > 0 && <animateTransform attributeName="transform" type="rotate" from="0 160 131" to={v.on ? '360 160 131' : '0 160 131'} dur={v.a > 60 ? '0.5s' : '0.9s'} repeatCount="indefinite" />}
          </g>
          <rect x="118" y="138" width="84" height="8" rx="4" fill="#1D4285" stroke={C.glassLine} strokeWidth="1.4" />
        </g>
      );
    }
    return (
      <g>
        <circle cx="160" cy="82" r="54" fill="#0E2650" stroke={C.glassLine} strokeWidth="2" />
        <g>
          {Array.from({ length: 6 }).map((_, i) => {
            const a = (i * Math.PI) / 3;
            return (
              <g key={i} transform={`translate(${160 + Math.cos(a) * 28} ${82 + Math.sin(a) * 28}) rotate(${i * 60})`}>
                <rect x="-7" y="-15" width="14" height="30" rx="5" fill="rgba(125,181,255,.3)" stroke="#BFD9FF" strokeWidth="1.4" />
                <rect x="-5" y="0" width="10" height="13" rx="4" fill={i % 2 ? C.cyan : C.amber} opacity=".75" />
              </g>
            );
          })}
          <circle cx="160" cy="82" r="7" fill="#1D4285" stroke="#BFD9FF" strokeWidth="1.6" />
          {v.on && v.a > 0 && <animateTransform attributeName="transform" type="rotate" from="0 160 82" to="360 160 82" dur={`${Math.max(0.16, 1.6 - v.a / 90)}s`} repeatCount="indefinite" />}
        </g>
        <rect x="116" y="138" width="88" height="8" rx="4" fill="#1D4285" stroke={C.glassLine} strokeWidth="1.4" />
      </g>
    );
  }
  return <GlasswareGlyph tag={tag} variant={variant} v={v} out={out} link={link} />;
}

/* ---------------------------- 试剂与试液（只画试剂瓶本体） ---------------------------- */
// 药品只显示试剂瓶本身：细口瓶（液体试剂）/ 广口瓶（固体试剂）/ 滴瓶（酸碱指示剂），不再在右侧画反应容器。
export function ReagentSim({ variant, v, out }) {
  const uid = useSvgId('rg');
  const wobble = v.on ? (
    <animateTransform attributeName="transform" type="rotate" values="-1.6 160 137;1.6 160 137;-1.6 160 137" dur="1.1s" repeatCount="indefinite" />
  ) : null;
  const vapor = (v.b || 0) >= 80 ? (
    <g>
      {[0, 1].map((i) => (
        <path key={i} d={`M${152 + i * 18} 64 q-6 -8 0 -15 q6 -7 0 -12`} fill="none" stroke="#BFD9FF" strokeWidth="2" strokeLinecap="round" opacity=".4">
          <animate attributeName="opacity" values=".1;.55;.1" dur={`${1.8 + i * 0.4}s`} repeatCount="indefinite" />
        </path>
      ))}
    </g>
  ) : null;

  if (variant === 'indicator') {
    const col = out.color || '#8E6BC9';
    const fillH = 34;
    return (
      <g>
        <ellipse cx="160" cy="141" rx="42" ry="4.5" fill="#06152F" opacity=".6" />
        <defs><clipPath id={`${uid}-c`}><rect x="126" y="64" width="68" height="74" rx="14" /></clipPath></defs>
        <g>
          {wobble}
          {/* 胶头 + 滴管盖 */}
          <path d="M149 42 V32 Q149 14 160 14 Q171 14 171 32 V42 Z" fill="#2F5FA8" stroke="#8FB8F5" strokeWidth="1.8" />
          <path d="M153 28 Q155 18 160 17" fill="none" stroke="#fff" strokeWidth="2" opacity=".25" strokeLinecap="round" />
          <rect x="145" y="42" width="30" height="9" rx="3" fill="#4F79BD" stroke={C.glassLine} strokeWidth="1.4" />
          {/* 瓶体 */}
          <rect x="126" y="64" width="68" height="74" rx="14" fill="rgba(125,181,255,.07)" stroke={C.glassLine} strokeWidth="2" />
          <g clipPath={`url(#${uid}-c)`}>
            <rect x="126" y={136 - fillH} width="68" height={fillH} fill={col} opacity=".85" />
            <ellipse cx="160" cy={136 - fillH} rx="34" ry="3.4" fill={col} opacity=".95">
              {v.on && <animate attributeName="rx" values="34;28;34" dur="1s" repeatCount="indefinite" />}
            </ellipse>
            <rect x="132" y="70" width="8" height="58" rx="4" fill="#fff" opacity=".1" />
          </g>
          {/* 伸入瓶内的滴管 */}
          <path d={`M158 50 V${136 - fillH - 4} L156 ${136 - fillH + 8} H164 L162 ${136 - fillH - 4} V50`} fill="rgba(125,181,255,.12)" stroke="rgba(191,217,255,.55)" strokeWidth="1.2" />
          {/* 标签 */}
          <rect x="137" y="82" width="46" height="24" rx="4" fill="rgba(255,255,255,.9)" />
          <rect x="142" y="87" width="22" height="6" rx="2" fill={col} />
          <line x1="142" y1="99" x2="178" y2="99" stroke="#8C9AB5" strokeWidth="2" />
        </g>
        {vapor}
      </g>
    );
  }

  const col = out.color || '#C9E4F3';
  const solid = variant === 'solid';
  const fillFrac = solid
    ? Math.min(1, Math.max(0.1, (Number.isFinite(v.a) ? v.a : 5) / 20))
    : Math.min(1, Math.max(0.06, (Number.isFinite(v.a) ? v.a : 20) / 50));
  const liquidH = 8 + fillFrac * 56;
  const liquidTop = 136 - liquidH;
  const liquidBody = 'M148 38 H172 V44 L186 50 Q196 54 196 66 V124 Q196 138 182 138 H138 Q124 138 124 124 V66 Q124 54 134 50 L148 44 Z';
  const solidBody = 'M136 54 H184 V60 L192 66 Q202 70 202 82 V126 Q202 138 190 138 H130 Q118 138 118 126 V82 Q118 70 128 66 L136 60 Z';
  return (
    <g>
      <ellipse cx="160" cy="141" rx="44" ry="4.5" fill="#06152F" opacity=".6" />
      <defs><clipPath id={`${uid}-c`}><path d={solid ? solidBody : liquidBody} /></clipPath></defs>
      <g>
        {wobble}
        {solid ? (
          <>
            {/* 广口瓶：宽口 + 磨砂玻璃盖 */}
            <path d={solidBody} fill="rgba(125,181,255,.07)" stroke={C.glassLine} strokeWidth="2" />
            <rect x="134" y="34" width="52" height="16" rx="5" fill="rgba(125,181,255,.16)" stroke={C.glassLine} strokeWidth="1.8" />
            <line x1="140" y1="42" x2="180" y2="42" stroke="rgba(191,217,255,.4)" strokeWidth="1.4" />
            <g clipPath={`url(#${uid}-c)`}>
              {Array.from({ length: 24 }).map((_, i) => {
                const row = Math.floor(i / 6);
                const cxIdx = i % 6;
                if (row >= Math.ceil(fillFrac * 4)) return null;
                return (
                  <circle key={i} cx={132 + cxIdx * 11 + (row % 2) * 5} cy={131 - row * 7} r={4.2 - (i % 2) * 0.6} fill={col} opacity={0.78 + (i % 3) * 0.07} />
                );
              })}
            </g>
            <rect x="138" y="82" width="44" height="26" rx="4" fill="rgba(255,255,255,.9)" />
            <rect x="143" y="87" width="20" height="6" rx="2" fill={col} />
            <line x1="143" y1="99" x2="177" y2="99" stroke="#8C9AB5" strokeWidth="2" />
          </>
        ) : (
          <>
            {/* 细口试剂瓶：玻璃磨口塞 + 瓶体 + 标签 */}
            <path d={liquidBody} fill="rgba(125,181,255,.07)" stroke={C.glassLine} strokeWidth="2" />
            <path d="M151 20 H169 L165 38 H155 Z" fill="rgba(125,181,255,.2)" stroke={C.glassLine} strokeWidth="1.8" />
            <line x1="152" y1="30" x2="168" y2="30" stroke="rgba(191,217,255,.4)" strokeWidth="1.2" />
            <g clipPath={`url(#${uid}-c)`}>
              <rect x="123" y={liquidTop} width="74" height={liquidH} fill={col} opacity=".8" />
              <ellipse cx="160" cy={liquidTop} rx="30" ry="3.2" fill={col} opacity=".92">
                {v.on && <animate attributeName="rx" values="30;25;30" dur="1s" repeatCount="indefinite" />}
              </ellipse>
              <rect x="131" y="74" width="8" height="54" rx="4" fill="#fff" opacity=".1" />
            </g>
            <rect x="140" y="82" width="40" height="26" rx="4" fill="rgba(255,255,255,.9)" />
            <rect x="145" y="87" width="20" height="6" rx="2" fill={col} />
            <line x1="145" y1="99" x2="175" y2="99" stroke="#8C9AB5" strokeWidth="2" />
          </>
        )}
      </g>
      {vapor}
    </g>
  );
}

/* ---------------------------- 数字测量仪表 ---------------------------- */
export function MeterSim({ variant, v, out }) {
  const display = out.display != null ? String(out.display) : '—';
  const unit = variant === 'ec' ? 'µS/cm' : variant === 'spectro' ? 'A' : variant === 'barometer' ? 'kPa' : 'pH';
  const phColor = v.a < 3 ? '#E56B5D' : v.a < 6 ? '#F2B25C' : v.a < 8 ? '#6FCF97' : '#4C8DFF';
  return (
    <g>
      {/* 仪表主机 */}
      <rect x="22" y="34" width="128" height="94" rx="12" fill="#0E2650" stroke={C.glassLine} strokeWidth="1.8" />
      <rect x="34" y="48" width="104" height="40" rx="6" fill={C.deep} stroke="rgba(95,224,174,.5)" strokeWidth="1.2" />
      <text x="126" y="76" fontSize="22" fontWeight="700" fill="#7CF0C8" textAnchor="end" fontFamily="ui-monospace, Consolas, monospace">{display}</text>
      <text x="38" y="76" fontSize="9" fill={C.dim}>{unit}</text>
      {[52, 74, 96].map((x) => <circle key={x} cx={x + 22} cy="106" r="5" fill="#1D4285" stroke="#8FAEE0" strokeWidth="1.2" />)}
      <rect x="132" y="100" width="10" height="16" rx="3" fill={C.cyan} opacity={0.5 + (parseFloat(display) % 10) / 20} />
      {variant === 'spectro' ? (
        <g>
          <rect x="150" y="56" width="18" height="46" rx="4" fill="#1D4285" stroke={C.glassLine} strokeWidth="1.4" />
          <line x1="168" y1="78" x2="198" y2="78" stroke="#FFE066" strokeWidth="3" opacity={Math.max(0.15, (out.T || 0) / 100)} className="sim-dash-flow" />
          <rect x="198" y="52" width="30" height="54" rx="4" fill="rgba(255,196,107,.16)" stroke={C.glassLine} strokeWidth="1.6" />
          <rect x="202" y="56" width="22" height="46" rx="3" fill="#FFB23E" opacity={Math.min(0.9, 0.1 + (out.A || 0) * 0.55)} />
          <rect x="244" y="54" width="26" height="50" rx="6" fill="#143463" stroke={C.glassLine} strokeWidth="1.4" />
          <line x1="150" y1="120" x2="276" y2="120" stroke="rgba(125,181,255,.3)" strokeWidth="2" />
        </g>
      ) : variant === 'barometer' ? (
        <g>
          <circle cx="212" cy="82" r="46" fill="#0E2650" stroke={C.glassLine} strokeWidth="2" />
          {Array.from({ length: 9 }).map((_, i) => {
            const a = (-130 + i * 32.5) * Math.PI / 180;
            return <line key={i} x1={212 + Math.sin(a) * 36} y1={82 - Math.cos(a) * 36} x2={212 + Math.sin(a) * 42} y2={82 - Math.cos(a) * 42} stroke="#8FAEE0" strokeWidth="1.6" />;
          })}
          <line x1="212" y1="82" x2={212 + Math.sin(((-120 + Math.max(0, Math.min(1, ((out.p || 60) - 55) / 50))) * 240 - 120) * Math.PI / 180) * 34} y2={82 - Math.cos(((-120 + Math.max(0, Math.min(1, ((out.p || 60) - 55) / 50))) * 240 - 120) * Math.PI / 180) * 34} stroke={C.amber} strokeWidth="2.6" strokeLinecap="round" />
          <circle cx="212" cy="82" r="5" fill={C.amber} />
        </g>
      ) : (
        <g>
          {/* 烧杯 + 电极探头 */}
          <path d="M184 82 H268 V122 Q268 132 258 132 H194 Q184 132 184 122 Z" fill="rgba(125,181,255,.07)" stroke={C.glassLine} strokeWidth="2" />
          <rect x="187" y="94" width="78" height="36" rx="4" fill={variant === 'ph' ? phColor : '#5AC8F5'} opacity=".58" />
          <path d="M138 92 Q158 92 206 86" fill="none" stroke="#8FAEE0" strokeWidth="3" />
          <rect x="202" y="62" width="8" height="44" rx="4" fill="#BFD9FF" />
          <circle cx="206" cy="108" r="5" fill={variant === 'ph' ? phColor : C.cyan} />
          <rect x="136" y="52" width="12" height="46" rx="4" fill="rgba(255,196,107,.3)" />
        </g>
      )}
    </g>
  );
}

/* ---------------------------- 化工单元设备 / 安全装置 ---------------------------- */
function ProcessGlyph({ variant, v, on, display }) {
  if (variant === 'hood') {
    return (
      <g>
        <rect x="100" y="20" width="124" height="106" rx="8" fill="rgba(125,181,255,.06)" stroke={C.glassLine} strokeWidth="2" />
        <rect x="112" y="92" width="100" height="6" rx="3" fill="#4F79BD" />
        <path d="M136 92 V66 H164 V92" fill="rgba(125,181,255,.14)" stroke={C.glassLine} strokeWidth="1.6" />
        <rect x="106" y="44" width="112" height="8" rx="3" fill="#2F5FA8" />
        {on && [0, 1, 2].map((i) => (
          <path key={i} d={`M${132 + i * 30} 86 v-14 m0 0 l-5 5 m5 -5 l5 5`} fill="none" stroke={C.cyan} strokeWidth="2" strokeLinecap="round" opacity=".8">
            <animate attributeName="opacity" values=".2;.9;.2" dur={`${1.1 + i * 0.2}s`} repeatCount="indefinite" />
          </path>
        ))}
        <text x="162" y="143" fontSize="10" fill={C.dim} textAnchor="middle">通风橱 · 排风 {display} m³/h</text>
      </g>
    );
  }
  if (variant === 'shower' || variant === 'eyewash') {
    const shower = variant === 'shower';
    return (
      <g>
        {shower ? (
          <>
            <path d="M160 10 V34" stroke="#8FAEE0" strokeWidth="4" strokeLinecap="round" />
            <path d="M144 34 H176 L170 42 H150 Z" fill="#4F79BD" stroke={C.glassLine} strokeWidth="1.4" />
            {on && [0, 1, 2, 3, 4].map((i) => (
              <line key={i} x1={150 + i * 5} y1="42" x2={114 + i * 22} y2="126" stroke={C.cyan} strokeWidth="1.8" strokeDasharray="6 5" className="sim-dash-flow" opacity={0.4 + (i % 2) * 0.35} />
            ))}
          </>
        ) : (
          <>
            <ellipse cx="160" cy="112" rx="52" ry="10" fill="#143463" stroke={C.glassLine} strokeWidth="1.8" />
            <rect x="156" y="112" width="8" height="24" rx="3" fill="#4F79BD" />
            {on && [0, 1].map((i) => (
              <g key={i}>
                <path d={`M${146 + i * 28} 110 q-12 -22 -4 -34`} fill="none" stroke={C.cyan} strokeWidth="2.4" strokeLinecap="round" className="sim-dash-flow" />
                <path d={`M${146 + i * 28} 110 q12 -22 4 -34`} fill="none" stroke={C.cyan} strokeWidth="2.4" strokeLinecap="round" className="sim-dash-flow" />
              </g>
            ))}
          </>
        )}
        <text x="160" y="148" fontSize="10" fill={C.dim} textAnchor="middle">{shower ? '紧急冲淋' : '洗眼器'} · 流量 {display} m³/h</text>
      </g>
    );
  }
  // 化工单元：通用外框 + 管道
  const body = (() => {
    switch (variant) {
      case 'reactor':
        return (
          <g>
            <rect x="128" y="38" width="64" height="82" rx="18" fill="#1D4285" stroke={C.glassLine} strokeWidth="2" />
            <rect x="132" y={114 - (v.a / 100) * 62} width="56" height={(v.a / 100) * 62} rx="12" fill="rgba(90,216,245,.35)" />
            <line x1="160" y1="24" x2="160" y2="112" stroke="#BFD9FF" strokeWidth="2.4" />
            <g>{on && <animateTransform attributeName="transform" type="rotate" from="0 160 108" to="360 160 108" dur="1.2s" repeatCount="indefinite" />}<rect x="146" y="105" width="28" height="6" rx="3" fill="#EAF6FF" /></g>
            {on && [0, 1, 2].map((i) => (
              <circle key={i} cx={146 + i * 14} cy="108" r="2.6" fill="#fff" opacity=".75">
                <animate attributeName="cy" values="110;52" dur={`${1.5 + i * 0.3}s`} repeatCount="indefinite" />
                <animate attributeName="opacity" values=".8;0" dur={`${1.5 + i * 0.3}s`} repeatCount="indefinite" />
              </circle>
            ))}
          </g>
        );
      case 'electrolyzer':
        return (
          <g>
            <rect x="120" y="46" width="80" height="70" rx="8" fill="#1D4285" stroke={C.glassLine} strokeWidth="2" />
            <line x1="160" y1="50" x2="160" y2="112" stroke="#5FE0AE" strokeWidth="2" strokeDasharray="4 4" />
            <rect x="132" y="52" width="6" height="54" rx="2" fill={C.red} />
            <rect x="182" y="52" width="6" height="54" rx="2" fill={C.blue} />
            {on && [0, 1, 2].map((i) => (
              <g key={i}>
                <circle cx={140 + (i % 2) * 6} cy="100" r="2.4" fill="#fff" opacity=".8"><animate attributeName="cy" values="104;56" dur={`${1.3 + i * 0.25}s`} repeatCount="indefinite" /><animate attributeName="opacity" values=".8;0" dur={`${1.3 + i * 0.25}s`} repeatCount="indefinite" /></circle>
                <circle cx={170 + (i % 2) * 6} cy="100" r="2.4" fill="#fff" opacity=".8"><animate attributeName="cy" values="104;56" dur={`${1.5 + i * 0.25}s`} repeatCount="indefinite" /><animate attributeName="opacity" values=".8;0" dur={`${1.5 + i * 0.25}s`} repeatCount="indefinite" /></circle>
              </g>
            ))}
          </g>
        );
      case 'column':
      case 'absorber':
        return (
          <g>
            <rect x="140" y="18" width="40" height="104" rx="10" fill="#1D4285" stroke={C.glassLine} strokeWidth="2" />
            {[36, 52, 68, 84, 100].map((y) => <line key={y} x1="142" y1={y} x2={178} y2={y} stroke="rgba(125,181,255,.5)" strokeWidth="2" />)}
            <rect x="142" y={112 - (v.a / 100) * 34} width="36" height={(v.a / 100) * 34} rx="6" fill="rgba(255,196,107,.42)" />
            {variant === 'absorber' && on && [0, 1, 2, 3].map((i) => (
              <line key={i} x1="160" y1="28" x2={148 + i * 8} y2="82" stroke={C.cyan} strokeWidth="1.6" opacity=".55" strokeDasharray="4 4" className="sim-dash-flow" />
            ))}
            {variant === 'column' && on && [0, 1, 2].map((i) => (
              <circle key={i} cx={150 + i * 10} cy="100" r="2.6" fill="#fff" opacity=".7">
                <animate attributeName="cy" values="108;34" dur={`${1.8 + i * 0.3}s`} repeatCount="indefinite" />
                <animate attributeName="opacity" values=".8;0" dur={`${1.8 + i * 0.3}s`} repeatCount="indefinite" />
              </circle>
            ))}
          </g>
        );
      case 'exchanger':
        return (
          <g>
            <rect x="118" y="50" width="88" height="58" rx="10" fill="#1D4285" stroke={C.glassLine} strokeWidth="2" />
            <path d="M126 62 H198 M126 72 H198 M126 82 H198 M126 92 H198" stroke="rgba(125,181,255,.45)" strokeWidth="2" />
            <path d="M126 78 q9 -12 18 0 q9 12 18 0 q9 -12 18 0 q9 12 18 0" fill="none" stroke={v.b > 200 ? '#FF9A6B' : C.cyan} strokeWidth="2.6" className={on ? 'sim-dash-flow' : ''} />
          </g>
        );
      case 'compressor':
        return (
          <g>
            <circle cx="160" cy="80" r="34" fill="#1D4285" stroke={C.glassLine} strokeWidth="2" />
            <g>
              {[0, 72, 144, 216, 288].map((a) => (
                <path key={a} d="M160 80 q10 -18 4 -28 q-12 4 -10 18 Z" fill="rgba(125,181,255,.6)" stroke="#BFD9FF" strokeWidth="1" transform={`rotate(${a} 160 80)`} />
              ))}
              {on && <animateTransform attributeName="transform" type="rotate" from="0 160 80" to="360 160 80" dur="0.6s" repeatCount="indefinite" />}
            </g>
            <circle cx="160" cy="80" r="6" fill="#143463" stroke="#BFD9FF" strokeWidth="1.4" />
          </g>
        );
      case 'pump':
        return (
          <g>
            <circle cx="140" cy="92" r="25" fill="#1D4285" stroke={C.glassLine} strokeWidth="2" />
            <g>
              {[0, 60, 120, 180, 240, 300].map((a) => <line key={a} x1="140" y1="92" x2={140 + Math.cos((a * Math.PI) / 180) * 16} y2={92 + Math.sin((a * Math.PI) / 180) * 16} stroke="#BFD9FF" strokeWidth="2.2" />)}
              {on && <animateTransform attributeName="transform" type="rotate" from="0 140 92" to="360 140 92" dur="0.8s" repeatCount="indefinite" />}
            </g>
            <rect x="180" y="68" width="34" height="26" rx="6" fill="#1D4285" stroke={C.glassLine} strokeWidth="1.8" />
            <g transform={`rotate(${v.a * 1.8} 197 62)`}>
              <rect x="193" y="48" width="8" height="20" rx="3" fill={C.amber} />
              <circle cx="197" cy="70" r="7" fill="#2F5FA8" stroke={C.glassLine} strokeWidth="1.2" />
            </g>
          </g>
        );
      case 'tank':
        return (
          <g>
            <rect x="112" y="40" width="96" height="82" rx="12" fill="#1D4285" stroke={C.glassLine} strokeWidth="2" />
            <rect x="115" y={120 - (v.a / 100) * 66} width="90" height={(v.a / 100) * 66} rx="9" fill="rgba(90,216,245,.34)" />
            <line x1="112" y1="58" x2="208" y2="58" stroke="rgba(125,181,255,.4)" strokeWidth="2" />
            <rect x="150" y="32" width="20" height="8" rx="3" fill="#4F79BD" />
          </g>
        );
      case 'console':
        return (
          <g>
            <rect x="104" y="30" width="112" height="62" rx="8" fill="#0E2650" stroke={C.glassLine} strokeWidth="2" />
            {[34, 50, 42, 62, 54].map((h, i) => (
              <rect key={i} x={116 + i * 18} y={82 - h * (on ? 1 : 0.4) * (0.6 + (v.a / 100) * 0.4)} width="10" height={h * (on ? 1 : 0.4) * (0.6 + (v.a / 100) * 0.4)} rx="2" fill={on ? C.cyan : '#51678F'} opacity=".85" />
            ))}
            <circle cx="126" cy="108" r="8" fill="#1D4285" stroke="#8FAEE0" strokeWidth="1.4" />
            <circle cx="152" cy="108" r="8" fill="#1D4285" stroke="#8FAEE0" strokeWidth="1.4" />
            <rect x="172" y="102" width="40" height="12" rx="4" fill="rgba(95,224,174,.25)" stroke="rgba(95,224,174,.6)" strokeWidth="1.2" />
          </g>
        );
      default:
        return null;
    }
  })();
  return (
    <g>
      {/* 管道与流动 */}
      <path d="M8 112 H110" stroke="#4F79BD" strokeWidth="6" strokeLinecap="round" />
      <path d="M210 112 H312" stroke="#4F79BD" strokeWidth="6" strokeLinecap="round" />
      {on && (
        <g fill="none" stroke={C.cyan} strokeWidth="2.4" strokeDasharray="6 8" className="sim-dash-flow">
          <path d="M8 112 H108" />
          <path d="M212 112 H312" />
        </g>
      )}
      {body}
      {/* 指针仪表 */}
      <g>
        <circle cx="276" cy="46" r="22" fill="#0E2650" stroke={C.glassLine} strokeWidth="2" />
        <path d="M260 52 A18 18 0 0 1 292 52" fill="none" stroke="rgba(125,181,255,.45)" strokeWidth="2" />
        <line x1="276" y1="46" x2={276 + Math.sin(((-120 + (v.a / 100) * 240) * Math.PI) / 180) * 15} y2={46 - Math.cos(((-120 + (v.a / 100) * 240) * Math.PI) / 180) * 15} stroke={C.amber} strokeWidth="2.2" strokeLinecap="round" />
        <circle cx="276" cy="46" r="3.4" fill={C.amber} />
      </g>
      <circle cx="276" cy="86" r="5" fill={on ? C.green : '#51678F'} />
    </g>
  );
}

export function ProcessSim({ variant, v, out }) {
  return <ProcessGlyph variant={variant} v={v} on={Boolean(v.on)} display={out.display != null ? String(out.display) : fmt(out.eff || 0, 0)} />;
}

export const CHEM_RENDERERS = {
  vessel: VesselSim,
  reagent: ReagentSim,
  meter: MeterSim,
  process: ProcessSim,
};
