import { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, CheckCircle2, Compass, Info } from 'lucide-react';
import { LabProvider, useLab } from './context/LabContext.jsx';
import { NotebookDrawer } from './components/NotebookDrawer.jsx';
import { Home } from './pages/Home.jsx';
import { EquipmentLibrary } from './pages/EquipmentLibrary.jsx';
import { LabWorkbench } from './pages/LabWorkbench.jsx';
import { parseHash, buildHash } from './router.js';
import { EQUIPMENT_STATS } from './data/equipment.js';

function NotFound({ navigate }) {
  return (
    <div className="nf-wrap">
      <div className="nf-card">
        <span className="nf-icon"><Compass size={26} /></span>
        <h1>没有找到这个页面</h1>
        <p>链接可能已失效。MII Virtual Lab 只有两个主页面：主页与实验室工作区。</p>
        <button type="button" className="wb-btn wb-btn-primary" onClick={() => navigate('home')}>
          <ArrowLeft size={15} /> 返回主页
        </button>
      </div>
    </div>
  );
}

function AppInner() {
  const [route, setRoute] = useState(() => ({ ...parseHash(window.location.hash), nonce: 0 }));
  const { toast } = useLab();

  useEffect(() => {
    const onHash = () => setRoute((prev) => ({ ...parseHash(window.location.hash), nonce: prev.nonce + 1 }));
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [route.page, route.labId, route.nonce]);

  const navigate = useCallback((target, params = {}) => {
    const hash = buildHash(target, params);
    if (hash === window.location.hash) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    window.location.hash = hash;
  }, []);

  const { page, labId } = route;

  return (
    <div className="app-dark">
      {page === 'home' && <Home navigate={navigate} />}
      {page === 'lab' && labId && (
        <LabWorkbench
          key={`${labId}-${route.nonce}`}
          labId={labId}
          navigate={navigate}
        />
      )}
      {page === 'equipment' && (
        <div className="util-page">
          <div className="util-bar">
            <button type="button" className="gh-btn" onClick={() => navigate('home')}>
              <ArrowLeft size={15} /> 返回主页
            </button>
            <strong className="util-bar-title">器材总库</strong>
            <span className="util-bar-note">全部 {EQUIPMENT_STATS.total} 件器材 · 参数 / 接口 / 实验效果绑定</span>
          </div>
          <div className="lab-sheet util-sheet">
            <EquipmentLibrary navigate={navigate} />
          </div>
        </div>
      )}
      {page === 'notfound' && <NotFound navigate={navigate} />}

      <NotebookDrawer />
      {toast && (
        <div className={`toast tone-${toast.tone}`} role="status">
          {toast.tone === 'info' ? <Info size={15} /> : <CheckCircle2 size={15} />}
          {toast.message}
        </div>
      )}
    </div>
  );
}

export function App() {
  return (
    <LabProvider>
      <AppInner />
    </LabProvider>
  );
}
