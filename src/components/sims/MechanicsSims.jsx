import { SIM_COLORS as C, fmt } from './shared.js';

/* ============================================================================
   力学器材独立模型（320×152 舞台坐标系）
   小车 / 滑轮 / 打点计时器 / 气垫导轨 / 光电门 / 铁架台
   ============================================================================ */

/* ---------------------------- 小车 ---------------------------- */
export function CartSim({ v, out }) {
  const speed = v.on ? (Number.isFinite(out.v) ? out.v : v.b) : 0;
  const moving = speed > 0.01;
  const dur = Math.max(0.7, Math.min(3.2, 3.2 / Math.max(0.35, speed)));
  const massH = 6 + Math.max(0, Math.min(16, v.a * 8));
  return (
    <g>
      {/* 长木板轨道与支架 */}
      <line x1="18" y1="130" x2="302" y2="130" stroke="rgba(125,181,255,.4)" strokeWidth="2.4" />
      <line x1="18" y1="134" x2="302" y2="134" stroke="rgba(125,181,255,.16)" strokeWidth="2" />
      {Array.from({ length: 15 }).map((_, i) => (
        <line key={i} x1={28 + i * 19} y1="130" x2={28 + i * 19} y2={i % 5 === 0 ? 122 : 126} stroke="rgba(156,197,255,.45)" strokeWidth="1.1" />
      ))}
      <path d="M44 134 L34 144 H62 Z" fill="#1B3A72" stroke="#6E9BE0" strokeWidth="1.2" />
      <path d="M276 134 L258 144 H286 Z" fill="#1B3A72" stroke="#6E9BE0" strokeWidth="1.2" />
      {/* 小车本体 */}
      <g transform="translate(74 130)">
        <g>
          <rect x="-30" y={-24 - massH} width="60" height={22 + massH} rx="6" fill="#1F4E96" stroke={C.glassLine} strokeWidth="2" />
          <rect x="-24" y={-21 - massH} width="48" height="5" rx="2.5" fill="#fff" opacity=".16" />
          <rect x="-20" y={-16 - massH} width="18" height={Math.max(5, massH * 0.5)} rx="2" fill="rgba(90,216,245,.35)" />
          <circle cx="-16" cy="-3" r="7.4" fill="#0B2148" stroke="#9CC5FF" strokeWidth="2" />
          <circle cx="16" cy="-3" r="7.4" fill="#0B2148" stroke="#9CC5FF" strokeWidth="2" />
          <circle cx="-16" cy="-3" r="2.4" fill="#9CC5FF" />
          <circle cx="16" cy="-3" r="2.4" fill="#9CC5FF" />
          {/* 挡光片 */}
          <rect x="10" y={-52 - massH} width="7" height="28" rx="1.5" fill="#FFC46B" stroke="#FFE9BE" strokeWidth="1.2" />
          <line x1="13.5" y1={-24 - massH} x2="13.5" y2={-22 - massH} stroke="#FFE9BE" strokeWidth="2" />
          {/* 运动拖尾 */}
          {moving && [-30, -38, -46].map((dy, i) => (
            <line key={i} x1={-36 - i * 8} y1={-12 + dy * 0.1} x2={-30 - i * 8} y2={-12 + dy * 0.1} stroke={C.cyan} strokeWidth="1.8" strokeLinecap="round" opacity={0.7 - i * 0.18} />
          ))}
          {moving && (
            <animateTransform attributeName="transform" type="translate" values="0 0;176 0;0 0" dur={`${dur * 2}s`} repeatCount="indefinite" />
          )}
        </g>
      </g>
      <text x="160" y="20" fontSize="11" fontWeight="700" fill={C.dim} textAnchor="middle">
        {moving ? `v = ${fmt(speed, 1)} m/s` : '静止'}
      </text>
    </g>
  );
}

