/**
 * 车载 3K OLED 双联屏光影装置 - 四大高颜值浪漫奇境生成器 (v3 女生审美高定版)
 * 四大场景均为高出片率、强少女心与高级浪漫美学设计，且轮廓结构一眼区分：
 * 01 · 流金星缎 (ribbon) : 黑金高奢风 —— 镂空三重香槟金流体缎带 + 垂坠水晶珠帘 + 星环涟漪
 * 02 · 童话雪林 (forest) : 治愈冬夜风 —— 三棵厚白积雪冷杉松林 + 绵延白雪山丘 + 暖黄钨丝球灯
 * 03 · 冰雪极光 (aurora) : 冰雪奇缘风 —— 蒂芙尼冰蓝水晶羽树 + 法式垂弧珍珠花环 + 六角冰晶雪花法阵 + 漫天极光绸缎
 * 04 · 绯粉蝴蝶 (pinkBow): 少女心天花板 —— 树顶巨型 3D 飘带蝴蝶结与垂地长丝带 + 奶油粉白蓬松树身 + 升空星愿浮灯
 */

export const THEMES = [
  {
    id: 'starRingAmber',
    name: '香槟流金',
    code: 'AU-01',
    barGradient: 'linear-gradient(90deg, #ffb84d 0%, #fff1c9 55%, #c97324 100%)',
    accent: '#ffd485',
    palette: [
      [2.65, 1.72, 0.68], // 0: 主体香槟流金
      [3.65, 2.95, 1.75], // 1: 高光铂金丝带
      [1.45, 0.72, 0.25], // 2: 暖棕深金内衬
      [3.95, 1.45, 0.65], // 3: 暖橘星火点缀
      [3.65, 3.52, 3.30], // 4: 纯净钻白星芒
    ],
    starColor: [4.8, 3.8, 2.1],
    ringColor: [3.6, 2.7, 1.45],
  },
  {
    id: 'emeraldGold',
    name: '松林雪翡',
    code: 'EM-02',
    barGradient: 'linear-gradient(90deg, #19b36b 0%, #e9fff2 52%, #f5be58 100%)',
    accent: '#6ee7b7',
    palette: [
      [0.24, 1.78, 0.82],
      [3.25, 2.32, 0.82],
      [0.12, 0.88, 0.42],
      [3.65, 0.85, 0.68],
      [3.45, 3.58, 3.72],
    ],
    starColor: [4.4, 3.4, 1.4],
    ringColor: [2.4, 3.0, 2.7],
  },
  {
    id: 'glacierAurora',
    name: '冰雪极光',
    code: 'EL-03',
    barGradient: 'linear-gradient(90deg, #38bdf8 0%, #a78bfa 52%, #5eead4 100%)',
    accent: '#7dd3fc',
    palette: [
      [0.22, 2.15, 3.65], // 0: 浓郁蒂芙尼冰雪蓝
      [3.10, 3.55, 4.10], // 1: 璀璨钻石珍珠链
      [0.14, 0.78, 2.55], // 2: 皇家冰川深蓝
      [2.45, 0.85, 3.65], // 3: 梦幻极光紫粉绸缎
      [3.55, 3.85, 4.20], // 4: 纯净六角霜雪白
    ],
    starColor: [2.8, 4.2, 5.0],
    ringColor: [1.2, 3.2, 4.4],
  },
  {
    id: 'roseChampagne',
    name: '樱粉蝴蝶',
    code: 'PK-04',
    barGradient: 'linear-gradient(90deg, #ff5fa2 0%, #ffd6e7 50%, #ffe4a3 100%)',
    accent: '#f472b6',
    palette: [
      [3.25, 0.68, 1.58], // 0: 纯正浓郁樱花少女粉（防 ACES 泛白）
      [3.85, 3.05, 1.95], // 1: 珍珠香槟金巨型蝴蝶结丝带
      [2.05, 0.32, 0.98], // 2: 玫瑰丝绒深粉立体层次
      [3.85, 1.45, 2.35], // 3: 蜜桃亮粉星光
      [3.90, 3.65, 3.78], // 4: 奶油珍珠白挂链
    ],
    starColor: [4.6, 3.2, 3.6],
    ringColor: [3.6, 1.45, 2.25],
  },
  {
    id: 'violetNebula',
    name: '星黛紫梦',
    code: 'VN-05',
    barGradient: 'linear-gradient(90deg, #c084fc 0%, #f472b6 52%, #fde68a 100%)',
    accent: '#d8b4fe',
    palette: [
      [2.05, 1.28, 3.25],
      [3.35, 2.45, 1.55],
      [1.12, 0.58, 2.15],
      [3.25, 1.35, 2.55],
      [3.55, 3.35, 3.95],
    ],
    starColor: [4.1, 3.2, 4.8],
    ringColor: [2.8, 1.9, 3.9],
  },
  {
    id: 'rainbowFestive',
    name: '缤纷圣诞',
    code: 'RB-06',
    barGradient: 'linear-gradient(90deg, #ff3b5c 0%, #ffd166 25%, #06d6a0 52%, #38bdf8 76%, #c084fc 100%)',
    accent: '#ff6b8b',
    palette: [
      [0.25, 2.35, 1.25], // 0: 翠绿松枝
      [3.95, 0.55, 0.85], // 1: 圣诞正红彩灯
      [3.85, 2.75, 0.55], // 2: 暖金铃铛
      [0.45, 2.25, 3.95], // 3: 冰蓝星光
      [3.25, 1.15, 3.85], // 4: 紫罗兰霓虹
    ],
    starColor: [4.8, 3.8, 1.8],
    ringColor: [3.8, 1.2, 2.4],
  },
  {
    id: 'macaronDream',
    name: '糖果马卡龙',
    code: 'MC-07',
    barGradient: 'linear-gradient(90deg, #ff7eb6 0%, #ffe066 28%, #72efdd 56%, #74c0fc 80%, #d0bfff 100%)',
    accent: '#72efdd',
    palette: [
      [3.55, 1.15, 2.25], // 0: 草莓马卡龙粉
      [0.85, 3.15, 2.55], // 1: 薄荷绿
      [3.85, 3.15, 1.15], // 2: 奶油柠檬黄
      [0.95, 2.45, 3.85], // 3: 晴空蓝
      [2.65, 1.85, 3.85], // 4: 香芋紫
    ],
    starColor: [4.6, 3.9, 2.8],
    ringColor: [1.8, 3.5, 3.6],
  },
];

