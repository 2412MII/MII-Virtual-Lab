import { useEffect, useMemo, useState } from 'react';
import { Search, X, RotateCcw, ArrowUpRight, Atom, FlaskConical, Dna, ShieldAlert, SlidersHorizontal, Layers3, Cable, Sparkles, BookOpen, Check } from 'lucide-react';
import { EQUIPMENT, EQUIPMENT_STATS, SAFETY_LEVELS, SUBJECTS } from '../data/equipment.js';
import { getLabMeta } from '../data/labs.js';

export const equipmentIconUrl = (icon) => `${import.meta.env.BASE_URL}equipment-icons/${icon}.svg`;

const SUBJECT_ICONS = { physics: Atom, chemistry: FlaskConical, biology: Dna };
const SAFETY_TONE = { 常规: 'good', 注意: 'warn', 高危: 'danger' };
const SUBJECT_ORDER = { physics: 0, chemistry: 1, biology: 2 };

function EquipImage({ item, size = 46, className = '' }) {
  const [failed, setFailed] = useState(false);
  const icon = failed ? 'placeholder' : item.icon;
  return (
    <img
      className={`equip-img ${className}`}
      src={equipmentIconUrl(icon)}
      alt={failed ? `器材贴图缺失占位图：${item.name}` : item.iconAlt}
      width={size}
      height={size}
      loading="lazy"
      draggable={false}
      onError={() => setFailed(true)}
    />
  );
}

function DetailStat({ icon: Icon, label, children }) {
  return (
    <div className="equip-detail-block">
      <div className="equip-detail-label"><Icon size={14} aria-hidden="true" />{label}</div>
      <div className="equip-detail-content">{children}</div>
    </div>
  );
}