/* ---------------------------- 滑轮 ---------------------------- */
export function PulleySim({ v, out }) {
  const m1 = v.a;
  const m2 = v.b;
  const diff = (m1 - m2) / (m1 + m2);
  const dy = Math.max(-16, Math.min(16, diff * 34));
  const h1 = 22 + Math.min(22, m1 * 10);
  const h2 = 22 + Math.min(22, m2 * 10);
  const leftTop = 78 + dy;
  const rightTop = 78 - dy;
  const moving = v.on && Math.abs(m1 - m2) > 0.05;
  const wheelDur = Math.max(0.6, Math.min(2.6, 1.6 / Math.max(0.25, Math.abs(m1 - m2) + 0.3)));
  return (
    <g>
      {/* 天花板与吊架 */}
      <rect x="42" y="10" width="236" height="8" rx="3" fill="#2F5FA8" />
      <line x1="54" y1="18" x2="46" y2="24" stroke="rgba(125,181,255,.4)" strokeWidth="1.4" />
      <line x1="86" y1="18" x2="78" y2="24" stroke="rgba(125,181,255,.4)" strokeWidth="1.4" />
      <line x1="234" y1="18" x2="226" y2="24" stroke="rgba(125,181,255,.4)" strokeWidth="1.4" />
      <line x1="266" y1="18" x2="258" y2="24" stroke="rgba(125,181,255,.4)" strokeWidth="1.4" />
      <rect x="152" y="18" width="16" height="18" rx="3" fill="#4F79BD" stroke={C.glassLine} strokeWidth="1.4" />
      {/* 滑轮 */}
      <circle cx="160" cy="56" r="27" fill="rgba(125,181,255,.1)" stroke="#BFD9FF" strokeWidth="3" />
      <circle cx="160" cy="56" r="19" fill="#17376F" stroke={C.glassLine} strokeWidth="1.6" />
      <g>
        {[0, 60, 120].map((a) => (
          <line key={a} x1={160 - Math.cos((a * Math.PI) / 180) * 18} y1={56 - Math.sin((a * Math.PI) / 180) * 18}
            x2={160 + Math.cos((a * Math.PI) / 180) * 18} y2={56 + Math.sin((a * Math.PI) / 180) * 18}
            stroke="#9CC5FF" strokeWidth="2.2" />
        ))}
        <circle cx="160" cy="56" r="5" fill={C.amber} />
        {moving && (
          <animateTransform attributeName="transform" type="rotate" from="0 160 56" to={`${diff > 0 ? -360 : 360} 160 56`} dur={`${wheelDur}s`} repeatCount="indefinite" />
        )}
      </g>
      {/* 绳子 */}
      <path d="M133 56 A27 27 0 0 1 187 56" fill="none" stroke="#E8D7B0" strokeWidth="2.4" />
      <line x1="133" y1="56" x2="133" y2={leftTop} stroke="#E8D7B0" strokeWidth="2.4" />
      <line x1="187" y1="56" x2="187" y2={rightTop} stroke="#E8D7B0" strokeWidth="2.4" />
      {/* 左右悬挂重物 */}
      <g>
        <rect x="113" y={leftTop} width="40" height={h1} rx="6" fill="#1F4E96" stroke={C.glassLine} strokeWidth="1.8" />
        <rect x="117" y={leftTop + 4} width="32" height="4" rx="2" fill="#fff" opacity=".18" />
        <text x="133" y={leftTop + h1 / 2 + 4} fontSize="10" fontWeight="700" fill="#EAF3FF" textAnchor="middle">{fmt(m1, 1)}kg</text>
      </g>
      <g>
        <rect x="167" y={rightTop} width="40" height={h2} rx="6" fill="#2A5FA8" stroke={C.glassLine} strokeWidth="1.8" />
        <rect x="171" y={rightTop + 4} width="32" height="4" rx="2" fill="#fff" opacity=".18" />
        <text x="187" y={rightTop + h2 / 2 + 4} fontSize="10" fontWeight="700" fill="#EAF3FF" textAnchor="middle">{fmt(m2, 1)}kg</text>
      </g>
      {moving && (
        <>
          <path d={diff > 0 ? 'M96 110 l0 14 m0 0 l-4 -5 m4 5 l4 -5' : 'M96 124 l0 -14 m0 0 l-4 5 m4 -5 l4 5'} fill="none" stroke={C.cyan} strokeWidth="1.8" strokeLinecap="round" />
          <path d={diff > 0 ? 'M224 124 l0 -14 m0 0 l-4 5 m4 -5 l4 5' : 'M224 110 l0 14 m0 0 l-4 -5 m4 5 l4 -5'} fill="none" stroke={C.cyan} strokeWidth="1.8" strokeLinecap="round" />
          <text x="160" y="144" fontSize="10" fill={C.dim} textAnchor="middle">a = {fmt(out.a, 2)} m/s²</text>
        </>
      )}
    </g>
  );
}

