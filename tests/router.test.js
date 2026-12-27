import { describe, it, expect } from 'vitest';
import { parseHash, buildHash } from '../src/router.js';

describe('路由：主页 + 实验室双页', () => {
  it('空 hash 落到主页', () => {
    expect(parseHash('').page).toBe('home');
    expect(parseHash('#/').page).toBe('home');
  });

  it('解析 #/home 与 #/equipment', () => {
    expect(parseHash('#/home').page).toBe('home');
    expect(parseHash('#/equipment').page).toBe('equipment');
  });

  it('解析 #/lab/<labId> 与查询参数', () => {
    const r = parseHash('#/lab/phys-em?exp=hall');
    expect(r.page).toBe('lab');
    expect(r.labId).toBe('phys-em');
    expect(r.params.exp).toBe('hall');
  });

  it('非法实验室 id 落到 notfound', () => {
    expect(parseHash('#/lab/unknown').page).toBe('notfound');
    expect(parseHash('#/whatever').page).toBe('notfound');
  });

  it('兼容旧链接 #/<labId>?exp=...', () => {
    const r = parseHash('#/bio-farm?exp=pea');
    expect(r.page).toBe('lab');
    expect(r.labId).toBe('bio-farm');
    expect(r.params.exp).toBe('pea');
  });

  it('buildHash 生成并过滤空参数', () => {
    expect(buildHash('home')).toBe('#/home');
    expect(buildHash('lab/chem-basic')).toBe('#/lab/chem-basic');
    expect(buildHash('lab/chem-basic', { exp: 'titration', empty: '' })).toBe('#/lab/chem-basic?exp=titration');
  });

  it('parseHash 与 buildHash 互逆', () => {
    const hash = buildHash('lab/phys-wave', { exp: 'lens' });
    const r = parseHash(hash);
    expect(r).toMatchObject({ page: 'lab', labId: 'phys-wave', params: { exp: 'lens' } });
  });
});
