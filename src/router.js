// 路由解析：仅两个主页面（主页 #/home 与实验室工作区 #/lab/<labId>），
// 兼容旧的 #/<labId>?exp=... 链接与器材总库 #/equipment。
import { LABS } from './data/labs.js';

export const PAGES = ['home', 'lab', 'equipment'];

export function parseHash(hash) {
  const raw = String(hash || '').replace(/^#\/?/, '');
  const [pathPart = '', queryPart = ''] = raw.split('?');
  let segments = [];
  try {
    segments = pathPart.split('/').filter(Boolean).map((s) => decodeURIComponent(s));
  } catch {
    segments = pathPart.split('/').filter(Boolean);
  }
  let params = {};
  try {
    params = Object.fromEntries(new URLSearchParams(queryPart));
  } catch {
    params = {};
  }
  let page = segments[0] || 'home';
  let labId = null;

  if (page === 'lab') {
    labId = segments[1] && LABS[segments[1]] ? segments[1] : null;
    if (!labId) page = 'notfound';
  } else if (LABS[page]) {
    // 旧链接兼容：#/phys-em?exp=hall → #/lab/phys-em
    labId = page;
    page = 'lab';
  } else if (!PAGES.includes(page)) {
    page = 'notfound';
  }
  return { page, labId, params };
}

export function buildHash(target, params = {}) {
  const path = String(target || 'home').replace(/^#?\/?/, '').replace(/\/+$/, '');
  const clean = Object.entries(params || {}).filter(([, v]) => v !== undefined && v !== null && v !== '');
  const qs = new URLSearchParams(clean.map(([k, v]) => [k, String(v)])).toString();
  return `#/${path || 'home'}${qs ? `?${qs}` : ''}`;
}

// 首页/工作区共用的静态链接
export const homeHash = () => buildHash('home');
export const labHash = (labId, params) => buildHash(`lab/${labId}`, params);