/* ---------------------------- 打点计时器 ---------------------------- */
export function TickerSim({ v, out }) {
  const sp = Math.max(3.5, Math.min(16, (v.b / Math.max(v.a, 1)) * 400));
  const dots = [];
  for (let x = 30; x <= 300; x += sp) dots.push(x);
  return (
    <g>
      {/* 纸带 */}
      <rect x="18" y="82" width="284" height="24" rx="3" fill="#F2ECD8" opacity=".92" />
      <line x1="18" y1="84" x2="302" y2="84" stroke="rgba(255,255,255,.5)" strokeWidth="1" />
      <line x1="18" y1="104" x2="302" y2="104" stroke="rgba(11,33,72,.35)" strokeWidth="1" />
      <g>
        {dots.map((x) => <circle key={x.toFixed(1)} cx={Math.round(x * 10) / 10} cy="94" r="1.7" fill="#12233F" opacity=".85" />)}
        {v.on && (
          <animateTransform attributeName="transform" type="translate" values={`0 0;-${sp.toFixed(2)} 0`} dur="0.4s" repeatCount="indefinite" />
        )}
      </g>
      {/* 纸带限位孔 */}
      <rect x="20" y="79" width="10" height="30" rx="3" fill="#17376F" stroke="#6E9BE0" strokeWidth="1.4" />
      <rect x="290" y="79" width="10" height="30" rx="3" fill="#17376F" stroke="#6E9BE0" strokeWidth="1.4" />
      {/* 计时器机身 */}
      <rect x="56" y="34" width="126" height="88" rx="10" fill="#17376F" stroke={C.glassLine} strokeWidth="2" />
      <rect x="62" y="40" width="56" height="18" rx="4" fill={C.deep} stroke="rgba(95,224,174,.45)" strokeWidth="1.2" />
      <text x="90" y="53" fontSize="11" fontWeight="700" fill="#7CF0C8" textAnchor="middle" fontFamily="ui-monospace, Consolas, monospace">{v.a} Hz</text>
      {/* 永久磁铁与线圈 */}
      <rect x="64" y="66" width="34" height="22" rx="4" fill="#4F79BD" stroke={C.glassLine} strokeWidth="1.4" />
      <rect x="72" y="69" width="18" height="16" rx="2" fill="rgba(255,196,107,.35)" />
      {/* 振动片与复写纸盘 */}
      <circle cx="128" cy="74" r="13" fill="#0E2650" stroke={C.glassLine} strokeWidth="1.8" />
      <circle cx="128" cy="74" r="4" fill={C.amber} />
      <g>
        <line x1="118" y1="86" x2="146" y2="62" stroke="#FFD9A0" strokeWidth="2.4" strokeLinecap="round" />
        <circle cx="146" cy="62" r="3.6" fill={C.amber} />
        {v.on && (
          <animateTransform attributeName="transform" type="rotate" values="-5 128 74;5 128 74;-5 128 74" dur="0.12s" repeatCount="indefinite" />
        )}
      </g>
      {/* 接线柱 */}
      <circle cx="68" cy="112" r="5" fill={C.amber} stroke="#FFE9BE" strokeWidth="1.4" />
      <circle cx="86" cy="112" r="5" fill="#9CC5FF" stroke="#EAF3FF" strokeWidth="1.4" />
      <text x="68" y="115.4" fontSize="7" fontWeight="800" fill="#3A2500" textAnchor="middle">+</text>
      <text x="86" y="115.4" fontSize="8" fontWeight="800" fill="#0B2148" textAnchor="middle">−</text>
      <text x="230" y="46" fontSize="11" fontWeight="700" fill={C.dim}>Δx = {fmt((out.dx || 0) * 100, 1)} cm</text>
      <text x="230" y="64" fontSize="10" fill="rgba(143,174,224,.75)">T = 1/f</text>
    </g>
  );
}

