/**
 * 车载 3K OLED 双联屏星环座舱 - 四大差异化 3D 奇境与全息线框生成器
 * 100% 原创参数化几何算法，四大场景拥有截然不同的剪影轮廓、空间结构与动态物理：
 * 01 · 星环流光 (ribbon) : 中空悬浮三重黄金流体缎带 + 垂坠水晶珠链 + 理想贯穿式星环底座
 * 02 · 北欧雪林 (forest) : 三棵大锯齿伞状积雪冷杉松林 + 起伏白雪丘陵地形 + 暖光球串灯
 * 03 · 全息晶塔 (cyber)  : 七层悬浮断层六棱能量晶塔 + WebGL 发光多面体陀螺线框 + 向上数字脉冲流
 * 04 · 双心奇境 (heart)  : 分形发光生命之树枝干 + 巨型 3D 立体跳动爱心树冠 + 斜交双行星光环
 */

export const THEMES = [
  {
    id: 'starRingAmber',
    name: '星环流金',
    code: 'AU-01',
    barGradient: 'linear-gradient(90deg, #ffb84d 0%, #fff1c9 55%, #c97324 100%)',
    accent: '#ffd485',
    palette: [
      [2.65, 1.72, 0.68], // 0: 主体琥珀流金
      [3.65, 2.95, 1.75], // 1: 高光香槟铂金
      [1.45, 0.72, 0.25], // 2: 深邃古铜暗金
      [3.95, 1.45, 0.65], // 3: 炽热暖橘点缀
      [3.60, 3.48, 3.25], // 4: 纯净星芒钻白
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
      [0.24, 1.78, 0.82], // 0: 北欧冷杉翠绿
      [3.15, 2.25, 0.78], // 1: 暖黄钨丝串灯
      [0.12, 0.88, 0.42], // 2: 森林背阴墨绿
      [3.65, 0.85, 0.68], // 3: 红浆果挂饰
      [3.35, 3.50, 3.65], // 4: 枝头厚白积雪
    ],
    starColor: [4.4, 3.4, 1.4],
    ringColor: [2.4, 3.0, 2.7],
  },
  {
    id: 'glacierAurora',
    name: '全息冰青',
    code: 'CY-03',
    barGradient: 'linear-gradient(90deg, #00e5ff 0%, #7c9dff 52%, #b8fff9 100%)',
    accent: '#67e8f9',
    palette: [
      [0.42, 2.35, 3.25], // 0: 全息激光冰蓝
      [0.45, 3.15, 2.35], // 1: 极光矩阵青翡
      [0.25, 0.78, 2.15], // 2: 深空量子靛蓝
      [2.35, 1.25, 3.75], // 3: 霓虹脉冲电紫
      [3.15, 3.65, 4.10], // 4: 冰晶冷白高光
    ],
    starColor: [2.6, 4.1, 4.9],
    ringColor: [1.1, 3.2, 4.0],
  },
  {
    id: 'roseChampagne',
    name: '绯粉星愿',
    code: 'RS-04',
    barGradient: 'linear-gradient(90deg, #ff7eb3 0%, #ffe2c8 52%, #d96bff 100%)',
    accent: '#fda4af',
    palette: [
      [2.65, 1.05, 1.68], // 0: 玫瑰绯粉树冠
      [3.25, 2.35, 1.35], // 1: 暖金流光枝干
      [1.48, 0.45, 1.05], // 2: 丝绒暗玫红
      [3.75, 1.65, 2.45], // 3: 樱花亮粉星环
      [3.65, 3.25, 3.42], // 4: 珍珠粉白星尘
    ],
    starColor: [4.5, 2.9, 3.3],
    ringColor: [3.3, 1.9, 2.45],
  },
  {
    id: 'violetNebula',
    name: '深空紫曜',
    code: 'VN-05',
    barGradient: 'linear-gradient(90deg, #9d6bff 0%, #ff6ec7 52%, #7af0ff 100%)',
    accent: '#c4b5fd',
    palette: [
      [1.82, 1.08, 3.15],
      [2.95, 1.15, 2.45],
      [0.88, 0.45, 1.95],
      [1.15, 2.75, 3.65],
      [3.40, 3.15, 3.95],
    ],
    starColor: [3.8, 2.9, 4.8],
    ringColor: [2.5, 1.7, 3.8],
  },
];

