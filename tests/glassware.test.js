import { describe, it, expect } from 'vitest';
import { EQUIPMENT } from '../src/data/equipment.js';
import { resolveSim } from '../src/engine/simRegistry.js';
import { glasswareModel, isDistinctGlassware, GLASSWARE_MODELS } from '../src/engine/glassware.js';

const EXPECTED = {
  试管: 'test-tube',
  烧杯: 'beaker',
  圆底烧瓶: 'flask-round',
  锥形瓶: 'flask-conical',
  蒸馏烧瓶: 'flask-distill',
  容量瓶: 'volumetric-flask',
  量筒: 'cylinder',
  集气瓶: 'gas-jar',
  玻璃棒: 'glass-rod',
  试管架: 'tube-rack',
  铁架台: 'iron-stand',
  药匙: 'spatula',
  洗气瓶: 'gas-wash',
  干燥管: 'drying-tube',
  启普发生器: 'kipp',
  胶头滴管: 'dropper',
  移液管: 'pipette',
  普通漏斗: 'funnel',
  分液漏斗: 'separatory',
  酸式滴定管: 'burette-acid',
  碱式滴定管: 'burette-base',
  冷凝管: 'condenser',
};

describe('基础化学：每件容器 / 滴管类仪器都有独立模型', () => {
  const chem = EQUIPMENT.filter((e) => e.lab === 'chem-basic');
  const rows = chem.map((e) => ({ name: e.name, ...resolveSim(e) }));

  it('基础化学 22 件容器与取用/分离仪器全部映射到唯一模型（不再共用烧杯或滴管模板）', () => {
    const vesselRows = rows.filter((r) => r.kind === 'vessel' && r.variant !== 'spin' && r.variant !== 'stir');
    expect(vesselRows.length).toBe(Object.keys(EXPECTED).length);
    const found = {};
    for (const r of vesselRows) {
      const model = glasswareModel(r.name, r.variant);
      expect(model, r.name).toBe(EXPECTED[r.name]);
      expect(isDistinctGlassware(r.name, r.variant), r.name).toBe(true);
      expect(GLASSWARE_MODELS, model).toContain(model);
      found[r.name] = model;
    }
    const models = Object.values(found);
    expect(new Set(models).size).toBe(models.length);
  });

  it('名称细分优先级正确（试管架≠试管；蒸馏烧瓶≠圆底烧瓶；分液漏斗≠普通漏斗）', () => {
    expect(glasswareModel('试管架', 'liquid')).toBe('tube-rack');
    expect(glasswareModel('试管', 'liquid')).toBe('test-tube');
    expect(glasswareModel('蒸馏烧瓶', 'liquid')).toBe('flask-distill');
    expect(glasswareModel('圆底烧瓶', 'liquid')).toBe('flask-round');
    expect(glasswareModel('分液漏斗', 'drip')).toBe('separatory');
    expect(glasswareModel('普通漏斗', 'drip')).toBe('funnel');
    expect(glasswareModel('酸式滴定管', 'drip')).toBe('burette-acid');
    expect(glasswareModel('碱式滴定管', 'drip')).toBe('burette-base');
  });

  it('离心机 / 磁力搅拌器不属于玻璃仪器清单；未知器材回退到通用外形', () => {
    expect(isDistinctGlassware('离心机', 'spin')).toBe(false);
    expect(isDistinctGlassware('磁力搅拌器', 'stir')).toBe(false);
    expect(isDistinctGlassware('某种未知器材', 'liquid')).toBe(false);
    expect(glasswareModel('某种未知器材', 'drip')).toBe('drip-generic');
    expect(glasswareModel('某种未知器材', 'gas')).toBe('gas-generic');
    // 生物实验室的移液器也能复用移液管外形
    expect(glasswareModel('移液器', 'drip')).toBe('pipette');
    // 坩埚钳属于热学器具（ThermalSim 渲染），同样复用独立钳形模型
    expect(glasswareModel('坩埚钳', 'liquid')).toBe('tongs');
  });
});