/* ---------------------------- 气垫导轨 ---------------------------- */
export function AirTrackSim({ v, out, link }) {
  const on = v.on;
  const speed = v.b;
  const rider = link?.rider || null;
  const slide = rider && rider.moving && on;
  const dur = Math.max(0.5, Math.min(4, 3.6 / Math.max(0.3, speed)));
  const holes = Array.from({ length: 14 }).map((_, i) => 34 + i * 19);
  return (
    <g>
      {/* 导轨三角梁 */}
      <polygon points="20,132 40,100 280,100 300,132" fill="rgba(125,181,255,.12)" stroke={C.blue} strokeWidth="2" strokeLinejoin="round" />
      <line x1="40" y1="100" x2="280" y2="100" stroke="#BFD9FF" strokeWidth="2.6" />
      {/* 支脚 */}
      <path d="M48 132 L36 144 H72 Z" fill="#1B3A72" stroke="#6E9BE0" strokeWidth="1.2" />
      <path d="M272 132 L248 144 H284 Z" fill="#1B3A72" stroke="#6E9BE0" strokeWidth="1.2" />
      {/* 气孔 */}
      {holes.map((x) => (
        <g key={x}>
          <circle cx={x} cy="113" r="2.1" fill="rgba(6,21,47,.75)" stroke="rgba(156,197,255,.4)" strokeWidth="0.8" />
          {on && (
            <line x1={x} y1="110" x2={x} y2={x % 2 ? 96 : 94} stroke={C.cyan} strokeWidth="1.1" opacity=".55">
              <animate attributeName="opacity" values=".1;.7;.1" dur="1.2s" repeatCount="indefinite" />
            </line>
          )}
        </g>
      ))}
      {/* 进气口 */}
      <rect x="20" y="118" width="16" height="12" rx="3" fill="#2F5FA8" stroke={C.glassLine} strokeWidth="1.4" />
      <line x1="8" y1="124" x2="20" y2="124" stroke="#9CC5FF" strokeWidth="2.4" strokeLinecap="round" />
      <text x="10" y="142" fontSize="8" fill={C.dim}>气源</text>
      {rider ? (
        /* 放上导轨的小车：沿导轨滑行一次 */
        <g key={rider.key}>
          <g transform="translate(52 100)">
            <g>
              <rect x="-23" y="-26" width="46" height="20" rx="5" fill="#FFC46B" stroke="#FFE9BE" strokeWidth="2" />
              <rect x="-16" y="-22" width="18" height="8" rx="2" fill="rgba(8,24,56,.55)" />
              <rect x="-6" y="-38" width="6" height="14" rx="1.5" fill="#FFE9BE" />
              <rect x="-22" y="-6" width="44" height="6" rx="3" fill="#17376F" stroke="#FFE9BE" strokeWidth="1.4" />
              {slide && (
                <animateTransform attributeName="transform" type="translate" values="0 0;176 0" dur={`${Math.max(0.4, rider.duration || 1)}s`} repeatCount="1" fill="freeze" />
              )}
            </g>
          </g>
          {slide && (
            <line x1="64" y1="64" x2="214" y2="64" stroke={C.cyan} strokeWidth="2" strokeLinecap="round" opacity=".7" markerEnd="" />
          )}
          {!on && <text x="160" y="24" fontSize="10" fill={C.dim} textAnchor="middle">气源已关闭，滑块受阻</text>}
        </g>
      ) : (
        /* 独立滑块：随气源与速度往复滑行 */
        <g>
          <g transform="translate(72 100)">
            <g>
              <path d="M-22 0 V-22 Q-22 -28 -16 -28 H16 Q22 -28 22 -22 V0 H14 V-8 H-14 V0 Z" fill="#1F4E96" stroke={C.glassLine} strokeWidth="2" />
              <rect x="-15" y="-24" width="30" height="5" rx="2" fill="#fff" opacity=".16" />
              <rect x="4" y="-44" width="7" height="18" rx="1.5" fill={C.cyan} stroke="#D9F6FF" strokeWidth="1.2" />
              {on && speed > 0.02 && (
                <animateTransform attributeName="transform" type="translate" values={`0 0;170 0;0 0`} dur={`${dur * 2}s`} repeatCount="indefinite" />
              )}
            </g>
          </g>
          {on && <ellipse cx="72" cy="97" rx="22" ry="3" fill={C.cyan} opacity=".18">
            <animate attributeName="cx" values="72;242;72" dur={`${dur * 2}s`} repeatCount="indefinite" />
          </ellipse>}
        </g>
      )}
      <text x="160" y="146" fontSize="10" fill={C.dim} textAnchor="middle">
        {on ? `气膜 ${fmt(out.film, 1)} µm · 近似匀速` : '气源关闭'}
      </text>
    </g>
  );
}

