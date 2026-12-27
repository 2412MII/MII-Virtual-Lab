// 遗传概率引擎：孟德尔杂交、Punnett 方格、自由组合、伴 X 遗传、选择育种、突变与随机抽样。
import { clamp } from './physics.js';

export const SPECIES = {
  pea: {
    id: 'pea', name: '豌豆', latin: 'Pisum sativum', mode: 'autosomal', accent: '#1D8A5B', icon: 'pea',
    genes: [
      { id: 'height', name: '茎高', dom: 'D', rec: 'd', domLabel: '高茎', recLabel: '矮茎', domColor: '#2E8F5B', recColor: '#8CB58C' },
      { id: 'shape', name: '粒形', dom: 'R', rec: 'r', domLabel: '圆粒', recLabel: '皱粒', domColor: '#D9A13D', recColor: '#B8977A' },
    ],
    defaultA: 'DdRr', defaultB: 'DdRr',
    goals: [
      { id: 'none', label: '全保留（自然繁殖）' },
      { id: 'dom0', label: '保留高茎', combo: ['dom', 'any'] },
      { id: 'rec0', label: '保留矮茎', combo: ['rec', 'any'] },
      { id: 'domBoth', label: '保留高茎圆粒', combo: ['dom', 'dom'] },
    ],
    quickCrosses: [
      { label: 'F₁ 自交', a: 'DdRr', b: 'DdRr' },
      { label: '亲本杂交 P→F₁', a: 'DDRR', b: 'ddrr' },
      { label: '测交', a: 'DdRr', b: 'ddrr' },
      { label: '单性状 3:1', a: 'DdRR', b: 'DdRR' },
    ],
    story: '孟德尔选用豌豆：自花传粉、闭花受粉，性状易于区分。',
  },
  corn: {
    id: 'corn', name: '玉米', latin: 'Zea mays', mode: 'autosomal', accent: '#D29A2E', icon: 'corn',
    genes: [
      { id: 'height', name: '株高', dom: 'T', rec: 't', domLabel: '高秆', recLabel: '矮秆', domColor: '#3D8F54', recColor: '#9AB58A' },
      { id: 'kernel', name: '粒色', dom: 'Y', rec: 'y', domLabel: '黄粒', recLabel: '白粒', domColor: '#E3B13C', recColor: '#EFE6CC' },
    ],
    defaultA: 'TtYy', defaultB: 'TtYy',
    goals: [
      { id: 'none', label: '全保留（自然繁殖）' },
      { id: 'dom0', label: '保留高秆', combo: ['dom', 'any'] },
      { id: 'rec0', label: '保留矮秆', combo: ['rec', 'any'] },
      { id: 'dom1', label: '保留黄粒', combo: ['any', 'dom'] },
    ],
    quickCrosses: [
      { label: 'F₁ 自交', a: 'TtYy', b: 'TtYy' },
      { label: '亲本杂交 P→F₁', a: 'TTYY', b: 'ttyy' },
      { label: '测交', a: 'TtYy', b: 'ttyy' },
      { label: '单性状 3:1', a: 'TtYY', b: 'TtYY' },
    ],
    story: '玉米雌雄同株异花，便于人工去雄和定向授粉，是遗传育种的常用材料。',
  },
  fly: {
    id: 'fly', name: '果蝇', latin: 'Drosophila melanogaster', mode: 'xlinked', accent: '#B4533C', icon: 'fruit-fly',
    genes: [
      { id: 'eye', name: '眼色', dom: 'W', rec: 'w', domLabel: '红眼', recLabel: '白眼', domColor: '#C53D33', recColor: '#EFE9DF' },
    ],
    defaultA: 'Ww', defaultB: 'WY',
    femaleGenotypes: ['WW', 'Ww', 'ww'],
    maleGenotypes: ['WY', 'wY'],
    goals: [
      { id: 'none', label: '全保留（自然繁殖）' },
      { id: 'red', label: '保留红眼', eye: 'red' },
      { id: 'white', label: '保留白眼', eye: 'white' },
    ],
    quickCrosses: [
      { label: 'F₁ 互交', a: 'Ww', b: 'WY' },
      { label: '亲本杂交 P→F₁', a: 'WW', b: 'wY' },
      { label: '测交', a: 'Ww', b: 'wY' },
      { label: '隐性雌 × 显性雄', a: 'ww', b: 'WY' },
    ],
    story: '摩尔根在果蝇白眼突变体中证实：控制眼色的基因位于 X 染色体上，Y 染色体上没有其等位基因。',
  },
};