function EquipmentModal({ item, onClose, navigate }) {
  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { window.removeEventListener('keydown', onKey); document.body.style.overflow = prev; };
  }, [onClose]);
  if (!item) return null;
  const lab = getLabMeta(item.lab);
  const SubjIcon = SUBJECT_ICONS[item.subject];
  const paramEntries = Object.entries(item.parameters || {});
  return (
    <div className="modal-scrim" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="equip-modal" role="dialog" aria-modal="true" aria-label={`${item.name} 器材详情`}>
        <div className="equip-modal-head">
          <div className="equip-modal-icon"><EquipImage item={item} size={68} /></div>
          <div className="equip-modal-title">
            <div className="equip-modal-tags">
              <span className={`chip chip-${item.subject === 'physics' ? 'accent' : item.subject === 'chemistry' ? 'danger' : 'good'}`}><SubjIcon size={12} />{item.subjectLabel}</span>
              <span className="chip chip-neutral">{item.category}</span>
              <span className={`chip chip-${SAFETY_TONE[item.safety]}`}><ShieldAlert size={12} />安全等级：{item.safety}</span>
              <span className="chip chip-neutral">{item.effectType === '专项绑定' ? '专项实验效果' : '通用交互模板'}</span>
            </div>
            <h2>{item.name}</h2>
            <p>{item.description}</p>
          </div>
          <button type="button" className="icon-btn equip-modal-close" onClick={onClose} aria-label="关闭器材详情"><X size={18} /></button>
        </div>
        <div className="equip-modal-body">
          <div className="equip-detail-grid">
            <DetailStat icon={SlidersHorizontal} label="器材参数">
              <dl className="param-list">{paramEntries.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
            </DetailStat>
            <DetailStat icon={Cable} label="可连接接口">
              <div className="tag-list">{item.interfaces.map((x) => <span key={x} className="soft-tag"><Cable size={11} />{x}</span>)}</div>
            </DetailStat>
            <DetailStat icon={Sparkles} label="可产生的实验效果">
              <ul className="effect-list">{item.effects.map((x) => <li key={x}><span className="effect-check"><Check size={11} /></span>{x}</li>)}</ul>
            </DetailStat>
            <DetailStat icon={Layers3} label="适用实验类型">
              <div className="tag-list">{item.experimentTypes.map((x) => <span key={x} className="soft-tag">{x}</span>)}</div>
            </DetailStat>
          </div>
          <div className="equip-resource-note">
            <img src={equipmentIconUrl('placeholder')} alt="贴图缺失时使用的占位 SVG" width="26" height="26" />
            <div>
              <strong>贴图资源</strong>
              <span>{item.icon}.svg · 随包提供的 SVG 线稿资源，含 alt 文本；若资源缺失自动回退到 placeholder.svg。</span>
            </div>
          </div>
        </div>
        <div className="equip-modal-foot">
          <span>已绑定实验台：<strong>{lab.name}</strong></span>
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" className="btn btn-ghost" onClick={onClose}>关闭</button>
            <button type="button" className="btn btn-primary" onClick={() => { onClose(); navigate(item.lab); }}>去实验室使用 <ArrowUpRight size={15} /></button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function EquipmentLibrary({ navigate }) {
  const [query, setQuery] = useState('');
  const [subject, setSubject] = useState('all');
  const [category, setCategory] = useState('all');
  const [safety, setSafety] = useState('all');
  const [type, setType] = useState('all');
  const [selectedId, setSelectedId] = useState(null);

  const categories = useMemo(() => {
    const pool = subject === 'all' ? EQUIPMENT : EQUIPMENT.filter((e) => e.subject === subject);
    return [...new Set(pool.map((e) => e.category))];
  }, [subject]);

  useEffect(() => {
    if (category !== 'all' && !categories.includes(category)) setCategory('all');
  }, [category, categories]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return EQUIPMENT.filter((e) => {
      if (subject !== 'all' && e.subject !== subject) return false;
      if (category !== 'all' && e.category !== category) return false;
      if (safety !== 'all' && e.safety !== safety) return false;
      if (type !== 'all' && !e.experimentTypes.includes(type)) return false;
      if (q) {
        const hay = [e.name, e.category, e.description, e.subjectLabel, ...e.effects, ...e.interfaces, ...e.experimentTypes, ...Object.entries(e.parameters || {}).flat()].join(' ').toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    }).sort((a, b) => SUBJECT_ORDER[a.subject] - SUBJECT_ORDER[b.subject] || a.category.localeCompare(b.category, 'zh-Hans-CN'));
  }, [query, subject, category, safety, type]);

  const hasFilter = query.trim() || subject !== 'all' || category !== 'all' || safety !== 'all' || type !== 'all';
  const reset = () => { setQuery(''); setSubject('all'); setCategory('all'); setSafety('all'); setType('all'); };
  const selected = EQUIPMENT.find((e) => e.id === selectedId) || null;

  return (
    <div className="equipment-page">
      <header className="equip-hero">
        <div>
          <div className="eyebrow"><span className="eyebrow-line" />EQUIPMENT LIBRARY</div>
          <h1>器材总库</h1>
          <p>覆盖高中物理、化学、生物必修与选择性必修常见实验器材。每件器材都有完整参数、接口与实验效果绑定——在实验台上，它们会真正“产生现象”。</p>
        </div>
        <div className="equip-hero-stats">
          <div><strong>{EQUIPMENT_STATS.total}</strong><span>件器材</span></div>
          <div><strong>{EQUIPMENT_STATS.physics}</strong><span>物理</span></div>
          <div><strong>{EQUIPMENT_STATS.chemistry}</strong><span>化学</span></div>
          <div><strong>{EQUIPMENT_STATS.biology}</strong><span>生物</span></div>
        </div>
      </header>

      <section className="card equip-toolbar">
        <div className="equip-search-row">
          <label className="equip-search">
            <Search size={17} aria-hidden="true" />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="搜索器材名称、效果、参数，例如：发生装置、偏转、pH、显微镜…" aria-label="搜索器材" />
            {query && <button type="button" onClick={() => setQuery('')} aria-label="清空搜索"><X size={15} /></button>}
          </label>
          <div className="subject-filter" role="group" aria-label="按学科筛选">
            <button type="button" className={subject === 'all' ? 'is-active' : ''} onClick={() => setSubject('all')}>全部 <small>{EQUIPMENT_STATS.total}</small></button>
            {Object.entries(SUBJECTS).map(([key, s]) => {
              const Icon = SUBJECT_ICONS[key];
              const count = EQUIPMENT.filter((e) => e.subject === key).length;
              return <button type="button" key={key} className={subject === key ? 'is-active' : ''} onClick={() => setSubject(key)}><Icon size={14} />{s.label} <small>{count}</small></button>;
            })}
          </div>
        </div>
        <div className="equip-filter-row">
          <label><span>器材类别</span><select value={category} onChange={(e) => setCategory(e.target.value)} aria-label="按类别筛选"><option value="all">全部类别</option>{categories.map((c) => <option key={c} value={c}>{c}</option>)}</select></label>
          <label><span>安全等级</span><select value={safety} onChange={(e) => setSafety(e.target.value)} aria-label="按安全等级筛选"><option value="all">全部等级</option>{SAFETY_LEVELS.map((s) => <option key={s} value={s}>{s}</option>)}</select></label>
          <label><span>实验类型</span><select value={type} onChange={(e) => setType(e.target.value)} aria-label="按实验类型筛选"><option value="all">全部类型</option>{EQUIPMENT_STATS.experimentTypes.map((t) => <option key={t} value={t}>{t}</option>)}</select></label>
          <div className="equip-result"><strong>{filtered.length}</strong> 件器材{hasFilter ? '符合条件' : '全部收录'}</div>
          <button type="button" className="btn btn-ghost btn-sm" onClick={reset} disabled={!hasFilter}><RotateCcw size={14} />重置筛选</button>
        </div>
      </section>

      {filtered.length === 0 ? (
        <div className="card equip-empty">
          <div className="equip-empty-icon"><Search size={24} /></div>
          <h3>没有找到匹配的器材</h3>
          <p>尝试减少筛选条件，或换一个关键词。当前库共收录 {EQUIPMENT_STATS.total} 件器材。</p>
          <button type="button" className="btn btn-primary" onClick={reset}><RotateCcw size={15} />清空条件，查看全部</button>
        </div>
      ) : (
        <div className="equip-grid">
          {filtered.map((item) => {
            const SubjIcon = SUBJECT_ICONS[item.subject];
            return (
              <button type="button" key={item.id} className={`equip-card subj-${item.subject}`} onClick={() => setSelectedId(item.id)}>
                <div className="equip-card-top">
                  <span className="equip-icon-box"><EquipImage item={item} size={44} /></span>
                  <span className={`chip chip-${SAFETY_TONE[item.safety]}`}>{item.safety}</span>
                </div>
                <div className="equip-card-cat"><SubjIcon size={12} />{item.subjectLabel} · {item.category}</div>
                <h3>{item.name}</h3>
                <p className="equip-card-effect">{item.effects[0]}</p>
                <div className="equip-card-tags">
                  {item.interfaces.slice(0, 2).map((x) => <span key={x}>{x}</span>)}
                  {item.interfaces.length > 2 && <span>+{item.interfaces.length - 2}</span>}
                  <span className={item.effectType === '专项绑定' ? 'special' : ''}>{item.effectType}</span>
                </div>
                <div className="equip-card-foot"><span>{item.experimentTypes.slice(0, 2).join(' · ')}</span><ArrowUpRight size={15} /></div>
              </button>
            );
          })}
        </div>
      )}

      <div className="equip-footnote">
        <span><BookOpen size={14} /> 器材数据与实验台引擎共用同一份字段结构：参数、接口、效果绑定。</span>
        <span>缺少贴图时自动显示 placeholder.svg 占位图，清单见 <code>public/equipment-icons/manifest.json</code>。</span>
      </div>

      {selected && <EquipmentModal key={selected.id} item={selected} onClose={() => setSelectedId(null)} navigate={navigate} />}
    </div>
  );
}