/* ---------------------------- 光电门 ---------------------------- */
export function PhotogateSim({ v, out }) {
  const on = v.on;
  const vel = Math.max(0, out.v || 0);
  return (
    <g>
      {/* 底座与立柱 */}
      <rect x="88" y="128" width="142" height="13" rx="4" fill="#17376F" stroke={C.glassLine} strokeWidth="1.8" />
      <rect x="108" y="36" width="17" height="94" rx="5" fill="#1F4E96" stroke={C.glassLine} strokeWidth="2" />
      <rect x="197" y="36" width="17" height="94" rx="5" fill="#1F4E96" stroke={C.glassLine} strokeWidth="2" />
      {/* 顶部探头（相对伸出） */}
      <rect x="108" y="30" width="44" height="16" rx="5" fill="#25559F" stroke={C.glassLine} strokeWidth="2" />
      <rect x="170" y="30" width="44" height="16" rx="5" fill="#25559F" stroke={C.glassLine} strokeWidth="2" />
      {/* 红外光束 */}
      <line x1="125" y1="62" x2="197" y2="62" stroke={on ? '#FF6B6B' : 'rgba(143,174,224,.35)'} strokeWidth={on ? 2.4 : 1.4} strokeDasharray={on ? '7 4' : '3 5'} opacity={on ? 0.95 : 0.6}>
        {on && <animate attributeName="opacity" values=".95;.5;.95" dur="1.1s" repeatCount="indefinite" />}
      </line>
      <circle cx="141" cy="38" r="4" fill={on ? '#FF6B6B' : '#3A4B6B'} />
      <circle cx="183" cy="38" r="4" fill={on ? '#FF6B6B' : '#3A4B6B'} />
      {/* 遮光片（随挡光时间移动） */}
      <g transform="translate(126 62)">
        <g>
          <rect x="0" y="-18" width={Math.max(5, Math.min(14, v.a * 1.6))} height="36" rx="1.5" fill="rgba(255,196,107,.75)" stroke="#FFE9BE" strokeWidth="1.4" />
          {on && (
            <animateTransform attributeName="transform" type="translate" values="0 0;64 0" dur={`${Math.max(0.45, Math.min(1.6, 0.16 / Math.max(v.b, 0.02) + 0.25))}s`} repeatCount="indefinite" />
          )}
        </g>
      </g>
      {/* 数字计时器 */}
      <rect x="222" y="26" width="86" height="76" rx="9" fill="#143463" stroke={C.glassLine} strokeWidth="2" />
      <rect x="229" y="34" width="72" height="34" rx="5" fill={C.deep} stroke="rgba(95,224,174,.45)" strokeWidth="1.2" />
      <text x="265" y="46" fontSize="8" fill={C.dim} textAnchor="middle">挡光时间</text>
      <text x="265" y="61" fontSize="14" fontWeight="700" fill="#7CF0C8" textAnchor="middle" fontFamily="ui-monospace, Consolas, monospace">{fmt((v.b || 0) * 1000, 1)} ms</text>
      <circle cx="238" cy="82" r="4.6" fill={on ? C.amber : '#51678F'} />
      <circle cx="254" cy="82" r="4.6" fill="#2F5FA8" />
      <circle cx="270" cy="82" r="4.6" fill="#2F5FA8" />
      <text x="292" y="86" fontSize="9" fill={C.cyan} textAnchor="end">v={fmt(vel, 2)} m/s</text>
      <text x="160" y="148" fontSize="10" fill={C.dim} textAnchor="middle">{on ? '红外光束被遮挡时开始计时' : '红外光源已关闭'}</text>
    </g>
  );
}