export const SPECIES_LIST = Object.values(SPECIES);

// ------------------------ 基因型工具 ------------------------
export const canonicalPair = (a, b) => (a === a.toUpperCase() ? a + b : b + a);
export const parseAutosomal = (gt) => {
  const out = [];
  for (let i = 0; i < gt.length; i += 2) out.push(gt.slice(i, i + 2));
  return out;
};
export const formatGenotype = (genotype, speciesId) => {
  if (speciesId === 'fly') {
    const sex = genotype.includes('Y') ? '雄' : '雌';
    if (sex === '雄') return `X^${genotype[0]}Y`;
    return `X^${genotype[0]}X^${genotype[1]}`;
  }
  return parseAutosomal(genotype).join('');
};
export const genotypeLongLabel = (genotype, speciesId) => {
  if (speciesId === 'fly') {
    const sex = genotype.includes('Y') ? '雄性' : '雌性';
    return `${formatGenotype(genotype, 'fly')} ${sex}`;
  }
  const cfg = SPECIES[speciesId];
  return parseAutosomal(genotype).map((pair, i) => `${cfg.genes[i].name} ${pair}`).join(' · ');
};

const flipAllele = (ch) => (ch === ch.toUpperCase() ? ch.toLowerCase() : ch.toUpperCase());

/** 配子分布（常染色体） */
export function gametesOf(genotype, speciesId = 'pea') {
  const cfg = SPECIES[speciesId];
  let dist = { '': 1 };
  parseAutosomal(genotype).forEach((pair, idx) => {
    const gene = cfg.genes[idx];
    const [a, b] = pair.split('');
    const options = a === b ? [{ allele: a, p: 1 }] : [{ allele: a, p: 0.5 }, { allele: b, p: 0.5 }];
    const next = {};
    Object.entries(dist).forEach(([prefix, p0]) => {
      options.forEach((o) => { next[prefix + o.allele] = (next[prefix + o.allele] || 0) + p0 * o.p; });
    });
    dist = next;
  });
  return Object.entries(dist).map(([gamete, p]) => ({ gamete, p })).sort((x, y) => y.p - x.p || x.gamete.localeCompare(y.gamete));
}

/** 表现型：统一返回对象数组 */
export function phenotypeOf(genotype, speciesId = 'pea') {
  const cfg = SPECIES[speciesId];
  if (speciesId === 'fly') {
    const sex = genotype.includes('Y') ? 'male' : 'female';
    const alleles = sex === 'male' ? [genotype[0]] : [genotype[0], genotype[1]];
    const red = alleles.includes('W');
    const eye = cfg.genes[0];
    return [
      { gene: 'sex', label: sex === 'female' ? '雌' : '雄', sex, color: sex === 'female' ? '#B4533C' : '#3C5A73' },
      { gene: 'eye', label: red ? eye.domLabel : eye.recLabel, eye: red ? 'red' : 'white', color: red ? eye.domColor : eye.recColor },
    ];
  }
  return parseAutosomal(genotype).map((pair, idx) => {
    const gene = cfg.genes[idx];
    const dominant = pair[0] === gene.dom || pair[1] === gene.dom;
    return { gene: gene.id, label: dominant ? gene.domLabel : gene.recLabel, dominant, color: dominant ? gene.domColor : gene.recColor };
  });
}
export const phenotypeLabel = (phenotypes) => phenotypes.map((p) => p.label).join('·');
export const phenotypeKey = (phenotypes) => phenotypes.map((p) => p.label).join('·');

// ------------------------ 子代分布 ------------------------
export function offspringFromGametes(gametesA, gametesB, speciesId) {
  const nGenes = SPECIES[speciesId].genes.length;
  const dist = {};
  gametesA.forEach((ga) => {
    gametesB.forEach((gb) => {
      const pairs = [];
      for (let i = 0; i < nGenes; i += 1) pairs.push(canonicalPair(ga.gamete[i], gb.gamete[i]));
      const gt = pairs.join('');
      dist[gt] = (dist[gt] || 0) + ga.p * gb.p;
    });
  });
  return distToArray(dist, speciesId);
}
function distToArray(dist, speciesId) {
  return Object.entries(dist).map(([genotype, prob]) => {
    const phenotypes = phenotypeOf(genotype, speciesId);
    return { genotype, prob, phenotypes, phenotypeKey: phenotypeKey(phenotypes) };
  }).sort((a, b) => b.prob - a.prob || a.genotype.localeCompare(b.genotype));
}