export const SHAPES = [
  { id: 'ribbon', index: '01', name: '星环流光', desc: '中空三重金带 · 贯穿星环', defaultTheme: 'starRingAmber' },
  { id: 'forest', index: '02', name: '北欧雪林', desc: '三松积雪山丘 · 暖灯暴雪', defaultTheme: 'emeraldGold' },
  { id: 'cyber',  index: '03', name: '全息晶塔', desc: '悬浮几何线框 · 矩阵光流', defaultTheme: 'glacierAurora' },
  { id: 'heart',  index: '04', name: '双心奇境', desc: '生命分形枝干 · 爱心行星环', defaultTheme: 'roseChampagne' },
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

// 辅助：生成一棵真实伞状大锯齿分层积雪冷杉点
function sampleSnowPine(rand, cx, cz, baseY, height, baseRadius, tiers) {
  const TAU = Math.PI * 2;
  const t = rand();
  const tierIdx = Math.min(tiers - 1, Math.floor(t * tiers));
  const branchCount = Math.max(5, Math.round(11 - tierIdx * 0.9));
  const bIdx = Math.floor(rand() * branchCount);
  const branchAzimuth = (bIdx / branchCount) * TAU + tierIdx * 0.62;

  const along = Math.pow(rand(), 0.58); // 0 树干 -> 1 枝尖
  const tierProgress = tierIdx / tiers;
  // 每一层独立向外大幅张开，层间留出清晰断层空气感！
  const tierMaxR = Math.pow(1.0 - tierProgress * 0.88, 0.82) * baseRadius;
  const r = along * tierMaxR;
  const tierTopY = baseY + (tierIdx + 0.82) * (height / tiers);
  // 伞状下垂弧线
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
    along,
    tierProgress,
  };
}

/**
 * 构建四大截然不同场景的 60,000 颗粒子属性缓冲
 */