export const SHAPES = [
  { id: 'ribbon',  index: '01', name: '流金星缎', desc: '黑金高奢 · 镂空三重缎带与水晶帘', defaultTheme: 'starRingAmber' },
  { id: 'forest',  index: '02', name: '童话雪林', desc: '北海道冬夜 · 三松雪丘与暖黄串灯', defaultTheme: 'emeraldGold' },
  { id: 'aurora',  index: '03', name: '冰雪极光', desc: '艾莎奇缘 · 垂弧珍珠链与冰晶雪花阵', defaultTheme: 'glacierAurora' },
  { id: 'pinkBow', index: '04', name: '绯粉蝴蝶', desc: '公主少女心 · 巨型蝴蝶结长飘带与浮灯', defaultTheme: 'roseChampagne' },
];

export const QUALITY_LEVELS = {
  ultra3k: { id: 'ultra3k', name: '3K 满血', maxDpr: 2.0, bloomScale: 0.5, activeRatio: 1.0 },
  balanced: { id: 'balanced', name: '双屏稳帧', maxDpr: 1.5, bloomScale: 0.4, activeRatio: 0.8 },
};

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function sampleSnowPine(rand, cx, cz, baseY, height, baseRadius, tiers) {
  const TAU = Math.PI * 2;
  const t = rand();
  const tierIdx = Math.min(tiers - 1, Math.floor(t * tiers));
  const branchCount = Math.max(5, Math.round(11 - tierIdx * 0.9));
  const bIdx = Math.floor(rand() * branchCount);
  const branchAzimuth = (bIdx / branchCount) * TAU + tierIdx * 0.62;

  const along = Math.pow(rand(), 0.58);
  const tierProgress = tierIdx / tiers;
  const tierMaxR = Math.pow(1.0 - tierProgress * 0.88, 0.82) * baseRadius;
  const r = along * tierMaxR;
  const tierTopY = baseY + (tierIdx + 0.82) * (height / tiers);
  const droop = Math.pow(along, 1.45) * (height / tiers) * 0.62;
  const isSnowCap = rand() < (0.42 * along + 0.12);
  const thickness = (1.0 - along * 0.55) * 0.11;
  const yOffset = isSnowCap ? (0.03 + rand() * 0.045) : ((rand() - 0.5) * thickness);
  const spreadAng = branchAzimuth + (rand() - 0.5) * (0.42 * (0.35 + along));

  return {
    x: cx + r * Math.cos(spreadAng),
    y: tierTopY - droop + yOffset,
    z: cz + r * Math.sin(spreadAng),
    isSnowCap,
  };
}