/** 两亲本杂交 → 子代分布（支持常染色体与伴 X） */
export function crossDistribution(speciesId, parentA, parentB) {
  if (speciesId === 'fly') return flyOffspring(parentA, parentB);
  const ga = gametesOf(parentA, speciesId);
  const gb = gametesOf(parentB, speciesId);
  return offspringFromGametes(ga, gb, speciesId);
}
function flyOffspring(female, male) {
  const eggs = female[0] === female[1] ? [{ allele: female[0], p: 1 }] : [{ allele: female[0], p: 0.5 }, { allele: female[1], p: 0.5 }];
  const sperm = [{ allele: male[0], p: 0.5, sex: 'female' }, { allele: 'Y', p: 0.5, sex: 'male' }];
  const dist = {};
  eggs.forEach((e) => sperm.forEach((s) => {
    const gt = s.sex === 'female' ? canonicalPair(e.allele, s.allele) : `${e.allele}Y`;
    dist[gt] = (dist[gt] || 0) + e.p * s.p;
  }));
  return distToArray(dist, 'fly');
}

/** Punnett 方格数据：含行/列配子与每个格子的概率、基因型、表现型 */
export function punnettData(speciesId, parentA, parentB) {
  const cfg = SPECIES[speciesId];
  let rows; let cols; let rowTitle; let colTitle;
  if (speciesId === 'fly') {
    rowTitle = '雌配子（卵细胞）';
    colTitle = '雄配子（精子）';
    rows = parentA[0] === parentA[1] ? [{ key: parentA[0], label: parentA[0], p: 1 }] : [{ key: parentA[0], label: parentA[0], p: 0.5 }, { key: parentA[1], label: parentA[1], p: 0.5 }];
    cols = [{ key: 'X', label: `X^${parentB[0]}`, p: 0.5 }, { key: 'Y', label: 'Y', p: 0.5 }];
    const distribution = flyOffspring(parentA, parentB);
    const cells = rows.map((r) => cols.map((c) => {
      const gt = c.key === 'Y' ? `${r.key}Y` : canonicalPair(r.key, parentB[0]);
      const ph = phenotypeOf(gt, 'fly');
      const prob = r.p * c.p;
      return { genotype: gt, genotypeLabel: formatGenotype(gt, 'fly'), phenotypes: ph, phenotypeKey: phenotypeKey(ph), prob, from: `${r.label} × ${c.label}` };
    }));
    return { cfg, rows, cols, rowTitle, colTitle, cells, distribution, phenotypeSummary: summarizePhenotypes(distribution, 'fly'), genotypeSummary: summarizeGenotypes(distribution, 'fly') };
  }
  rowTitle = '父本配子';
  colTitle = '母本配子';
  // 常规：行为父本，列为母本
  const gA = gametesOf(parentA, speciesId);
  const gB = gametesOf(parentB, speciesId);
  rows = gA.map((g) => ({ key: g.gamete, label: g.gamete.split('').join(' '), p: g.p }));
  cols = gB.map((g) => ({ key: g.gamete, label: g.gamete.split('').join(' '), p: g.p }));
  const distribution = offspringFromGametes(gA, gB, speciesId);
  const nGenes = cfg.genes.length;
  const cells = rows.map((r) => cols.map((c) => {
    const pairs = [];
    for (let i = 0; i < nGenes; i += 1) pairs.push(canonicalPair(r.key[i], c.key[i]));
    const gt = pairs.join('');
    const ph = phenotypeOf(gt, speciesId);
    return { genotype: gt, genotypeLabel: genotypeLongLabel(gt, speciesId), phenotypes: ph, phenotypeKey: phenotypeKey(ph), prob: r.p * c.p, from: `${r.key} × ${c.key}` };
  }));
  return { cfg, rows, cols, rowTitle, colTitle, cells, distribution, phenotypeSummary: summarizePhenotypes(distribution, speciesId), genotypeSummary: summarizeGenotypes(distribution, speciesId) };
}

