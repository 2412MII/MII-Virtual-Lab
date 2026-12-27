import { useMemo } from 'react';
import {
  SIM_SPECS, simulate, getControls, getToggle, defaultParams,
} from '../engine/simRegistry.js';
import { circuitControlKeys, circuitReadouts, circuitUsesToggle, classifyCircuit } from '../engine/circuit.js';
import { PHYSICS_RENDERERS } from './sims/PhysicsSims.jsx';
import { CHEM_RENDERERS } from './sims/ChemSims.jsx';
import { BIO_RENDERERS } from './sims/BioSims.jsx';

const RENDERERS = { ...PHYSICS_RENDERERS, ...CHEM_RENDERERS, ...BIO_RENDERERS };

function formatControl(c, val) {
  const stepStr = String(c.step);
  const decimals = stepStr.includes('.') ? stepStr.split('.')[1].length : 0;
  const shown = Number.isFinite(val) ? Number(val).toFixed(decimals) : val;
  return `${shown}${c.unit ? ` ${c.unit}` : ''}`;
}

function safeValues(sim, values) {
  const spec = SIM_SPECS[sim?.kind];
  if (!spec || !sim) return {};
  return { ...defaultParams(sim.kind, sim.variant), ...(values || {}) };
}

// 设备本体：直接在画布上渲染实时 SVG 装置（无卡片、无边框），link 承载来自其他设备的联动信息（含电学电路实测结果 link.circuit）。
export function SimStage({ sim, values, link = null }) {
  const spec = SIM_SPECS[sim?.kind];
  const safe = useMemo(
    () => safeValues(sim, values),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [spec, sim?.kind, sim?.variant, values],
  );
  if (!spec || !sim) return null;
  const out = simulate(sim, safe);
  const Renderer = RENDERERS[sim.kind];
  const tag = sim.tag || '';
  return (
    <div className="sim sim-device">
      <div
        className="sim-stage"
        role="img"
        aria-label={`${tag || sim.title}设备（拖动设备本身摆放，点击后在下方属性面板调节参数）`}
      >
        <svg viewBox="0 0 320 152" preserveAspectRatio="xMidYMid meet" aria-hidden="true" focusable="false">
          {Renderer ? <Renderer variant={sim.variant} v={safe} out={out} compact={false} tag={tag} link={link} /> : null}
        </svg>
      </div>
    </div>
  );
}

// 属性面板：选中设备后显示读数、滑杆与开关（电学元件接入导线后改为电路实测读数，并只保留影响电路的参数）
export function SimPanel({ sim, values, onParam, equip = null, net = null, wired = false }) {
  const spec = SIM_SPECS[sim?.kind];
  const safe = useMemo(
    () => safeValues(sim, values),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [spec, sim?.kind, sim?.variant, values],
  );
  if (!spec || !sim) return null;
  const out = simulate(sim, safe);
  const circuitMode = Boolean(wired && net && sim.kind === 'circuit' && equip);
  const circReadouts = circuitMode ? circuitReadouts(equip, sim, net) : null;
  const readouts = circReadouts || out.readouts;
  const cls = circuitMode ? classifyCircuit(equip) : null;
  let controls = getControls(sim);
  if (circuitMode) {
    const allowed = circuitControlKeys(equip);
    controls = controls.filter((c) => allowed.includes(c.key));
  }
  const tg = getToggle(sim);
  const showToggle = Boolean(tg) && (!circuitMode || circuitUsesToggle(equip));
  const on = tg ? Boolean(safe[tg.key]) : false;
  const toggleLabel = circuitMode && cls === 'diode' ? '接入方向' : (tg ? tg.label : '');
  const toggleOnText = circuitMode && cls === 'diode' ? '正向接入' : (tg ? tg.on : '');
  const toggleOffText = circuitMode && cls === 'diode' ? '反向接入' : (tg ? tg.off : '');
  return (
    <div className="sim-panel" data-circuit-mode={circuitMode ? 'true' : 'false'}>
      <div className="sim-readouts" aria-live="polite">
        {readouts.map((r) => (
          <div className="sim-readout" key={r.label}>
            <span>{r.label}</span>
            <strong>{r.value}{r.unit ? <small>{r.unit}</small> : null}</strong>
          </div>
        ))}
      </div>
      <div className="sim-controls">
        {controls.map((c) => {
          const val = safe[c.key];
          const pct = Math.max(0, Math.min(100, ((val - c.min) / (c.max - c.min)) * 100));
          return (
            <label className="sim-slider" key={c.key}>
              <span className="sim-slider-top">
                <span>{c.label}</span>
                <b>{formatControl(c, val)}</b>
              </span>
              <input
                type="range"
                min={c.min}
                max={c.max}
                step={c.step}
                value={val}
                style={{ '--pct': `${pct}%` }}
                onChange={(e) => onParam(c.key, Number(e.target.value))}
                aria-label={c.label}
              />
            </label>
          );
        })}
        {showToggle ? (
          <div className="sim-toggle-row">
            <span>{toggleLabel}</span>
            <button
              type="button"
              role="switch"
              aria-checked={on}
              aria-label={toggleLabel}
              className={`sim-toggle ${on ? 'is-on' : ''}`}
              onClick={() => onParam(tg.key, !on)}
            >
              <i aria-hidden="true" />{on ? toggleOnText : toggleOffText}
            </button>
          </div>
        ) : null}
      </div>
    </div>
  );
}