/* ---------------------------- 铁架台 ---------------------------- */
export function StandSim({ v, out }) {
  const hPx = (Math.max(30, Math.min(80, v.a)) / 80) * 104;
  const rodTop = 134 - hPx;
  const armPx = 18 + ((Math.max(10, Math.min(40, v.b)) - 10) / 30) * 70;
  const armY = rodTop + 12;
  const armEnd = 178 + armPx;
  const locked = v.on;
  return (
    <g>
      {/* 底座 */}
      <rect x="52" y="128" width="212" height="14" rx="4" fill="#1B3A72" stroke="#B7D4FF" strokeWidth="2.2" />
      <rect x="56" y="130" width="204" height="4" rx="2" fill="#fff" opacity=".2" />
      <line x1="58" y1="144" x2="258" y2="144" stroke="rgba(4,14,34,.65)" strokeWidth="2.4" strokeLinecap="round" />
      {/* 立杆 */}
      <rect x="168" y={rodTop} width="10" height={134 - rodTop} rx="2.5" fill="#4F79BD" stroke="#C7DEFF" strokeWidth="1.6" />
      <line x1="171.5" y1={rodTop + 5} x2="171.5" y2="128" stroke="#fff" strokeWidth="1.4" opacity=".22" />
      {/* 十字夹 */}
      <rect x="158" y={armY - 8} width="28" height="20" rx="4" fill="#2F5FA8" stroke="#C7DEFF" strokeWidth="1.6" />
      <circle cx="172" cy={armY + 2} r="4.4" fill={locked ? C.amber : '#51678F'} stroke="#FFE9BE" strokeWidth="1.2" />
      {/* 横杆 */}
      <rect x="186" y={armY - 2} width={armEnd - 186} height="8" rx="3" fill="#4F79BD" stroke="#C7DEFF" strokeWidth="1.6" />
      {/* 铁夹 / 铁圈 */}
      {locked ? (
        <g>
          <path d={`M${armEnd} ${armY + 2} m-10 -9 a10 10 0 1 1 0 18`} fill="none" stroke="#FFC46B" strokeWidth="3.2" strokeLinecap="round" />
          <line x1={armEnd - 4} y1={armY - 7} x2={armEnd + 2} y2={armY + 2} stroke="#FFC46B" strokeWidth="2.4" strokeLinecap="round" />
        </g>
      ) : (
        <g>
          <path d={`M${armEnd} ${armY + 2} m-11 -9 a10 10 0 0 1 19 -2`} fill="none" stroke="#8FAEE0" strokeWidth="3" strokeLinecap="round" />
          <path d={`M${armEnd} ${armY + 2} m-11 9 a10 10 0 0 0 19 1`} fill="none" stroke="#8FAEE0" strokeWidth="3" strokeLinecap="round" />
          <text x={armEnd + 4} y={armY + 6} fontSize="10" fontWeight="700" fill={C.dim}>松开</text>
        </g>
      )}
      {/* 高度标注 */}
      <line x1="146" y1={rodTop} x2="146" y2="128" stroke="rgba(125,181,255,.4)" strokeWidth="1" strokeDasharray="3 4" />
      <text x="140" y={(rodTop + 128) / 2} fontSize="9" fill={C.dim} textAnchor="end">{v.a} cm</text>
    </g>
  );
}