export function summarizePhenotypes(distribution, speciesId) {
  const map = new Map();
  distribution.forEach((item) => {
    const cur = map.get(item.phenotypeKey) || { key: item.phenotypeKey, prob: 0, phenotypes: item.phenotypes, genotypes: [] };
    cur.prob += item.prob;
    cur.genotypes.push(item.genotype);
    map.set(item.phenotypeKey, cur);
  });
  const arr = [...map.values()].sort((a, b) => b.prob - a.prob);
  const min = Math.min(...arr.map((a) => a.prob));
  arr.forEach((p) => {
    p.ratio = p.prob / min;
    p.percent = p.prob * 100;
  });
  return arr;
}
export function summarizeGenotypes(distribution, speciesId) {
  return distribution.map((d) => {
    const pair = speciesId === 'fly' ? d.genotype : parseAutosomal(d.genotype);
    return {
      genotype: d.genotype,
      label: formatGenotype(d.genotype, speciesId),
      longLabel: genotypeLongLabel(d.genotype, speciesId),
      pairs: pair,
      prob: d.prob,
      percent: d.prob * 100,
      phenotypeKey: d.phenotypeKey,
      phenotypes: d.phenotypes,
    };
  });
}
export const formatRatio = (values) => {
  const min = Math.min(...values.filter((v) => v > 1e-9));
  return values.map((v) => {
    const r = v / min;
    return Math.abs(r - Math.round(r)) < 0.02 ? String(Math.round(r)) : r.toFixed(1);
  }).join(' : ');
};

// ------------------------ 选择育种 ------------------------
export function matchesGoal(individual, goal, speciesId) {
  if (!goal || goal.id === 'none') return true;
  if (speciesId === 'fly') {
    const eye = individual.phenotypes.find((p) => p.gene === 'eye')?.eye;
    return eye === goal.eye;
  }
  if (goal.combo) {
    return goal.combo.every((want, idx) => {
      if (want === 'any') return true;
      const ph = individual.phenotypes[idx];
      return want === 'dom' ? ph.dominant : !ph.dominant;
    });
  }
  return true;
}

/** 根据当前群体分布 + 选择目标 → 入选率、入选群体等位基因频率、随机交配后的下一代分布 */
export function selectionStep(distribution, goal, speciesId) {
  const cfg = SPECIES[speciesId];
  const selectedRaw = distribution.filter((d) => matchesGoal(d, goal, speciesId));
  const selectionRate = selectedRaw.reduce((s, d) => s + d.prob, 0);
  const safeSelected = selectionRate > 1e-9 ? selectedRaw : distribution;
  const denom = safeSelected.reduce((s, d) => s + d.prob, 0);
  const selectedDist = safeSelected.map((d) => ({ ...d, rawProb: d.prob, prob: d.prob / denom }));
  let alleleFreq;
  let nextDist;
  if (speciesId === 'fly') {
    let wFemale = 0; let wMale = 0; let pFemale = 0; let pMale = 0; let nF = 0; let nM = 0;
    selectedDist.forEach((d) => {
      if (d.genotype.includes('Y')) { nM += d.prob; pMale += d.prob; if (d.genotype[0] === 'W') wMale += d.prob; }
      else {
        nF += d.prob; pFemale += d.prob;
        wFemale += d.prob * ((d.genotype[0] === 'W' ? 1 : 0) + (d.genotype[1] === 'W' ? 1 : 0));
      }
    });
    const pf = nF > 1e-9 ? wFemale / (2 * nF) : 0.5;
    const pm = nM > 1e-9 ? wMale / nM : 0.5;
    const overallW = (wFemale + wMale) / Math.max(2 * nF + nM, 1e-9);
    alleleFreq = { eye: { W: overallW, w: 1 - overallW, femaleW: pf, maleW: pm, femaleShare: nF, maleShare: nM } };
    const dist = {};
    if (nF > 1e-9) {
      dist.WW = 0.5 * pf * pm;
      dist.Ww = 0.5 * (pf * (1 - pm) + (1 - pf) * pm);
      dist.ww = 0.5 * (1 - pf) * (1 - pm);
    }
    if (nM > 1e-9) {
      dist.WY = 0.5 * pf;
      dist.wY = 0.5 * (1 - pf);
    }
    nextDist = distToArray(Object.fromEntries(Object.entries(dist).filter(([, v]) => v > 1e-9)), 'fly');
  } else {
    alleleFreq = {};
    cfg.genes.forEach((gene, gi) => {
      let domCount = 0;
      selectedDist.forEach((d) => {
        const pair = parseAutosomal(d.genotype)[gi];
        domCount += d.prob * (pair.split('').filter((c) => c === gene.dom).length);
      });
      const p = domCount / 2;
      alleleFreq[gene.id] = { dom: p, rec: 1 - p, [gene.dom]: p, [gene.rec]: 1 - p };
    });
    const dist = {};
    // 各基因独立按 Hardy–Weinberg 平衡组合（忽略连锁）
    const build = (prefix, gi, prob) => {
      if (gi === cfg.genes.length) { dist[prefix] = (dist[prefix] || 0) + prob; return; }
      const gene = cfg.genes[gi];
      const p = alleleFreq[gene.id].dom;
      const q = 1 - p;
      const opts = [
        [gene.dom + gene.dom, p * p],
        [gene.dom + gene.rec, 2 * p * q],
        [gene.rec + gene.rec, q * q],
      ].filter(([, pr]) => pr > 1e-9);
      opts.forEach(([pair, pr]) => build(prefix + pair, gi + 1, prob * pr));
    };
    build('', 0, 1);
    nextDist = distToArray(dist, speciesId);
  }
  return {
    selectionRate,
    selectedDist,
    selectedPercent: selectionRate * 100,
    alleleFreq,
    nextDist,
    nextPhenotypeSummary: summarizePhenotypes(nextDist, speciesId),
    selectedPhenotypeSummary: summarizePhenotypes(selectedDist, speciesId),
  };
}

