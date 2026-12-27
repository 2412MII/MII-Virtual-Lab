// 实验室元数据：导航、首页卡片与顶部面包屑共用。
export const LABS = {
  'phys-wave': {
    id: 'phys-wave', subject: 'physics', subjectLabel: '物理', name: '声光热力实验室', short: '声光热力',
    icon: 'Waves', color: '#5B9BFF', soft: 'rgba(91, 155, 255, .16)',
    tagline: '看见声波，追踪光线，读懂热与力',
    description: '内置物理引擎，把声波、几何光学、热学、理想气体与经典力学实验变成可调参数、实时求解的交互探究台。',
    highlights: ['凸透镜成像', '音叉与驻波', '比热容与热传导', '单摆 · 弹簧振子 · 斜面碰撞'],
    experimentCount: 8,
  },
  'phys-electric': {
    id: 'phys-electric', subject: 'physics', subjectLabel: '物理', name: '电学实验室', short: '电学',
    icon: 'CircuitBoard', color: '#5B9BFF', soft: 'rgba(91, 155, 255, .16)',
    tagline: '电流、电场与电磁转换，一屏推演',
    description: '从伏安法测电阻到电容器充放电、电磁感应与变压器整流，电路求解器实时更新电表偏转、灯泡亮度与波形。',
    highlights: ['伏安法测电阻', '电容器充放电', '电磁感应', '变压器与桥式整流'],
    experimentCount: 4,
  },
  'phys-em': {
    id: 'phys-em', subject: 'physics', subjectLabel: '物理', name: '电磁学实验室', short: '电磁学',
    icon: 'Magnet', color: '#5B9BFF', soft: 'rgba(91, 155, 255, .16)',
    tagline: '自由设置磁场，观察场与运动的耦合',
    description: '磁场控制台可调磁感应强度、方向、均匀性与时变方式；拖动场源对象，实时观察磁感线、粒子轨迹与感应电流。',
    highlights: ['磁感线与场源', '回旋加速器', '安培力', '电磁感应 · 霍尔效应'],
    experimentCount: 6,
  },
  'chem-basic': {
    id: 'chem-basic', subject: 'chemistry', subjectLabel: '化学', name: '基础化学实验室', short: '基础化学',
    icon: 'FlaskConical', color: '#FF9166', soft: 'rgba(255, 145, 102, .16)',
    tagline: '拖一瓶试剂，看现象即时发生',
    description: '由反应规则引擎驱动，自由混合试剂或完成滴定、电化学、酯化与溶液配制，实时呈现颜色、沉淀、气体、pH、电导率与温度。',
    highlights: ['自由反应台', '酸碱中和滴定', '原电池与电解池', '乙酸乙酯制备 · 溶液配制'],
    experimentCount: 5,
  },
  'chem-industry': {
    id: 'chem-industry', subject: 'chemistry', subjectLabel: '化学', name: '化工生产实验室', short: '化工生产',
    icon: 'Factory', color: '#FF9166', soft: 'rgba(255, 145, 102, .16)',
    tagline: '在流程图上调参数，做物料衡算',
    description: '用反应器、精馏塔、换热器与吸收塔的简化模型，模拟合成氨、硫酸、氯碱、石油分馏、酯化与尿素生产。',
    highlights: ['合成氨', '接触法制硫酸', '氯碱工业', '石油分馏 · 尿素合成'],
    experimentCount: 6,
  },
  'bio-farm': {
    id: 'bio-farm', subject: 'biology', subjectLabel: '生物', name: '遗传农场', short: '遗传农场',
    icon: 'Sprout', color: '#4AD8A6', soft: 'rgba(74, 216, 166, .16)',
    tagline: '在农田里验证孟德尔与摩尔根',
    description: '遗传概率引擎支持豌豆、玉米与果蝇杂交，自动生成 Punnett 方格、表型比例，并模拟选择育种、突变与世代统计。',
    highlights: ['豌豆 · 玉米杂交', '果蝇伴 X 遗传', '选择育种', '突变与世代统计'],
    experimentCount: 3,
  },
  'bio-micro': {
    id: 'bio-micro', subject: 'biology', subjectLabel: '生物', name: '基础生物实验室', short: '生物实验',
    icon: 'Microscope', color: '#4AD8A6', soft: 'rgba(74, 216, 166, .16)',
    tagline: '从细胞到分子，把生命过程放大',
    description: '显微观察、质壁分离、酶活性、光合呼吸、DNA 提取与 PCR 电泳、微生物培养计数，现象与曲线同步呈现。',
    highlights: ['显微镜观察', '质壁分离与复原', '酶活性 · 光合呼吸', 'DNA · PCR电泳 · 微生物计数'],
    experimentCount: 6,
  },
};

export const LAB_GROUPS = [
  { subject: 'physics', label: '物理', en: 'PHYSICS', color: '#5B9BFF', note: '力学 · 声光热 · 电学 · 电磁学', labs: ['phys-wave', 'phys-electric', 'phys-em'] },
  { subject: 'chemistry', label: '化学', en: 'CHEMISTRY', color: '#FF9166', note: '无机 · 有机 · 电化学 · 化工流程', labs: ['chem-basic', 'chem-industry'] },
  { subject: 'biology', label: '生物', en: 'BIOLOGY', color: '#4AD8A6', note: '遗传育种 · 细胞生理 · 分子与微生物', labs: ['bio-farm', 'bio-micro'] },
];

export const LAB_ORDER = ['phys-wave', 'phys-electric', 'phys-em', 'chem-basic', 'chem-industry', 'bio-farm', 'bio-micro'];

export const getLabMeta = (id) => LABS[id] || LABS['phys-wave'];
