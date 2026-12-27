import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';

const LabContext = createContext(null);
const STORAGE_KEY = 'mii-virtual-lab:records:v1';

function loadRecords() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function LabProvider({ children }) {
  const [records, setRecords] = useState(loadRecords);
  const [notebookOpen, setNotebookOpen] = useState(false);
  const [toast, setToast] = useState(null);
  const timerRef = useRef(null);

  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(records.slice(0, 120))); } catch { /* 忽略隐私模式写入失败 */ }
  }, [records]);
  useEffect(() => () => clearTimeout(timerRef.current), []);

  const showToast = useCallback((message, tone = 'success') => {
    setToast({ message, tone, id: Date.now() });
    clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => setToast(null), 2600);
  }, []);

  const addRecord = useCallback((record) => {
    const item = {
      id: `rec-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      createdAt: new Date().toISOString(),
      ...record,
    };
    setRecords((prev) => [item, ...prev].slice(0, 120));
    showToast('实验记录已保存到记录本');
    return item;
  }, [showToast]);

  const removeRecord = useCallback((id) => setRecords((prev) => prev.filter((r) => r.id !== id)), []);
  const clearRecords = useCallback(() => { setRecords([]); showToast('记录本已清空', 'info'); }, [showToast]);

  const value = useMemo(() => ({
    records, addRecord, removeRecord, clearRecords, notebookOpen, setNotebookOpen, toast, showToast,
  }), [records, addRecord, removeRecord, clearRecords, notebookOpen, toast, showToast]);

  return <LabContext.Provider value={value}>{children}</LabContext.Provider>;
}

export function useLab() {
  const ctx = useContext(LabContext);
  if (!ctx) throw new Error('useLab must be used inside LabProvider');
  return ctx;
}