export function buildParticleBuffers(totalCount = 60000) {
  const rand = mulberry32(20261225);
  const TAU = Math.PI * 2;

  const posRibbon = new Float32Array(totalCount * 3);
  const posForest = new Float32Array(totalCount * 3);
  const posAurora = new Float32Array(totalCount * 3);
  const posPinkBow = new Float32Array(totalCount * 3);
  const posNebula = new Float32Array(totalCount * 3);
  const meta = new Float32Array(totalCount * 4); // [role, size, phase, kind]

  for (let i = 0; i < totalCount; i++) {
    const i3 = i * 3;
    const i4 = i * 4;
    const phase = rand() * TAU;

    if (i < 40000) {
      let role = 0.0;
      let size = 1.0;
      let kind = 0.0;

      // ==================== 01 · 流金星缎 (黑金高奢镂空三重缎带 + 水晶珠帘) ====================
      if (i < 26000) {
        const ribbonId = i % 3;
        const u = i / 26000;
        const y = -1.72 + u * 3.92;
        const baseR = Math.pow(1.0 - u, 0.82) * 1.78 + 0.05;
        const ang = u * TAU * 3.35 + (ribbonId * TAU) / 3.0;
        const ribbonWidth = (1.0 - u * 0.65) * 0.24;
        const across = (rand() - 0.5) * ribbonWidth;
        const edgeHighlight = Math.abs(across) > ribbonWidth * 0.36;

        posRibbon[i3] = (baseR + across * 0.35) * Math.cos(ang);
        posRibbon[i3 + 1] = y + across * 0.85;
        posRibbon[i3 + 2] = (baseR + across * 0.35) * Math.sin(ang);

        role = edgeHighlight ? 1.0 : (ribbonId === 0 ? 0.0 : (ribbonId === 1 ? 1.0 : 3.0));
        size = edgeHighlight ? (1.45 + rand() * 0.9) : (0.85 + rand() * 0.65);
        kind = edgeHighlight ? 1.0 : 0.0;
      } else if (i < 34000) {
        const tasselIdx = (i - 26000) % 160;
        const tu = tasselIdx / 160;
        const ribbonId = tasselIdx % 3;
        const anchorY = -1.45 + tu * 3.45;
        const anchorR = Math.pow(1.0 - tu, 0.82) * 1.76 + 0.06;
        const anchorAng = tu * TAU * 3.35 + (ribbonId * TAU) / 3.0;
        const dropFrac = rand();
        const dropLen = 0.22 + (1.0 - tu) * 0.38;

        posRibbon[i3] = anchorR * Math.cos(anchorAng);
        posRibbon[i3 + 1] = anchorY - dropFrac * dropLen;
        posRibbon[i3 + 2] = anchorR * Math.sin(anchorAng);
        role = dropFrac > 0.88 ? 4.0 : 1.0;
        size = dropFrac > 0.88 ? 2.2 : 0.9;
        kind = 1.0;
      } else if (i < 37800) {
        const orbIdx = i % 55;
        const orbRand = mulberry32(9000 + orbIdx);
        const ou = Math.pow(orbRand(), 0.75) * 0.88;
        const oy = -1.55 + ou * 3.4;
        const orad = orbRand() * Math.pow(1.0 - ou, 0.85) * 1.15;
        const oang = orbRand() * TAU;
        const subR = Math.pow(rand(), 0.5) * 0.085;
        const st = rand() * TAU, sp = Math.acos(2 * rand() - 1);
        posRibbon[i3] = orad * Math.cos(oang) + subR * Math.sin(sp) * Math.cos(st);
        posRibbon[i3 + 1] = oy + subR * Math.cos(sp);
        posRibbon[i3 + 2] = orad * Math.sin(oang) + subR * Math.sin(sp) * Math.sin(st);
      } else {
        const dirT = rand() * TAU;
        const dirP = Math.acos(2 * rand() - 1);
        const spike = Math.pow(Math.abs(Math.cos(dirT * 2.0) * Math.sin(dirP * 2.0)), 0.28);
        const sr = Math.pow(rand(), 1.5) * 0.56 * (0.25 + 1.05 * spike);
        posRibbon[i3] = sr * Math.sin(dirP) * Math.cos(dirT);
        posRibbon[i3 + 1] = 2.42 + sr * Math.cos(dirP) * 1.25;
        posRibbon[i3 + 2] = sr * Math.sin(dirP) * Math.sin(dirT);
        role = 5.0;
        size = 1.65 + rand() * 1.3;
        kind = 1.0;
      }

      // ==================== 02 · 童话雪林 (三棵大锯齿积雪冷杉 + 雪丘森林) ====================
      if (i < 24500) {
        const p = sampleSnowPine(rand, 0.0, 0.0, -1.82, 4.15, 1.92, 7);
        posForest[i3] = p.x; posForest[i3 + 1] = p.y; posForest[i3 + 2] = p.z;
      } else if (i < 31500) {
        const p = sampleSnowPine(rand, -2.18, -0.65, -1.84, 2.48, 1.08, 5);
        posForest[i3] = p.x; posForest[i3 + 1] = p.y; posForest[i3 + 2] = p.z;
      } else if (i < 37800) {
        const p = sampleSnowPine(rand, 2.12, -0.55, -1.86, 2.15, 0.96, 5);
        posForest[i3] = p.x; posForest[i3 + 1] = p.y; posForest[i3 + 2] = p.z;
      } else if (i > 39100) {
        const a = rand() * TAU;
        const r = Math.pow(rand(), 1.8) * 0.36;
        posForest[i3] = r * Math.cos(a);
        posForest[i3 + 1] = 2.46 + (rand() - 0.5) * 0.32;
        posForest[i3 + 2] = r * Math.sin(a);
      } else {
        const bulbIdx = i % 48;
        const bRand = mulberry32(4400 + bulbIdx);
        const bt = bRand() * 0.85;
        const by = -1.55 + bt * 3.5;
        const br = Math.pow(1.0 - bt, 0.82) * 1.68;
        const bang = bRand() * TAU;
        posForest[i3] = br * Math.cos(bang) + (rand() - 0.5) * 0.05;
        posForest[i3 + 1] = by + (rand() - 0.5) * 0.05;
        posForest[i3 + 2] = br * Math.sin(bang) + (rand() - 0.5) * 0.05;
      }

      // ==================== 03 · 冰雪极光 (艾莎水晶天鹅绒羽树 + 法式垂弧珍珠链 + 漫天彩色极光绸缎！) ====================
      if (i < 17500) {
        // 柔美向上微翘的天鹅绒水晶羽枝（蓬松通透、无生硬棱角）
        const t = Math.pow(rand(), 0.75);
        const y = -1.78 + t * 3.92;
        const coneR = Math.pow(1.0 - t, 0.84) * 1.58;
        const plumeIdx = i % 16;
        const baseA = (plumeIdx / 16) * TAU + t * 2.2;
        const radFrac = Math.pow(rand(), 0.48);
        const r = coneR * radFrac;
        // 羽尖轻盈向上微挑（像天鹅白羽）
        const featherLift = Math.pow(radFrac, 2.2) * 0.16;
        const a = baseA + (rand() - 0.5) * 0.45;
        posAurora[i3] = r * Math.cos(a);
        posAurora[i3 + 1] = y + featherLift;
        posAurora[i3 + 2] = r * Math.sin(a);
      } else if (i < 26500) {
        // 迪士尼城堡同款「6 层法式悬链垂弧珍珠花环 (Catenary Pearl Garlands ︶︶︶)」！
        const ringCount = 6;
        const ringIdx = i % ringCount;
        const ringT = 0.10 + (ringIdx / ringCount) * 0.76;
        const ringY = -1.68 + ringT * 3.85;
        const ringR = Math.pow(1.0 - ringT, 0.84) * 1.62 + 0.06;
        const ang = rand() * TAU;
        const scallops = 7.0; // 每圈 7 道优雅弧形垂帘
        const sag = Math.pow(Math.abs(Math.cos(ang * scallops * 0.5)), 1.35) * (0.24 * (1.0 - ringT * 0.45));
        const bulge = 1.0 + 0.04 * Math.sin(ang * scallops);

        posAurora[i3] = ringR * bulge * Math.cos(ang) + (rand() - 0.5) * 0.025;
        posAurora[i3 + 1] = ringY - sag + (rand() - 0.5) * 0.025;
        posAurora[i3 + 2] = ringR * bulge * Math.sin(ang) + (rand() - 0.5) * 0.025;
      } else if (i < 37200) {
        // 环绕树后远景夜空的巨幅「北极光竖琴光幕」(z 严格位于 -1.85 ~ -2.85，与树体完全分离零穿插！)
        const band = i % 2;
        const u = rand();
        const ax = (u - 0.5) * 7.2;
        const waveZ = -2.25 + Math.sin(u * Math.PI * 2.4 + band * 1.3) * 0.42;
        const verticalPleat = Math.pow(rand(), 1.75);
        const baseArchY = 0.75 + Math.sin(u * Math.PI) * 0.92 + Math.sin(u * 7.0 + band) * 0.22;
        const ay = baseArchY + verticalPleat * 1.65;

        posAurora[i3] = ax;
        posAurora[i3 + 1] = ay;
        posAurora[i3 + 2] = waveZ;
      } else {
        // 树顶精致六角冰雪皇冠晶星
        const branch = i % 6;
        const bAng = (branch / 6) * TAU;
        const armR = rand() * 0.48;
        const subTwig = rand() < 0.45 ? ((rand() - 0.5) * 0.18 * (1.0 - armR)) : 0.0;
        posAurora[i3] = armR * Math.cos(bAng) - subTwig * Math.sin(bAng);
        posAurora[i3 + 1] = 2.34 + armR * Math.sin(bAng) + subTwig * Math.cos(bAng);
        posAurora[i3 + 2] = (rand() - 0.5) * 0.06;
      }

      // ==================== 04 · 绯粉蝴蝶 (圆润水滴双耳高定丝绸蝴蝶结 + 垂地燕尾长飘带 + 浓郁樱花粉蓬松树) ====================
      if (i < 21500) {
        const tiers = 9.0;
        const t = Math.pow(rand(), 0.72);
        const tierIdx = Math.floor(t * tiers);
        const tierFrac = (t * tiers) - tierIdx;
        const y = -1.78 + t * 3.58; // 树尖收在 +1.80，给树顶巨型蝴蝶结留出完美皇冠位
        const puff = 1.0 + 0.15 * Math.sin(tierFrac * Math.PI);
        const maxR = Math.pow(1.0 - t * 0.90, 0.82) * 1.64 * puff;
        const shell = 0.52 + 0.48 * Math.pow(rand(), 0.35);
        const ang = rand() * TAU;
        const ruffle = 1.0 + 0.06 * Math.sin(ang * 8.0 + tierIdx);

        posPinkBow[i3] = maxR * shell * ruffle * Math.cos(ang);
        posPinkBow[i3 + 1] = y;
        posPinkBow[i3 + 2] = maxR * shell * ruffle * Math.sin(ang);
      } else if (i < 26500) {
        const u = (i - 21500) / 5000;
        const y = -1.62 + u * 3.28;
        const r = Math.pow(1.0 - u * 0.90, 0.82) * 1.70;
        const ang = u * TAU * 4.2;
        const sag = Math.abs(Math.sin(ang * 3.5)) * 0.13;
        posPinkBow[i3] = r * Math.cos(ang) + (rand() - 0.5) * 0.03;
        posPinkBow[i3 + 1] = y - sag + (rand() - 0.5) * 0.03;
        posPinkBow[i3 + 2] = r * Math.sin(ang) + (rand() - 0.5) * 0.03;
      } else if (i < 33200) {
        // 圆润饱满伯努利双纽线 (Lemniscate / Dior Satin Bow) 3D 丝绸蝴蝶结双耳！外缘天然圆弧绝无生硬切边！
        const local = i - 26500;
        if (local < 750) {
          const th = rand() * TAU, ph = Math.acos(2 * rand() - 1);
          const kr = Math.pow(rand(), 0.42) * 0.17;
          posPinkBow[i3] = kr * Math.sin(ph) * Math.cos(th);
          posPinkBow[i3 + 1] = 1.98 + kr * Math.cos(ph) * 0.95;
          posPinkBow[i3 + 2] = 0.22 + kr * Math.sin(ph) * Math.sin(th) * 0.85;
        } else {
          const side = local % 2 === 0 ? 1 : -1;
          // 参数 t ∈ [0, 2π] 闭合圆润花瓣耳环：x = sin(t/2), y = sin(t)*0.5 -> 在外侧平滑圆润闭合！
          const tLoop = rand() * TAU;
          const fill = 0.35 + 0.65 * Math.pow(rand(), 0.38); // 边缘浓密高亮 + 丝绸面柔光填充
          const reach = Math.sin(tLoop * 0.5); // 0 -> 1 -> 0
          const lobeY = Math.sin(tLoop) * 0.46;
          const tiltAngle = 0.18 * side; // 双耳俏皮微扬

          const lx = side * (0.08 + reach * 0.94);
          const ly = lobeY * fill + reach * 0.14;
          const lz = 0.20 + Math.sin(tLoop * 0.5) * (1.0 - Math.abs(lobeY)) * 0.22;

          posPinkBow[i3] = lx * Math.cos(tiltAngle) - ly * Math.sin(tiltAngle);
          posPinkBow[i3 + 1] = 1.98 + lx * Math.sin(tiltAngle) + ly * Math.cos(tiltAngle);
          posPinkBow[i3 + 2] = lz;
        }
      } else if (i < 38600) {
        const side = i % 2 === 0 ? 1 : -1;
        const s = rand();
        let widthAcross = (rand() - 0.5) * 2.0;
        if (s > 0.90 && Math.abs(widthAcross) < (s - 0.90) * 9.5) {
          widthAcross = widthAcross >= 0 ? 0.88 : -0.88;
        }
        const halfW = 0.12 + s * 0.10;
        const y = 1.92 - s * 3.52;
        const outSpan = 0.15 + Math.pow(s, 0.78) * 1.84 + Math.sin(s * 7.2) * 0.11;
        const waveZ = 0.26 + Math.cos(s * 6.5) * 0.20 + (1.0 - s) * 0.10;

        posPinkBow[i3] = side * outSpan + widthAcross * halfW * 0.75;
        posPinkBow[i3 + 1] = y + widthAcross * halfW * 0.25;
        posPinkBow[i3 + 2] = waveZ + widthAcross * 0.06;
      } else {
        // 围绕粉树缓缓漂浮的 28 盏暖金浪漫许愿星灯 (Floating Wish Lanterns)
        const lanIdx = i % 28;
        const lRand = mulberry32(7700 + lanIdx);
        const la = lRand() * TAU;
        const lr = 1.65 + lRand() * 1.35;
        const ly = -1.35 + lRand() * 3.65;
        const sub = Math.pow(rand(), 0.5) * 0.075;
        const st = rand() * TAU, sp = Math.acos(2 * rand() - 1);
        posPinkBow[i3] = lr * Math.cos(la) + sub * Math.sin(sp) * Math.cos(st);
        posPinkBow[i3 + 1] = ly + sub * Math.cos(sp) * 1.25;
        posPinkBow[i3 + 2] = lr * Math.sin(la) + sub * Math.sin(sp) * Math.sin(st);
      }

      // 设置粒子着色角色与尺寸（保证蝴蝶结与珍珠花环高亮璀璨！）
      if (i >= 26500 && i < 38600) {
        // 在 03(极光光幕) 与 04(巨型蝴蝶结+长飘带) 中均为高光丝带/极光主角色
        role = (i % 5 === 0) ? 4.0 : 1.0;
        size = 1.28 + rand() * 0.95;
        kind = 1.0;
      } else if (i >= 38600) {
        role = 5.0;
        size = 1.75 + rand() * 1.25;
        kind = 1.0;
      } else if (i >= 17500 && i < 26500) {
        // 在 03(法式珍珠花环) 与 04(珍珠挂链) 中呈现璀璨珍珠钻白/流金
        role = (i % 3 === 0) ? 4.0 : 1.0;
        size = 1.25 + rand() * 0.85;
        kind = 1.0;
      }

      meta[i4] = role;
      meta[i4 + 1] = size;
      meta[i4 + 2] = phase;
      meta[i4 + 3] = kind;
    } else if (i < 47000) {
      // ==================== 四大场景专属地面美学底座 ====================
      const localIdx = i - 40000;
      const isHighlight = localIdx < 2400;
      const ang = rand() * TAU;

      // 01 流金星缎：理想星环涟漪底座
      const rRib = isHighlight ? (1.96 + (rand() - 0.5) * 0.045) : (0.55 + Math.floor(rand() * 6) * 0.28 + (rand() - 0.5) * 0.03);
      posRibbon[i3] = rRib * Math.cos(ang);
      posRibbon[i3 + 1] = -1.86 + (rand() - 0.5) * 0.02;
      posRibbon[i3 + 2] = rRib * Math.sin(ang);

      // 02 童话雪林：起伏白雪丘陵大地
      const fx = (rand() - 0.5) * 7.8;
      const fz = -3.2 + rand() * 5.6;
      const hillY = -1.88 + 0.19 * Math.sin(fx * 1.15) * Math.cos(fz * 1.25) + 0.08 * Math.cos(fx * 2.4 - fz);
      posForest[i3] = fx; posForest[i3 + 1] = hillY; posForest[i3 + 2] = fz;

      // 03 冰雪极光：冰封镜面湖星尘光环 + 六角冰晶碎钻散落
      const petal6 = 1.0 + 0.18 * Math.cos(ang * 6.0);
      const rAur = (isHighlight ? 2.08 : (0.45 + Math.pow(rand(), 0.7) * 2.45)) * petal6;
      posAurora[i3] = rAur * Math.cos(ang);
      posAurora[i3 + 1] = -1.87 + (rand() - 0.5) * 0.02;
      posAurora[i3 + 2] = rAur * Math.sin(ang);

      // 04 绯粉蝴蝶：法式蕾丝波浪花边星光裙摆底座 (8 瓣花边蕾丝光池！)
      const lace = 1.0 + 0.12 * Math.abs(Math.sin(ang * 6.0));
      const laceRing = isHighlight ? 2.05 : (0.55 + Math.floor(rand() * 5) * 0.36);
      const rBow = laceRing * lace + (rand() - 0.5) * 0.05;
      posPinkBow[i3] = rBow * Math.cos(ang);
      posPinkBow[i3 + 1] = -1.86 + (rand() - 0.5) * 0.02;
      posPinkBow[i3 + 2] = rBow * Math.sin(ang);

      meta[i4] = isHighlight ? 6.0 : 4.0;
      meta[i4 + 1] = isHighlight ? (1.35 + rand() * 0.9) : (0.78 + rand() * 0.65);
      meta[i4 + 2] = phase;
      meta[i4 + 3] = 3.0;
    } else if (i < 52000) {
      // 大气飘雪与粉金花瓣雨（完整覆盖 32:9 主副双联屏 [-5.8, +14.6] 全画幅）
      const sx = -5.8 + rand() * 20.4;
      const sy = -2.5 + rand() * 6.2;
      const sz = -3.6 + rand() * 6.4;

      posRibbon[i3]  = sx; posRibbon[i3 + 1]  = sy; posRibbon[i3 + 2]  = sz;
      posForest[i3]  = sx; posForest[i3 + 1]  = sy; posForest[i3 + 2]  = sz;
      posAurora[i3]  = sx; posAurora[i3 + 1]  = sy; posAurora[i3 + 2]  = sz;
      posPinkBow[i3] = sx; posPinkBow[i3 + 1] = sy; posPinkBow[i3 + 2] = sz;

      meta[i4] = (i % 3 === 0) ? 1.0 : 4.0;
      meta[i4 + 1] = 0.75 + Math.pow(rand(), 2.0) * 1.5;
      meta[i4 + 2] = phase;
      meta[i4 + 3] = 2.0;
    } else {
      // 32:9 副驾右屏梦幻延展画卷（右屏可视域 [4.52, 14.26]，视觉正中心 9.35）
      const local = (i - 52000) / 8000;
      let rx, ry, rz, cRole, sz;

      if (local < 0.48) {
        const u = local / 0.48;
        rx = 3.2 + u * 11.0 + (rand() - 0.5) * 0.25;
        rz = -1.4 + Math.sin(u * Math.PI * 2.4) * 1.15 + (rand() - 0.5) * 0.35;
        const curtain = Math.pow(rand(), 1.4);
        ry = 1.05 + Math.sin(u * Math.PI * 3.2) * 0.45 + curtain * 1.5;
        cRole = curtain < 0.28 ? 5.0 : (u % 0.24 > 0.12 ? 1.0 : 0.0);
        sz = 1.1 + (1.0 - curtain) * 1.35;
      } else {
        const isSecond = local > 0.75;
        const cx = isSecond ? 10.95 : 7.45;
        const cz = isSecond ? -0.7 : -0.4;
        const p = sampleSnowPine(rand, cx, cz, -1.85, isSecond ? 2.55 : 2.0, isSecond ? 1.05 : 0.86, 5);
        rx = p.x; ry = p.y; rz = p.z;
        cRole = p.isSnowCap ? 4.0 : (rand() < 0.35 ? 1.0 : 0.0);
        sz = p.isSnowCap ? 1.35 : 0.95 + rand() * 0.75;
      }

      posRibbon[i3]  = rx; posRibbon[i3 + 1]  = ry; posRibbon[i3 + 2]  = rz;
      posForest[i3]  = rx; posForest[i3 + 1]  = ry; posForest[i3 + 2]  = rz;
      posAurora[i3]  = rx; posAurora[i3 + 1]  = ry; posAurora[i3 + 2]  = rz;
      posPinkBow[i3] = rx; posPinkBow[i3 + 1] = ry; posPinkBow[i3 + 2] = rz;

      meta[i4] = cRole;
      meta[i4 + 1] = sz;
      meta[i4 + 2] = phase;
      meta[i4 + 3] = 4.0;
    }

    const armIdx = i % 4;
    const galR = 0.3 + Math.pow(rand(), 0.58) * 5.8;
    const armAngle = (armIdx / 4) * TAU + galR * 1.15 + (rand() - 0.5) * (0.52 + galR * 0.12);
    const galY = (rand() - 0.5) * (1.75 / (0.45 + galR * 0.45)) + Math.sin(armAngle * 2.0) * 0.22;
    const xCenterOffset = i >= 52000 ? 9.35 : 0.0;
    posNebula[i3] = xCenterOffset + galR * Math.cos(armAngle);
    posNebula[i3 + 1] = 0.2 + galY;
    posNebula[i3 + 2] = galR * Math.sin(armAngle);
  }

  return {
    totalCount,
    posRibbon,
    posForest,
    posAurora,
    posPinkBow,
    posNebula,
    meta,
  };
}