// ------------------------ 抽样与突变 ------------------------
function mutateGenotype(genotype, speciesId) {
  if (speciesId === 'fly') {
    const arr = genotype.split('');
    const options = arr.map((c, i) => (c === 'W' || c === 'w' ? i : -1)).filter((i) => i >= 0);
    const idx = options[Math.floor(Math.random() * options.length)];
    arr[idx] = flipAllele(arr[idx]);
    return arr.includes('Y') ? arr.join('') : canonicalPair(arr[0], arr[1]);
  }
  const cfg = SPECIES[speciesId];
  const arr = genotype.split('');
  const gi = Math.floor(Math.random() * cfg.genes.length);
  const pos = gi * 2 + Math.floor(Math.random() * 2);
  arr[pos] = flipAllele(arr[pos]);
  const out = [];
  for (let i = 0; i < cfg.genes.length; i += 1) {
    const gene = cfg.genes[i];
    const pair = arr.slice(i * 2, i * 2 + 2);
    const domCount = pair.filter((c) => c === gene.dom).length;
    out.push(domCount === 2 ? gene.dom + gene.dom : domCount === 1 ? gene.dom + gene.rec : gene.rec + gene.rec);
  }
  return out.join('');
}

export function sampleField(distribution, speciesId, n = 24, mutationRate = 0, rng = Math.random) {
  const total = distribution.reduce((s, d) => s + d.prob, 0);
  const cumulative = [];
  let running = 0;
  distribution.forEach((d) => { running += d.prob / total; cumulative.push(running); });
  const out = [];
  for (let i = 0; i < n; i += 1) {
    const r = rng();
    let idx = cumulative.findIndex((c) => r <= c);
    if (idx < 0) idx = distribution.length - 1;
    let base = distribution[idx];
    let mutated = false;
    if (mutationRate > 0 && rng() < mutationRate) {
      const mutatedGt = mutateGenotype(base.genotype, speciesId);
      if (mutatedGt !== base.genotype) {
        mutated = true;
        const phenotypes = phenotypeOf(mutatedGt, speciesId);
        base = { genotype: mutatedGt, prob: 0, phenotypes, phenotypeKey: phenotypeKey(phenotypes) };
      }
    }
    out.push({ id: i, genotype: base.genotype, genotypeLabel: formatGenotype(base.genotype, speciesId), phenotypes: base.phenotypes, phenotypeKey: base.phenotypeKey, mutated });
  }
  return out;
}

export function fieldPhenotypeStats(samples) {
  const map = new Map();
  samples.forEach((s) => {
    const cur = map.get(s.phenotypeKey) || { key: s.phenotypeKey, count: 0, phenotypes: s.phenotypes };
    cur.count += 1;
    map.set(s.phenotypeKey, cur);
  });
  return [...map.values()].sort((a, b) => b.count - a.count).map((x) => ({ ...x, percent: (x.count / Math.max(samples.length, 1)) * 100 }));
}

export function validateGenotype(speciesId, parentKey, genotype) {
  const cfg = SPECIES[speciesId];
  if (speciesId === 'fly') {
    return parentKey === 'female' ? cfg.femaleGenotypes.includes(genotype) : cfg.maleGenotypes.includes(genotype);
  }
  return genotype.length === cfg.genes.length * 2 && parseAutosomal(genotype).every((pair, i) => {
    const gene = cfg.genes[i];
    const s = [...pair].sort().join('');
    return s === [gene.rec, gene.rec].sort().join('') || pair.includes(gene.dom) || s === [gene.dom, gene.dom].sort().join('');
  });
}

// 仅用于单元测试/演示：暴露突变函数
export const mutateGenotypeForTest = (genotype, speciesId) => mutateGenotype(genotype, speciesId);
