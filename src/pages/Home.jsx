import { useEffect, useMemo } from 'react';
import {
  ArrowRight, ArrowUpRight, Waves, CircuitBoard, Magnet, FlaskConical,
  Factory, Sprout, Microscope, NotebookPen, LibraryBig,
} from 'lucide-react';
import { BrandMark } from '../components/BrandMark.jsx';
import { LAB_ORDER, LABS } from '../data/labs.js';
import { EQUIPMENT } from '../data/equipment.js';
import { useLab } from '../context/LabContext.jsx';

const LAB_ICONS = { Waves, CircuitBoard, Magnet, FlaskConical, Factory, Sprout, Microscope };

function LabEntry({ id, count, onEnter }) {
  const lab = LABS[id];
  const Icon = LAB_ICONS[lab.icon] || FlaskConical;
  return (
    <button
      type="button"
      className="gh-lab-card"
      style={{ '--lab': lab.color, '--lab-soft': lab.soft }}
      onClick={() => onEnter(id)}
      aria-label={`进入${lab.name}`}
    >
      <span className="gh-lab-card-top">
        <span className="gh-lab-icon"><Icon size={24} aria-hidden="true" /></span>
        <span className="gh-lab-subject">{lab.subjectLabel}</span>
      </span>
      <h3>{lab.name}</h3>
      <p>{lab.tagline}</p>
      <span className="gh-lab-foot">
        <span className="gh-lab-meta">器材 {count} 件 · 支持拖拽与设备联动</span>
        <span className="gh-lab-go">进入 <ArrowRight size={15} aria-hidden="true" /></span>
      </span>
    </button>
  );
}

export function Home({ navigate }) {
  const { records, setNotebookOpen } = useLab();
  useEffect(() => { document.title = 'MII Virtual Lab'; }, []);
  const counts = useMemo(() => {
    const map = {};
    for (const e of EQUIPMENT) map[e.lab] = (map[e.lab] || 0) + 1;
    return map;
  }, []);

  return (
    <div className="gh">
      <header className="gh-top">
        <button type="button" className="gh-brand" onClick={() => navigate('home')} aria-label="MII Virtual Lab 主页">
          <BrandMark size={36} />
          <span className="gh-brand-text">
            <strong>MII Virtual Lab</strong>
            <small>虚拟实验室</small>
          </span>
        </button>
        <div className="gh-top-actions">
          <button type="button" className="gh-btn" onClick={() => navigate('equipment')}>
            <LibraryBig size={15} aria-hidden="true" /> <span>器材总库</span>
          </button>
          <button type="button" className="gh-btn" onClick={() => setNotebookOpen(true)} aria-label="打开实验记录本">
            <NotebookPen size={15} aria-hidden="true" /> <span>实验记录本</span>
            <i className="gh-count">{records.length}</i>
          </button>
        </div>
      </header>

      <main className="gh-main">
        <section className="gh-hero" aria-label="MII Virtual Lab">
          <div className="gh-hero-bg" aria-hidden="true">
            <span className="gh-orb gh-orb-1" />
            <span className="gh-orb gh-orb-2" />
            <span className="gh-orb gh-orb-3" />
          </div>
          <h1 className="gh-title">
            <span className="gh-title-mii">MII</span>
            <span className="gh-title-grad">Virtual Lab</span>
          </h1>
        </section>

        <section className="gh-labs" aria-labelledby="gh-labs-title">
          <div className="gh-labs-head">
            <div>
              <div className="gh-eyebrow">LABORATORIES</div>
              <h2 id="gh-labs-title">选择实验室</h2>
            </div>
            <p>进入后左侧按学科分组切换实验室 · 右侧是本实验室器材栏 · 把器材拖到一起即可联动</p>
          </div>
          <div className="gh-lab-grid">
            {LAB_ORDER.map((id) => (
              <LabEntry key={id} id={id} count={counts[id] || 0} onEnter={(labId) => navigate(`lab/${labId}`)} />
            ))}
          </div>
        </section>
      </main>

      <footer className="gh-foot gh-foot-solo">
        <span>made by 2412MII</span>
      </footer>
    </div>
  );
}