export function buildParticleBuffers(totalCount = 60000) {
  const rand = mulberry32(20261225);
  const TAU = Math.PI * 2;

  const posRibbon = new Float32Array(totalCount * 3);
  const posForest = new Float32Array(totalCount * 3);
  const posCyber = new Float32Array(totalCount * 3);
  const posHeart = new Float32Array(totalCount * 3);
  const posNebula = new Float32Array(totalCount * 3);
  const meta = new Float32Array(totalCount * 4); // [role, size, phase, kind]

  // 分段：
  // 0 .. 39999 (40,000): 主雕塑核心结构
  // 40000 .. 46999 (7,000): 地面地形 / 星环底座 / 雪丘 / 斜交行星环
  // 47000 .. 51999 (5,000): 大气粒子（雪花 / 暴风雪 / 矩阵上升数据光点 / 飘落花瓣）
  // 52000 .. 59999 (8,000): 32:9 副驾右屏全景延展奇境

  // 预生成双心奇境的 10 条生命之树弯曲主枝曲线控制角
  const branchAngles = Array.from({ length: 10 }, (_, k) => (k / 10) * TAU);

  for (let i = 0; i < totalCount; i++) {
    const i3 = i * 3;
    const i4 = i * 4;
    const phase = rand() * TAU;

    if (i < 40000) {
      let role = 0.0;
      let size = 1.0;
      let kind = 0.0;

      // ==================== 场景 01: 星环流光 (中空悬浮三重宽幅黄金缎带 + 垂坠水晶链) ====================
      if (i < 26000) {
        // 3 条镂空宽幅流光丝带，无实心圆锥，极具通透现代雕塑感！
        const ribbonId = i % 3;
        const u = (i / 26000);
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
        // 丝带下方垂坠的晶莹水晶珠帘 (Vertical Crystal Tassels)
        const tasselIdx = (i - 26000) % 160;
        const tu = (tasselIdx / 160);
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
        // 中空内部缓慢悬浮的大号星辰光球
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
        // 顶部巨型八芒立体星冠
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

      // ==================== 场景 02: 北欧雪林 (主巨杉 + 左右双伴生雪松 = 真实三树森林剪影！) ====================
      if (i < 24500) {
        // 中央 7 层大锯齿伞状积雪主冷杉
        const p = sampleSnowPine(rand, 0.0, 0.0, -1.82, 4.15, 1.92, 7);
        posForest[i3] = p.x;
        posForest[i3 + 1] = p.y;
        posForest[i3 + 2] = p.z;
        if (p.isSnowCap) {
          role = 4.0; // 厚白积雪层
          size = 1.15 + rand() * 0.85;
        }
      } else if (i < 31500) {
        // 左侧伴生积雪冷杉 (x = -2.18, 高 2.45m)
        const p = sampleSnowPine(rand, -2.18, -0.65, -1.84, 2.48, 1.08, 5);
        posForest[i3] = p.x;
        posForest[i3 + 1] = p.y;
        posForest[i3 + 2] = p.z;
      } else if (i < 37800) {
        // 右侧伴生积雪冷杉 (x = +2.12, 高 2.15m)
        const p = sampleSnowPine(rand, 2.12, -0.55, -1.86, 2.15, 0.96, 5);
        posForest[i3] = p.x;
        posForest[i3 + 1] = p.y;
        posForest[i3 + 2] = p.z;
      } else {
        // 三棵松树上悬挂的大号暖光钨丝圆灯泡与顶部北极星
        if (i > 39100) {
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
      }

      // ==================== 场景 03: 全息晶塔 (7 层悬浮分离六边形科技环 + 外围倾斜陀螺仪光轨) ====================
      if (i < 25000) {
        // 7 层彼此悬空分离的六边形全息能量平台（层间有明显科技断层！）
        const levels = 7;
        const lv = i % levels;
        const lvNorm = lv / (levels - 1); // 0 -> 1
        const lvY = -1.58 + lvNorm * 3.52;
        const hexR = (1.0 - lvNorm * 0.78) * 1.82 + 0.14;
        const sides = 6;
        const side = Math.floor(rand() * sides);
        const sideT = rand();
        const rotOffset = lv * 0.26;
        const a0 = (side / sides) * TAU + rotOffset;
        const a1 = ((side + 1) / sides) * TAU + rotOffset;
        // 集中在六边形棱边与内部全息扫描网格
        const radial = rand() < 0.72 ? 1.0 : Math.sqrt(rand());
        const vx = (Math.cos(a0) * (1 - sideT) + Math.cos(a1) * sideT) * hexR * radial;
        const vz = (Math.sin(a0) * (1 - sideT) + Math.sin(a1) * sideT) * hexR * radial;
        const vy = lvY + (rand() - 0.5) * 0.07;

        posCyber[i3] = vx;
        posCyber[i3 + 1] = vy;
        posCyber[i3 + 2] = vz;
      } else if (i < 33000) {
        // 贯通中央的全息垂直能量光束芯 + 螺旋数据链
        const cu = (i - 25000) / 8000;
        const cy = -1.82 + cu * 4.25;
        const isCoreBeam = i % 3 === 0;
        const cr = isCoreBeam ? (rand() * 0.14) : (0.32 + 0.18 * Math.sin(cu * 18.0));
        const cang = cu * TAU * 8.0 + (i % 2) * Math.PI;
        posCyber[i3] = cr * Math.cos(cang);
        posCyber[i3 + 1] = cy;
        posCyber[i3 + 2] = cr * Math.sin(cang);
      } else if (i < 38200) {
        // 外围大尺寸倾斜陀螺仪星环 (Gyroscope Orbital Rings)
        const ringId = i % 2;
        const oa = rand() * TAU;
        const or = (ringId === 0 ? 2.28 : 2.02) + (rand() - 0.5) * 0.05;
        const tilt = ringId === 0 ? 0.58 : -0.58;
        const flatX = or * Math.cos(oa);
        const flatZ = or * Math.sin(oa);
        posCyber[i3] = flatX;
        posCyber[i3 + 1] = 0.25 + flatZ * Math.sin(tilt);
        posCyber[i3 + 2] = flatZ * Math.cos(tilt);
      } else {
        // 顶部悬浮八面体全息晶核
        const u1 = rand() * 2 - 1;
        const u2 = rand() * 2 - 1;
        const u3 = rand() * 2 - 1;
        const l1 = Math.abs(u1) + Math.abs(u2) + Math.abs(u3) || 1;
        const octScale = 0.44 * (rand() < 0.75 ? 1.0 : Math.cbrt(rand()));
        posCyber[i3] = (u1 / l1) * octScale;
        posCyber[i3 + 1] = 2.45 + (u2 / l1) * octScale * 1.35;
        posCyber[i3 + 2] = (u3 / l1) * octScale;
      }

      // ==================== 场景 04: 双心奇境 (弯曲生命之树枝干 + 巨型 3D 立体爱心树冠 + 双行星光环) ====================
      if (i < 11000) {
        // 螺旋扭转上升的发光生命之树树干与 10 条舒展分叉枝条（彻底告别圆锥形！）
        const bId = i % 10;
        const bt = rand(); // 0 树根 -> 1 树冠枝梢
        const baseAz = branchAngles[bId];
        let bx, by, bz;
        if (bt < 0.42) {
          // 盘旋收腰的流光树干 (y: -1.85 -> -0.35)
          const tu = bt / 0.42;
          by = -1.85 + tu * 1.50;
          const trunkR = (0.38 - tu * 0.20) + (rand() - 0.5) * 0.04;
          const twist = baseAz + tu * 2.1;
          bx = trunkR * Math.cos(twist);
          bz = trunkR * Math.sin(twist);
        } else {
          // 向四周优雅绽放托起爱心树冠的弧形树枝 (y: -0.35 -> +0.85)
          const bu = (bt - 0.42) / 0.58;
          by = -0.35 + bu * 1.25;
          const branchR = 0.18 + Math.pow(bu, 0.78) * 1.32;
          const twist = baseAz + 2.1 + bu * 0.65;
          bx = branchR * Math.cos(twist) + (rand() - 0.5) * 0.05;
          bz = branchR * Math.sin(twist) + (rand() - 0.5) * 0.05;
        }
        posHeart[i3] = bx;
        posHeart[i3 + 1] = by;
        posHeart[i3 + 2] = bz;
      } else if (i < 34500) {
        // 巨型 3D 饱满立体爱心星云树冠（宽达 3.1m，悬浮在树枝之上！）
        const ht = rand() * TAU;
        // 外壳高密 + 内部通透星云
        const shell = rand() < 0.58 ? (0.86 + rand() * 0.16) : Math.pow(rand(), 0.42);
        const rawX = 16.0 * Math.pow(Math.sin(ht), 3) / 16.0; // -1..1
        const rawY = (13.0 * Math.cos(ht) - 5.0 * Math.cos(2 * ht) - 2.0 * Math.cos(3 * ht) - Math.cos(4 * ht)) / 16.0;
        // 立体心形厚度随心形轮廓自然鼓起
        const depthProfile = Math.sqrt(Math.max(0.0, 1.0 - rawX * rawX * 0.75)) * 0.68;
        const zAngle = (rand() - 0.5) * Math.PI;
        const hx = rawX * 1.62 * shell;
        const hy = 1.05 + rawY * 1.36 * shell;
        const hz = Math.sin(zAngle) * depthProfile * shell;

        posHeart[i3] = hx;
        posHeart[i3 + 1] = hy;
        posHeart[i3 + 2] = hz;
      } else {
        // 斜交围绕爱心树冠的「土星双行星许愿光环」
        const ringSide = i % 2 === 0 ? 1 : -1;
        const ra = rand() * TAU;
        const rr = 2.25 + (rand() - 0.5) * 0.16;
        const tilt = 0.42 * ringSide;
        const rx = rr * Math.cos(ra);
        const rz = rr * Math.sin(ra);
        posHeart[i3] = rx;
        posHeart[i3 + 1] = 0.92 + rx * Math.sin(tilt) * 0.45 + rz * 0.15;
        posHeart[i3 + 2] = rz * Math.cos(tilt);
      }

      meta[i4] = role;
      meta[i4 + 1] = size;
      meta[i4 + 2] = phase;
      meta[i4 + 3] = kind;
    } else if (i < 47000) {
      // ==================== 地面层：四个场景各自拥有完全不同的大地底座 ====================
      const localIdx = i - 40000;
      const isStarRing = localIdx < 2400;
      const ang = rand() * TAU;

      // 01 星环流光：理想标志性一字星环 + 极简激光同心环
      const rRib = isStarRing ? (1.96 + (rand() - 0.5) * 0.045) : (0.55 + Math.floor(rand() * 6) * 0.28 + (rand() - 0.5) * 0.03);
      posRibbon[i3] = rRib * Math.cos(ang);
      posRibbon[i3 + 1] = -1.86 + (rand() - 0.5) * 0.02;
      posRibbon[i3 + 2] = rRib * Math.sin(ang);

      // 02 北欧雪林：绵延起伏的 3D 白色积雪丘陵大地 (x ∈ [-4.2, 4.2])
      const fx = (rand() - 0.5) * 7.8;
      const fz = -3.2 + rand() * 5.6;
      const hillY = -1.88 + 0.19 * Math.sin(fx * 1.15) * Math.cos(fz * 1.25) + 0.08 * Math.cos(fx * 2.4 - fz);
      posForest[i3] = fx;
      posForest[i3 + 1] = hillY;
      posForest[i3 + 2] = fz;

      // 03 全息晶塔：正交赛博矩阵坐标网格地面
      const gridLine = localIdx % 2 === 0;
      const gTrack = (Math.floor(rand() * 15) - 7) * 0.42;
      const gSpan = (rand() - 0.5) * 6.0;
      posCyber[i3] = gridLine ? gTrack : gSpan;
      posCyber[i3 + 1] = -1.88;
      posCyber[i3 + 2] = gridLine ? gSpan : gTrack;

      // 04 双心奇境：地面心形涟漪光池
      const ht = rand() * TAU;
      const hr = (0.45 + Math.floor(rand() * 5) * 0.34) * (0.95 + 0.1 * rand());
      const hx = (16 * Math.pow(Math.sin(ht), 3)) / 16.0;
      const hz = -(13 * Math.cos(ht) - 5 * Math.cos(2 * ht) - 2 * Math.cos(3 * ht) - Math.cos(4 * ht)) / 16.0;
      posHeart[i3] = hx * hr * 1.35;
      posHeart[i3 + 1] = -1.86 + (rand() - 0.5) * 0.02;
      posHeart[i3 + 2] = hz * hr * 1.15;

      meta[i4] = isStarRing ? 6.0 : 4.0;
      meta[i4 + 1] = isStarRing ? (1.35 + rand() * 0.9) : (0.75 + rand() * 0.65);
      meta[i4 + 2] = phase;
      meta[i4 + 3] = 3.0;
    } else if (i < 52000) {
      // ==================== 大气环境层 (覆盖 32:9 全景) ====================
      const sx = -5.5 + rand() * 15.5;
      const sy = -2.5 + rand() * 6.2;
      const sz = -3.6 + rand() * 6.4;

      posRibbon[i3] = sx; posRibbon[i3 + 1] = sy; posRibbon[i3 + 2] = sz;
      posForest[i3] = sx; posForest[i3 + 1] = sy; posForest[i3 + 2] = sz;
      posCyber[i3]  = sx; posCyber[i3 + 1] = sy; posCyber[i3 + 2] = sz;
      posHeart[i3]  = sx; posHeart[i3 + 1] = sy; posHeart[i3 + 2] = sz;

      meta[i4] = 4.0;
      meta[i4 + 1] = 0.7 + Math.pow(rand(), 2.0) * 1.45;
      meta[i4 + 2] = phase;
      meta[i4 + 3] = 2.0;
    } else {
      // ==================== 32:9 副驾右屏专属奇境延展 (x ∈ [1.2, 9.2]) ====================
      const local = (i - 52000) / 8000;
      let rx, ry, rz, cRole, sz;

      if (local < 0.48) {
        // 横贯双屏天际的流光极光天幕
        const u = local / 0.48;
        rx = 0.8 + u * 8.6 + (rand() - 0.5) * 0.25;
        rz = -1.4 + Math.sin(u * Math.PI * 2.4) * 1.15 + (rand() - 0.5) * 0.35;
        const curtain = Math.pow(rand(), 1.4);
        ry = 1.05 + Math.sin(u * Math.PI * 3.2) * 0.45 + curtain * 1.5;
        cRole = curtain < 0.28 ? 5.0 : (u % 0.24 > 0.12 ? 1.0 : 0.0);
        sz = 1.1 + (1.0 - curtain) * 1.35;
      } else {
        // 副驾远景星河灯海与伴生流光树影
        const isSecond = local > 0.75;
        const cx = isSecond ? 6.45 : 3.85;
        const cz = isSecond ? -0.7 : -0.4;
        const p = sampleSnowPine(rand, cx, cz, -1.85, isSecond ? 2.55 : 2.0, isSecond ? 1.05 : 0.86, 5);
        rx = p.x; ry = p.y; rz = p.z;
        cRole = p.isSnowCap ? 4.0 : (rand() < 0.3 ? 1.0 : 0.0);
        sz = p.isSnowCap ? 1.35 : 0.95 + rand() * 0.75;
      }

      posRibbon[i3] = rx; posRibbon[i3 + 1] = ry; posRibbon[i3 + 2] = rz;
      posForest[i3] = rx; posForest[i3 + 1] = ry; posForest[i3 + 2] = rz;
      posCyber[i3]  = rx; posCyber[i3 + 1] = ry; posCyber[i3 + 2] = rz;
      posHeart[i3]  = rx; posHeart[i3 + 1] = ry; posHeart[i3 + 2] = rz;

      meta[i4] = cRole;
      meta[i4 + 1] = sz;
      meta[i4 + 2] = phase;
      meta[i4 + 3] = 4.0;
    }

    // 星云散开态：浩瀚深空旋臂星系
    const armIdx = i % 4;
    const galR = 0.3 + Math.pow(rand(), 0.58) * 5.8;
    const armAngle = (armIdx / 4) * TAU + galR * 1.15 + (rand() - 0.5) * (0.52 + galR * 0.12);
    const galY = (rand() - 0.5) * (1.75 / (0.45 + galR * 0.45)) + Math.sin(armAngle * 2.0) * 0.22;
    const xCenterOffset = i >= 52000 ? 4.6 : 0.0;
    posNebula[i3] = xCenterOffset + galR * Math.cos(armAngle);
    posNebula[i3 + 1] = 0.2 + galY;
    posNebula[i3 + 2] = galR * Math.sin(armAngle);
  }

  return {
    totalCount,
    posRibbon,
    posForest,
    posCyber,
    posHeart,
    posNebula,
    meta,
  };
}

/**
 * 为「03 · 全息晶塔」构建硬核几何激光线框顶点 (gl.LINES)
 * 让全息晶塔拥有纯粹的立体发光多面体棱线，与其他粒子树产生降维级形态反差！
 */
export function buildCyberWireframeLines() {
  const verts = [];
  const TAU = Math.PI * 2;
  const pushEdge = (x1, y1, z1, x2, y2, z2, intensity = 1.0) => {
    verts.push(x1, y1, z1, intensity, x2, y2, z2, intensity);
  };

  // 7 层悬浮六边形晶体平台棱线 + 跨层斜拉激光束
  const levels = 7;
  const sides = 6;
  const levelRings = [];
  for (let lv = 0; lv < levels; lv++) {
    const u = lv / (levels - 1);
    const y = -1.58 + u * 3.52;
    const r = (1.0 - u * 0.78) * 1.82 + 0.14;
    const rot = lv * 0.26;
    const pts = [];
    for (let s = 0; s < sides; s++) {
      const a = (s / sides) * TAU + rot;
      pts.push([r * Math.cos(a), y, r * Math.sin(a)]);
    }
    levelRings.push(pts);

    for (let s = 0; s < sides; s++) {
      const p0 = pts[s];
      const p1 = pts[(s + 1) % sides];
      pushEdge(p0[0], p0[1], p0[2], p1[0], p1[1], p1[2], 1.25);
      // 内部辐射中心骨架线
      pushEdge(0, y, 0, p0[0], p0[1], p0[2], 0.42);
    }
  }

  // 跨层立体钻石切面连线
  for (let lv = 0; lv < levels - 1; lv++) {
    for (let s = 0; s < sides; s++) {
      const a = levelRings[lv][s];
      const b = levelRings[lv + 1][s];
      const c = levelRings[lv + 1][(s + sides - 1) % sides];
      pushEdge(a[0], a[1], a[2], b[0], b[1], b[2], 0.65);
      pushEdge(a[0], a[1], a[2], c[0], c[1], c[2], 0.45);
    }
  }

  // 顶部悬浮八面体全息钻石线框
  const topY = 2.45;
  const octR = 0.46;
  const topApex = [0, topY + octR * 1.35, 0];
  const botApex = [0, topY - octR * 1.15, 0];
  const eq = [
    [octR, topY, 0],
    [0, topY, octR],
    [-octR, topY, 0],
    [0, topY, -octR],
  ];
  for (let k = 0; k < 4; k++) {
    const e0 = eq[k];
    const e1 = eq[(k + 1) % 4];
    pushEdge(e0[0], e0[1], e0[2], e1[0], e1[1], e1[2], 1.6);
    pushEdge(topApex[0], topApex[1], topApex[2], e0[0], e0[1], e0[2], 1.6);
    pushEdge(botApex[0], botApex[1], botApex[2], e0[0], e0[1], e0[2], 1.3);
  }

  // 外围双陀螺仪圆环线框
  const segs = 72;
  for (let ring = 0; ring < 2; ring++) {
    const rr = ring === 0 ? 2.28 : 2.02;
    const tilt = ring === 0 ? 0.58 : -0.58;
    for (let s = 0; s < segs; s++) {
      const a0 = (s / segs) * TAU;
      const a1 = ((s + 1) / segs) * TAU;
      const z0 = rr * Math.sin(a0), z1 = rr * Math.sin(a1);
      pushEdge(
        rr * Math.cos(a0), 0.25 + z0 * Math.sin(tilt), z0 * Math.cos(tilt),
        rr * Math.cos(a1), 0.25 + z1 * Math.sin(tilt), z1 * Math.cos(tilt),
        0.85
      );
    }
  }

  return new Float32Array(verts);
}

/**
 * 高清书法/无衬线礼花文字点阵采样（带内外双层立体辉光）
 */
export function rasterizeTextToPoints(text, maxPoints = 3200) {
  const clean = (text || '星河常明').trim().slice(0, 14);
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 300;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  const fontSize = clean.length <= 4 ? 148 : clean.length <= 8 ? 104 : 76;
  ctx.font = `600 ${fontSize}px "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // 先描亮边再填实心，让文字边缘锐利挺拔
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 4;
  ctx.strokeText(clean, canvas.width / 2, canvas.height / 2);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(clean, canvas.width / 2, canvas.height / 2);

  const img = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
  const candidates = [];
  const step = 2;
  for (let y = 1; y < canvas.height - 1; y += step) {
    for (let x = 1; x < canvas.width - 1; x += step) {
      const idx = (y * canvas.width + x) * 4 + 3;
      const alpha = img[idx];
      if (alpha > 115) {
        // 检测是否处于笔画边缘（边缘粒子更亮更大，字体清晰度飙升！）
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

  // 优先保留笔画轮廓点 + 均匀抽样内部点
  const edges = candidates.filter((c) => c.isEdge);
  const fills = candidates.filter((c) => !c.isEdge);
  const picked = [];

  const edgeQuota = Math.min(edges.length, Math.floor(maxPoints * 0.65));
  for (let i = 0; i < edgeQuota; i++) {
    picked.push(edges[Math.floor((i / edgeQuota) * edges.length)]);
  }
  const fillQuota = Math.min(fills.length, maxPoints - picked.length);
  for (let i = 0; i < fillQuota; i++) {
    picked.push(fills[Math.floor((i / fillQuota) * fills.length)]);
  }

  return picked;
}