/**
 * 为「03 · 冰雪极光」构建迪士尼《冰雪奇缘》艾莎同款地面旋转「六角冰晶雪花蕾丝法阵」(gl.LINES)
 * 精致对称的六出冰晶花纹缓慢旋转在树底冰面上，极其唯美梦幻！
 */
export function buildElsaSnowflakeLaceLines() {
  const verts = [];
  const TAU = Math.PI * 2;
  const y = -1.85;
  const pushEdge = (x1, z1, x2, z2, intensity = 1.0) => {
    verts.push(x1, y, z1, intensity, x2, y, z2, intensity);
  };

  // 12 道冰晶雪花对称主轴与树枝状分叉蕨叶 (Dendritic Snowflake Arms)
  const arms = 6;
  const maxR = 2.28;
  for (let k = 0; k < arms; k++) {
    const a = (k / arms) * TAU;
    const ca = Math.cos(a), sa = Math.sin(a);
    pushEdge(0, 0, maxR * ca, maxR * sa, 1.35);

    // 每条主冰晶轴上的 4 对精致 60 度雪花分叉羽枝
    const stops = [0.68, 1.12, 1.56, 1.94];
    const lens = [0.36, 0.52, 0.44, 0.26];
    for (let j = 0; j < stops.length; j++) {
      const bx = stops[j] * ca;
      const bz = stops[j] * sa;
      for (const sign of [-1, 1]) {
        const fa = a + sign * (Math.PI / 3);
        pushEdge(bx, bz, bx + lens[j] * Math.cos(fa), bz + lens[j] * Math.sin(fa), 1.05);
      }
    }
  }

  // 内外双层六角星冰晶蕾丝连线
  for (const rad of [0.88, 1.48, 2.12]) {
    const segs = rad > 2.0 ? 72 : 12;
    for (let s = 0; s < segs; s++) {
      const a0 = (s / segs) * TAU;
      const a1 = ((s + 1) / segs) * TAU;
      const r0 = segs === 12 && s % 2 === 1 ? rad * 0.76 : rad;
      const r1 = segs === 12 && (s + 1) % 2 === 1 ? rad * 0.76 : rad;
      pushEdge(r0 * Math.cos(a0), r0 * Math.sin(a0), r1 * Math.cos(a1), r1 * Math.sin(a1), 0.85);
    }
  }

  return new Float32Array(verts);
}

