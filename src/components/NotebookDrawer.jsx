import { useEffect } from 'react';
import { X, Download, Trash2, NotebookPen, CheckCircle2 } from 'lucide-react';
import { useLab } from '../context/LabContext.jsx';
import { SUBJECTS } from '../data/equipment.js';

export function NotebookDrawer() {
  const { records, notebookOpen, setNotebookOpen, removeRecord, clearRecords, showToast } = useLab();
  useEffect(() => {
    if (!notebookOpen) return undefined;
    const onKey = (e) => { if (e.key === 'Escape') setNotebookOpen(false); };
    window.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { window.removeEventListener('keydown', onKey); document.body.style.overflow = prev; };
  }, [notebookOpen, setNotebookOpen]);
  if (!notebookOpen) return null;

  const exportRecords = () => {
    if (!records.length) { showToast('记录本为空，暂无可导出的内容', 'info'); return; }
    const blob = new Blob([JSON.stringify({ exportedAt: new Date().toISOString(), app: 'MII Virtual Lab', records }, null, 2)], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = `mii-lab-records-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast(`已导出 ${records.length} 条实验记录`);
  };
  const clearAll = () => {
    if (!records.length) return;
    if (window.confirm('确定清空记录本中的全部实验记录吗？此操作不可撤销。')) clearRecords();
  };

  return (
    <>
      <div className="drawer-scrim" onClick={() => setNotebookOpen(false)} aria-hidden="true" />
      <aside className="drawer" role="dialog" aria-modal="true" aria-label="实验记录本">
        <div className="drawer-head">
          <div>
            <h2>实验记录本</h2>
            <p>共 {records.length} 条记录 · 自动保存在本机浏览器</p>
          </div>
          <button type="button" className="icon-btn" onClick={() => setNotebookOpen(false)} aria-label="关闭记录本"><X size={17} /></button>
        </div>
        <div className="drawer-tools">
          <button type="button" className="btn btn-soft btn-sm" onClick={exportRecords}><Download size={14} />导出 JSON</button>
          <button type="button" className="btn btn-ghost btn-sm" onClick={clearAll} disabled={!records.length}><Trash2 size={14} />清空记录</button>
        </div>
        <div className="drawer-body">
          {records.length === 0 ? (
            <div className="drawer-empty">
              <NotebookPen size={30} />
              <h3>记录本还是空的</h3>
              <p>在任意实验室点击“记录数据”，当前的现象、读数或概率会保存到这里，方便跨实验对比与复习。</p>
            </div>
          ) : records.map((r) => {
            const color = SUBJECTS[r.subject]?.color || '#1F6657';
            const soft = r.subject === 'physics' ? '#EAF1FF' : r.subject === 'chemistry' ? '#FDEEE7' : '#E8F5EE';
            return (
              <article className="record-item" key={r.id}>
                <div className="record-top">
                  <span className="record-subject" style={{ background: soft, color }}>{r.subjectLabel || SUBJECTS[r.subject]?.label || '实验'}</span>
                  <span className="chip chip-neutral">{r.labName}</span>
                  <span className="record-time">{new Date(r.createdAt).toLocaleString('zh-CN', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' })}</span>
                </div>
                <h3>{r.experimentTitle}</h3>
                <p>{r.summary}</p>
                {r.tags?.length > 0 && (
                  <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap', marginTop: 8 }}>
                    {r.tags.map((t) => <span key={t} className="formula-tag">{t}</span>)}
                  </div>
                )}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 9 }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 10.5, color: 'var(--ink-4)' }}><CheckCircle2 size={12} />已记入记录本</span>
                  <button type="button" className="record-del" onClick={() => removeRecord(r.id)} aria-label={`删除记录：${r.experimentTitle}`}><Trash2 size={14} /></button>
                </div>
              </article>
            );
          })}
        </div>
      </aside>
    </>
  );
}