export function rasterizeTextToPoints(text, maxPoints = 3200) {
  const clean = (text || '平安喜乐').trim().slice(0, 14);
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 300;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  const fontSize = clean.length <= 4 ? 156 : clean.length <= 8 ? 112 : 82;
  ctx.font = `900 ${fontSize}px "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 9;
  ctx.lineJoin = 'round';
  ctx.strokeText(clean, canvas.width / 2, canvas.height / 2);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(clean, canvas.width / 2, canvas.height / 2);

  const img = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
  const candidates = [];
  const step = 2;
  for (let y = 1; y < canvas.height - 1; y += step) {
    for (let x = 1; x < canvas.width - 1; x += step) {
      const idx = (y * canvas.width + x) * 4 + 3;
      if (img[idx] > 115) {
        const isEdge =
          img[((y - 1) * canvas.width + x) * 4 + 3] < 90 ||
          img[((y + 1) * canvas.width + x) * 4 + 3] < 90 ||
          img[(y * canvas.width + x - 1) * 4 + 3] < 90 ||
          img[(y * canvas.width + x + 1) * 4 + 3] < 90;
        const nx = ((x - canvas.width / 2) / (canvas.height / 2)) * 0.96;
        const ny = ((canvas.height / 2 - y) / (canvas.height / 2)) * 0.96;
        candidates.push({ nx, ny, isEdge });
      }
    }
  }

  if (candidates.length === 0) return [];

  const edges = candidates.filter((c) => c.isEdge);
  const fills = candidates.filter((c) => !c.isEdge);
  const picked = [];

  const edgeQuota = Math.min(edges.length, Math.floor(maxPoints * 0.28));
  for (let i = 0; i < edgeQuota; i++) {
    picked.push(edges[Math.floor((i / edgeQuota) * edges.length)]);
  }
  const fillQuota = Math.min(fills.length, maxPoints - picked.length);
  for (let i = 0; i < fillQuota; i++) {
    picked.push(fills[Math.floor((i / fillQuota) * fills.length)]);
  }

  return picked;
}

function sampleCanvasArt(drawFn, width, height, step, maxPts, scale) {
  const c = document.createElement('canvas');
  c.width = width;
  c.height = height;
  const ctx = c.getContext('2d');
  drawFn(ctx, width, height);
  const data = ctx.getImageData(0, 0, width, height).data;
  const pts = [];
  for (let y = 0; y < height; y += step) {
    for (let x = 0; x < width; x += step) {
      const i = (y * width + x) * 4;
      const a = data[i + 3];
      if (a > 100) {
        pts.push({
          x: ((x - width / 2) / (height / 2)) * scale,
          y: ((height / 2 - y) / (height / 2)) * scale,
          r: data[i] / 255,
          g: data[i + 1] / 255,
          b: data[i + 2] / 255,
        });
      }
    }
  }
  if (pts.length <= maxPts) return pts;
  const out = [];
  for (let i = 0; i < maxPts; i++) {
    out.push(pts[Math.floor((i / maxPts) * pts.length)]);
  }
  return out;
}

/**
 * 精绘高密度发光粒子版「飞翔圣诞天马」与「圣诞双铃铛蝴蝶结」
 */
export function buildChristmasSkyArt() {
  // 1) 飞翔的圣诞天马（优雅贝塞尔曲线轮廓 + 实心流金粒子）
  const pegasus = sampleCanvasArt((ctx) => {
    ctx.save();
    ctx.translate(160, 145);
    // 流线型马身与优雅弧颈、马首
    ctx.fillStyle = '#ffe5a3';
    ctx.beginPath();
    ctx.moveTo(-68, 12);
    ctx.bezierCurveTo(-45, -18, 15, -22, 42, -8);
    ctx.bezierCurveTo(60, -28, 74, -56, 84, -68);
    ctx.quadraticCurveTo(96, -74, 112, -62); // 吻部
    ctx.quadraticCurveTo(116, -54, 102, -46);
    ctx.bezierCurveTo(86, -42, 74, -22, 66, 4);
    ctx.bezierCurveTo(54, 24, 10, 26, -38, 22);
    ctx.closePath();
    ctx.fill();

    // 尖耳与小独角
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(82, -68);
    ctx.lineTo(94, -92);
    ctx.lineTo(91, -66);
    ctx.closePath();
    ctx.fill();

    // 飞跃前蹄与后蹬后蹄
    ctx.strokeStyle = '#ffd485';
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(52, 10); ctx.quadraticCurveTo(84, 16, 104, 34); // 前跃腿
    ctx.moveTo(40, 16); ctx.quadraticCurveTo(64, 36, 78, 54);
    ctx.moveTo(-48, 16); ctx.quadraticCurveTo(-84, 26, -108, 42); // 后蹬腿
    ctx.moveTo(-58, 12); ctx.quadraticCurveTo(-92, 10, -118, 22);
    ctx.stroke();

    // 飘逸长尾
    ctx.strokeStyle = '#ffb8d1';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(-66, 8);
    ctx.bezierCurveTo(-98, -6, -116, 18, -140, 4);
    ctx.moveTo(-68, 14);
    ctx.bezierCurveTo(-96, 22, -116, 36, -136, 28);
    ctx.stroke();

    // 展开的立体羽翼（多层羽片）
    ctx.fillStyle = '#fff8e8';
    ctx.beginPath();
    ctx.moveTo(-10, -8);
    ctx.bezierCurveTo(-40, -78, -98, -98, -124, -76);
    ctx.bezierCurveTo(-96, -56, -74, -42, -56, -24);
    ctx.bezierCurveTo(-84, -36, -104, -36, -118, -26);
    ctx.bezierCurveTo(-86, -12, -52, -4, -10, -8);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }, 340, 260, 4, 340, 0.72);

  // 2) 圣诞红金双铃铛蝴蝶结（红丝带蝴蝶结 + 暖金双铃铛）
  const bells = sampleCanvasArt((ctx) => {
    ctx.save();
    ctx.translate(130, 125);
    // 左铃铛 & 右铃铛
    for (const dir of [-1, 1]) {
      ctx.save();
      ctx.rotate(dir * 0.24);
      ctx.fillStyle = '#ffd166';
      ctx.beginPath();
      ctx.moveTo(dir * 12, -8);
      ctx.bezierCurveTo(dir * 34, -4, dir * 48, 36, dir * 54, 54);
      ctx.lineTo(dir * -2, 54);
      ctx.bezierCurveTo(dir * -2, 28, dir * 4, 0, dir * 12, -8);
      ctx.closePath();
      ctx.fill();
      // 铃舌小金球
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(dir * 26, 62, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    // 顶部正红蝴蝶结
    ctx.fillStyle = '#ff3b6b';
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(0, -14);
      ctx.bezierCurveTo(dir * 26, -48, dir * 64, -36, dir * 52, -8);
      ctx.bezierCurveTo(dir * 42, 8, dir * 18, 2, 0, -14);
      ctx.fill();
      // 飘带
      ctx.beginPath();
      ctx.moveTo(dir * 4, -10);
      ctx.lineTo(dir * 28, 26);
      ctx.lineTo(dir * 14, 30);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = '#ffe5a3';
    ctx.beginPath();
    ctx.arc(0, -14, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }, 260, 240, 4, 240, 0.56);

  return { pegasus, bells };
}
