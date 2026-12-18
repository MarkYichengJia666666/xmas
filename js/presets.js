/**
 * 3K OLED 车载双联屏星河圣诞树 - 视觉预设与四种 3D 雕塑粒子形态生成器
 * 100% 原创数学参数化建模，零外部资源依赖
 */

export const THEMES = [
  {
    id: 'emeraldGold',
    name: '经典绿金',
    swatch: 'linear-gradient(135deg, #ffd97d 0%, #1fbf75 100%)',
    accent: '#ffd97d',
    palette: [
      [0.32, 1.85, 0.88], // 0: 祖母绿松针
      [2.85, 2.05, 0.72], // 1: 璀璨流金丝带
      [0.16, 1.05, 0.48], // 2: 深林暗绿内层
      [3.40, 1.05, 0.75], // 3: 圣诞红宝石挂球
      [3.20, 2.95, 2.35], // 4: 香槟暖白星芒
    ],
    starColor: [4.2, 3.3, 1.3],
    ringColor: [2.6, 2.1, 0.95],
    textColor: '#fff5dc',
    textGlow: '0 0 24px rgba(255, 212, 115, 0.65)',
  },
  {
    id: 'starRingAmber',
    name: '星环暖金',
    swatch: 'linear-gradient(135deg, #fff0c2 0%, #e88b38 100%)',
    accent: '#ffcf87',
    palette: [
      [2.55, 1.68, 0.72], // 0: 座舱琥珀金
      [3.45, 2.75, 1.65], // 1: 星环柔白金
      [1.65, 0.88, 0.34], // 2: 暖棕深金
      [3.80, 2.15, 0.95], // 3: 璀璨橘金火光
      [3.50, 3.35, 3.05], // 4: 纯净铂金高光
    ],
    starColor: [4.5, 3.6, 2.1],
    ringColor: [3.4, 2.6, 1.5],
    textColor: '#fff6e8',
    textGlow: '0 0 26px rgba(255, 198, 115, 0.72)',
  },
  {
    id: 'glacierAurora',
    name: '冰川极光',
    swatch: 'linear-gradient(135deg, #9ef7ff 0%, #4d7cff 100%)',
    accent: '#9ef7ff',
    palette: [
      [0.75, 2.15, 2.95], // 0: 冰晶蔚蓝
      [0.65, 2.65, 2.05], // 1: 极光青翡
      [0.38, 0.95, 2.05], // 2: 深海幽蓝
      [2.15, 1.55, 3.45], // 3: 星云冰紫点缀
      [3.05, 3.45, 3.85], // 4: 霜雪钻白
    ],
    starColor: [2.6, 3.8, 4.6],
    ringColor: [1.4, 2.9, 3.6],
    textColor: '#ebfbff',
    textGlow: '0 0 26px rgba(126, 234, 255, 0.70)',
  },
  {
    id: 'roseChampagne',
    name: '粉金星河',
    swatch: 'linear-gradient(135deg, #ffdca8 0%, #f48fb1 100%)',
    accent: '#ffb8d2',
    palette: [
      [2.35, 1.12, 1.68], // 0: 玫瑰星粉
      [2.95, 2.22, 1.18], // 1: 香槟暖金
      [1.45, 0.58, 1.12], // 2: 浆果暗粉
      [3.45, 1.75, 2.35], // 3: 樱花亮粉彩球
      [3.40, 3.05, 3.20], // 4: 珍珠粉白高光
    ],
    starColor: [4.1, 3.1, 2.0],
    ringColor: [3.0, 1.9, 2.3],
    textColor: '#fff0f6',
    textGlow: '0 0 26px rgba(255, 168, 208, 0.70)',
  },
  {
    id: 'violetNebula',
    name: '紫罗兰夜',
    swatch: 'linear-gradient(135deg, #d0a8ff 0%, #ff6eb4 100%)',
    accent: '#d9b8ff',
    palette: [
      [1.75, 1.15, 2.95], // 0: 星云电光紫
      [2.75, 1.15, 2.35], // 1: 霓虹洋红丝带
      [0.92, 0.52, 1.95], // 2: 深空靛蓝紫
      [1.35, 2.55, 3.45], // 3: 赛博冰青撞色
      [3.25, 2.95, 3.75], // 4: 银紫钻石星芒
    ],
    starColor: [3.6, 2.8, 4.5],
    ringColor: [2.4, 1.7, 3.6],
    textColor: '#f5edff',
    textGlow: '0 0 26px rgba(208, 162, 255, 0.72)',
  },
];

export const SHAPES = [
  { id: 'helix', name: '星河螺旋' },
  { id: 'nordicPine', name: '北欧雪松' },
  { id: 'auroraSpire', name: '极光晶塔' },
  { id: 'heartTree', name: '星愿爱心' },
];

export const QUALITY_LEVELS = {
  ultra3k: { id: 'ultra3k', name: '3K 满血', maxDpr: 2.0, bloomScale: 0.5, activeRatio: 1.0 },
  balanced: { id: 'balanced', name: '双屏稳帧', maxDpr: 1.6, bloomScale: 0.4, activeRatio: 0.78 },
};

// 确定性伪随机数（确保主驾左屏与副驾右屏粒子分布与雪花轨迹 100% 同步）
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

/**
 * 生成所有形态的 3D 顶点坐标缓冲
 * 总粒子数默认 64,000：兼顾 8295P 双 3K 屏 60fps 与极致细腻锐度
 */
export function buildParticleBuffers(totalCount = 64000) {
  const rand = mulberry32(20261225);

  const posHelix = new Float32Array(totalCount * 3);
  const posPine = new Float32Array(totalCount * 3);
  const posSpire = new Float32Array(totalCount * 3);
  const posHeart = new Float32Array(totalCount * 3);
  const posNebula = new Float32Array(totalCount * 3);
  const meta = new Float32Array(totalCount * 4); // [colorRole, size, phase, kind]

  const TAU = Math.PI * 2;

  // 粒子分段预算：
  // 0 .. 41999 (42,000): 主圣诞树树体、丝带、挂饰、树顶星
  // 42000 .. 48999 (7,000): 理想星环呼吸灯底座 & 同心波纹星盘
  // 49000 .. 54999 (6,000): 全景漫天飘雪（覆盖 32:9 双联屏超宽视界）
  // 55000 .. 63999 (9,000): 32:9 副驾右屏专属极光星河 & 伴生水晶双子树景

  for (let i = 0; i < totalCount; i++) {
    const i3 = i * 3;
    const i4 = i * 4;
    const phase = rand() * TAU;

    if (i < 42000) {
      const u = i / 42000;
      const isCrown = i >= 40200; // 1,800 颗树顶星/爱心顶冠
      const isRibbon = !isCrown && i >= 31000 && i < 38200; // 7,200 颗流光丝带
      const isOrnament = !isCrown && !isRibbon && i >= 38200; // 2,000 颗璀璨大彩球

      let colorRole = 0;
      let size = 0.85 + rand() * 0.75;
      let kind = 0.0;

      if (isCrown) {
        colorRole = 5.0; // 树顶高光核
        size = 1.35 + rand() * 1.45;
        kind = 1.0;

        // 1) Helix & Pine & Spire 顶冠：立体八芒伯利恒之星
        const axis = i % 3;
        const arm = (i % 6) - 2.5;
        const t = Math.pow(rand(), 1.6) * 0.42;
        const dirTheta = rand() * TAU;
        const dirPhi = Math.acos(2 * rand() - 1);
        const spike = Math.pow(Math.abs(Math.cos(dirTheta * 2.0) * Math.sin(dirPhi * 2.0)), 0.35);
        const rStar = t * (0.35 + 0.95 * spike);
        const sx = rStar * Math.sin(dirPhi) * Math.cos(dirTheta);
        const sy = 2.42 + rStar * Math.cos(dirPhi) * 1.18;
        const sz = rStar * Math.sin(dirPhi) * Math.sin(dirTheta);

        posHelix[i3] = sx;
        posHelix[i3 + 1] = sy;
        posHelix[i3 + 2] = sz;

        posPine[i3] = sx * 0.95;
        posPine[i3 + 1] = sy + 0.05;
        posPine[i3 + 2] = sz * 0.95;

        posSpire[i3] = sx * 0.85;
        posSpire[i3 + 1] = sy + 0.14;
        posSpire[i3 + 2] = sz * 0.85;

        // 4) Heart Tree 顶冠：饱满 3D 跳动爱心
        const ht = rand() * TAU;
        const fill = Math.pow(rand(), 0.45);
        const hx = (16 * Math.pow(Math.sin(ht), 3)) / 16.0;
        const hy = (13 * Math.cos(ht) - 5 * Math.cos(2 * ht) - 2 * Math.cos(3 * ht) - Math.cos(4 * ht)) / 16.0;
        const hz = (rand() - 0.5) * 0.36 * (1.0 - Math.abs(hx) * 0.5);
        posHeart[i3] = hx * 0.42 * fill;
        posHeart[i3 + 1] = 2.42 + hy * 0.42 * fill;
        posHeart[i3 + 2] = hz * fill;
        void axis;
        void arm;
      } else if (isRibbon) {
        colorRole = 1.0; // 流金丝带色
        size = 1.15 + rand() * 1.1;
        kind = 1.0;

        const t = (i - 31000) / 7200; // 0 -> 1 从底到顶
        const strand = i % 2 === 0 ? 0 : Math.PI;
        const y = -1.78 + t * 4.02;
        const coneR = Math.pow(1.0 - t, 0.88) * 1.68 + 0.05;

        // Helix: 双螺旋流光丝带 + 垂坠星尘流苏
        const angH = t * TAU * 4.6 + strand;
        const spread = (rand() - 0.5) * 0.085;
        const drop = rand() < 0.25 ? -Math.pow(rand(), 1.8) * 0.24 : (rand() - 0.5) * 0.05;
        posHelix[i3] = (coneR + spread) * Math.cos(angH);
        posHelix[i3 + 1] = y + drop;
        posHelix[i3 + 2] = (coneR + spread) * Math.sin(angH);

        // Pine: 缠绕在雪松枝头的暖光串灯
        const angP = t * TAU * 5.5 + Math.sin(t * 28.0) * 0.18;
        const rP = coneR * (0.94 + 0.08 * Math.sin(t * 42.0));
        posPine[i3] = rP * Math.cos(angP) + (rand() - 0.5) * 0.06;
        posPine[i3 + 1] = y + (rand() - 0.5) * 0.06;
        posPine[i3 + 2] = rP * Math.sin(angP) + (rand() - 0.5) * 0.06;

        // Spire: 菱形折线交叉晶格棱线 + 顶部极光飘带
        if (t > 0.72) {
          // 天幕极光丝带
          const au = (t - 0.72) / 0.28;
          const ax = (au - 0.5) * 4.6 + (rand() - 0.5) * 0.15;
          const az = -0.8 + Math.sin(au * Math.PI * 2.2) * 0.75 + (rand() - 0.5) * 0.2;
          const ay = 1.65 + Math.sin(au * Math.PI * 3.0) * 0.35 + rand() * 0.55;
          posSpire[i3] = ax;
          posSpire[i3 + 1] = ay;
          posSpire[i3 + 2] = az;
        } else {
          const ts = t / 0.72;
          const ys = -1.78 + ts * 4.05;
          const rs = (1.0 - ts) * 1.55 + 0.04;
          const dir = i % 2 === 0 ? 1 : -1;
          const angS = ts * TAU * 3.5 * dir + strand;
          posSpire[i3] = rs * Math.cos(angS);
          posSpire[i3 + 1] = ys;
          posSpire[i3 + 2] = rs * Math.sin(angS);
        }

        // Heart Tree: 心形轨迹环绕丝带
        const angHt = t * TAU * 4.2 + strand;
        const heartMod = 1.0 + 0.16 * Math.abs(Math.sin(angHt));
        const rHt = coneR * 0.96 * heartMod;
        posHeart[i3] = rHt * Math.cos(angHt);
        posHeart[i3 + 1] = y + 0.06 * Math.sin(angHt * 2.0);
        posHeart[i3 + 2] = rHt * Math.sin(angHt);
      } else if (isOrnament) {
        colorRole = i % 3 === 0 ? 3.0 : 4.0; // 红宝石/香槟钻挂球
        size = 2.05 + rand() * 1.35;
        kind = 1.0;

        const t = Math.pow(rand(), 0.78) * 0.92;
        const y = -1.68 + t * 3.78;
        const r = Math.pow(1.0 - t, 0.88) * 1.56;
        const ang = rand() * TAU;

        posHelix[i3] = r * Math.cos(ang);
        posHelix[i3 + 1] = y;
        posHelix[i3 + 2] = r * Math.sin(ang);

        posPine[i3] = r * 1.04 * Math.cos(ang);
        posPine[i3 + 1] = y - 0.04;
        posPine[i3 + 2] = r * 1.04 * Math.sin(ang);

        const snapAng = Math.round(ang / (TAU / 8)) * (TAU / 8);
        posSpire[i3] = r * 0.94 * Math.cos(snapAng);
        posSpire[i3 + 1] = y;
        posSpire[i3 + 2] = r * 0.94 * Math.sin(snapAng);

        posHeart[i3] = r * Math.cos(ang);
        posHeart[i3 + 1] = y;
        posHeart[i3 + 2] = r * Math.sin(ang);
      } else {
        // 主树体 31,000 颗精细体积粒子
        const t = Math.pow(rand(), 0.72); // 底部更密、顶部精致收尖
        const y = -1.80 + t * 4.08;
        const maxR = Math.pow(1.0 - t, 0.88) * 1.62;
        const shell = Math.pow(rand(), 0.42); // 外壳浓密 + 内部深邃体积感
        colorRole = shell > 0.86 ? (rand() < 0.35 ? 4.0 : 0.0) : shell > 0.45 ? 0.0 : 2.0;

        // 1) Helix: 柔和波浪层叠星云锥体
        const ang1 = rand() * TAU;
        const wave = 1.0 + 0.08 * Math.sin(t * 34.0 + ang1 * 3.0);
        const r1 = maxR * shell * wave;
        posHelix[i3] = r1 * Math.cos(ang1);
        posHelix[i3 + 1] = y;
        posHelix[i3 + 2] = r1 * Math.sin(ang1);

        // 2) Nordic Pine: 8 层真实松枝分叉 + 枝尖厚白积雪
        const tiers = 8.0;
        const tierIdx = Math.floor(t * tiers);
        const tierLocal = (t * tiers) - tierIdx; // 0(枝梢底部) -> 1(枝根顶部)
        const branchesInTier = Math.max(5, Math.round(13 - tierIdx * 1.1));
        const bIdx = i % branchesInTier;
        const branchBaseAng = (bIdx / branchesInTier) * TAU + tierIdx * 0.55;
        const alongBranch = Math.pow(rand(), 0.55); // 0 树干 -> 1 枝尖
        const tierMaxR = Math.pow(1.0 - tierIdx / (tiers + 0.4), 0.85) * 1.78;
        const rPine = alongBranch * tierMaxR * (1.0 - tierLocal * 0.38);
        const droop = Math.pow(alongBranch, 1.7) * 0.24; // 松枝自然下垂弧度
        const needleSpread = (1.0 - alongBranch * 0.45) * 0.14;
        const yPine = -1.78 + (tierIdx + tierLocal * 0.72) * (4.05 / tiers) - droop + (rand() - 0.5) * needleSpread;
        const angPine = branchBaseAng + (rand() - 0.5) * (0.28 / (0.3 + alongBranch));
        posPine[i3] = rPine * Math.cos(angPine);
        posPine[i3 + 1] = yPine;
        posPine[i3 + 2] = rPine * Math.sin(angPine);
        if (alongBranch > 0.82 && rand() < 0.55) {
          // 积雪松针叶尖提亮为霜白高光
          colorRole = 4.0;
        }

        // 3) Aurora Spire: 八棱水晶切面几何塔
        const facets = 8.0;
        const rawAng = rand() * TAU;
        const sector = Math.floor(rawAng / (TAU / facets));
        const sectorFrac = (rawAng / (TAU / facets)) - sector;
        const a0 = sector * (TAU / facets) + t * 1.2;
        const a1 = (sector + 1) * (TAU / facets) + t * 1.2;
        const edgeBias = rand() < 0.45 ? (rand() < 0.5 ? 0.02 : 0.98) : sectorFrac;
        const rSpire = maxR * 0.95 * (rand() < 0.78 ? 1.0 : shell);
        const px = Math.cos(a0) * (1.0 - edgeBias) + Math.cos(a1) * edgeBias;
        const pz = Math.sin(a0) * (1.0 - edgeBias) + Math.sin(a1) * edgeBias;
        posSpire[i3] = px * rSpire;
        posSpire[i3 + 1] = y;
        posSpire[i3 + 2] = pz * rSpire;

        // 4) Heart Tree: 浪漫花瓣涡旋树身 + 环绕上升的玫瑰星尘螺旋带
        if (i % 7 === 0) {
          const spiralU = t;
          const sAng = spiralU * TAU * 3.0 + (i % 2) * Math.PI + (rand() - 0.5) * 0.35;
          const ringR = (maxR + 0.24) * (0.92 + 0.16 * rand());
          posHeart[i3] = ringR * Math.cos(sAng);
          posHeart[i3 + 1] = y + (rand() - 0.5) * 0.14;
          posHeart[i3 + 2] = ringR * Math.sin(sAng);
        } else {
          const lobe = 1.0 + 0.14 * Math.cos(ang1 * 5.0 - t * 10.0);
          const rHt = maxR * shell * lobe;
          posHeart[i3] = rHt * Math.cos(ang1);
          posHeart[i3 + 1] = y;
          posHeart[i3 + 2] = rHt * Math.sin(ang1);
        }
      }
      void u;
    } else if (i < 49000) {
      // 理想标志性「星环呼吸灯底座」+ 10 圈流光星盘波纹
      const localIdx = i - 42000;
      const isStarRing = localIdx < 2800; // 核心贯穿式星环光带
      const ang = rand() * TAU;

      let r, y, colorRole, size;
      if (isStarRing) {
        // 标志性悬浮高光星环圆弧（前侧更亮更饱满，呼应理想星环大灯）
        r = 1.92 + (rand() - 0.5) * 0.055;
        y = -1.86 + (rand() - 0.5) * 0.025;
        colorRole = 6.0; // 星环专属呼吸高光
        size = 1.35 + rand() * 1.15;
      } else {
        // 同心涟漪底座星盘
        const ringN = Math.floor(rand() * 9);
        const baseR = 0.45 + ringN * 0.24;
        r = baseR + (rand() - 0.5) * 0.07;
        y = -1.88 - Math.sin(r * 2.5) * 0.03 + (rand() - 0.5) * 0.02;
        colorRole = ringN % 2 === 0 ? 1.0 : 0.0;
        size = 0.75 + rand() * 0.75;
      }

      const gx = r * Math.cos(ang);
      const gz = r * Math.sin(ang);

      posHelix[i3] = gx; posHelix[i3 + 1] = y; posHelix[i3 + 2] = gz;
      posPine[i3] = gx; posPine[i3 + 1] = y; posPine[i3 + 2] = gz;
      posSpire[i3] = gx; posSpire[i3 + 1] = y; posSpire[i3 + 2] = gz;
      posHeart[i3] = gx; posHeart[i3 + 1] = y; posHeart[i3 + 2] = gz;

      meta[i4] = colorRole;
      meta[i4 + 1] = size;
      meta[i4 + 2] = phase;
      meta[i4 + 3] = 3.0; // kind = 3 (底座星环)
    } else if (i < 55000) {
      // 32:9 全景漫天飘雪（覆盖主驾左屏 x∈[-6, 2] 到副驾右屏 x∈[0, 10]）
      const sx = -5.5 + rand() * 15.5;
      const sy = -2.6 + rand() * 6.2;
      const sz = -3.8 + rand() * 6.8;

      posHelix[i3] = sx; posHelix[i3 + 1] = sy; posHelix[i3 + 2] = sz;
      posPine[i3] = sx; posPine[i3 + 1] = sy; posPine[i3 + 2] = sz;
      posSpire[i3] = sx; posSpire[i3 + 1] = sy; posSpire[i3 + 2] = sz;
      posHeart[i3] = sx; posHeart[i3 + 1] = sy; posHeart[i3 + 2] = sz;

      meta[i4] = 4.0;
      meta[i4 + 1] = 0.65 + Math.pow(rand(), 2.2) * 1.65;
      meta[i4 + 2] = phase;
      meta[i4 + 3] = 2.0; // kind = 2 (飘雪)
    } else {
      // 32:9 副驾右屏专属风景（x 中心约在 +4.7）：极光天幕 + 伴生水晶松林 + 星环地面延伸道
      const local = (i - 55000) / 9000;
      let rx, ry, rz, cRole, sz;

      if (local < 0.45) {
        // 横跨主副驾天际的璀璨流体极光星带 (x: +0.6 -> +9.4)
        const u = local / 0.45;
        rx = 0.6 + u * 8.8 + (rand() - 0.5) * 0.25;
        rz = -1.4 + Math.sin(u * Math.PI * 2.4) * 1.15 + (rand() - 0.5) * 0.35;
        const curtain = Math.pow(rand(), 1.45);
        ry = 0.95 + Math.sin(u * Math.PI * 3.2) * 0.45 + curtain * 1.55;
        cRole = curtain < 0.28 ? 5.0 : (u % 0.24 > 0.12 ? 1.0 : 0.0);
        sz = 1.15 + (1.0 - curtain) * 1.45;
      } else if (local < 0.82) {
        // 副驾侧两棵璀璨伴生流金水晶雪松（带螺旋金丝带与树顶亮星）
        const isSecond = local > 0.65;
        const cx = isSecond ? 6.35 : 3.75;
        const cz = isSecond ? -0.65 : -0.35;
        const hScale = isSecond ? 2.45 : 1.92;
        const t = Math.pow(rand(), 0.72);
        ry = -1.84 + t * hScale;
        const rMax = Math.pow(1.0 - t, 0.86) * (isSecond ? 0.94 : 0.76);
        const isMiniRibbon = rand() < 0.32;
        const ang = isMiniRibbon ? (t * TAU * 4.0 + (i % 2) * Math.PI) : (rand() * TAU);
        const spiral = isMiniRibbon ? 1.03 : Math.pow(rand(), 0.45);
        rx = cx + rMax * spiral * Math.cos(ang);
        rz = cz + rMax * spiral * Math.sin(ang);
        cRole = t > 0.93 ? 5.0 : (isMiniRibbon ? 1.0 : (rand() < 0.25 ? 4.0 : 0.0));
        sz = t > 0.93 ? 2.1 : (isMiniRibbon ? 1.45 : 0.95 + rand() * 0.85);
      } else {
        // 副驾地面星环涟漪光毯与漂浮许愿星灯
        const ang = rand() * TAU;
        const rad = 0.35 + Math.pow(rand(), 0.62) * 3.1;
        rx = 4.95 + rad * Math.cos(ang) * 1.25;
        rz = -0.45 + rad * Math.sin(ang) * 0.85;
        const isLantern = rand() < 0.22;
        ry = isLantern ? (-0.8 + rand() * 2.5) : (-1.86 + (rand() - 0.5) * 0.03);
        cRole = isLantern ? 5.0 : 6.0;
        sz = isLantern ? (1.95 + rand() * 1.35) : (0.95 + rand() * 0.8);
      }

      posHelix[i3] = rx; posHelix[i3 + 1] = ry; posHelix[i3 + 2] = rz;
      posPine[i3] = rx; posPine[i3 + 1] = ry; posPine[i3 + 2] = rz;
      posSpire[i3] = rx; posSpire[i3 + 1] = ry; posSpire[i3 + 2] = rz;
      posHeart[i3] = rx; posHeart[i3 + 1] = ry; posHeart[i3 + 2] = rz;

      meta[i4] = cRole;
      meta[i4 + 1] = sz;
      meta[i4 + 2] = phase;
      meta[i4 + 3] = 4.0; // kind = 4 (副驾全景扩展层)
    }

    // 主树粒子的 meta 写入
    if (i < 42000) {
      const isCrown = i >= 40200;
      const isRibbon = !isCrown && i >= 31000 && i < 38200;
      const isOrnament = !isCrown && !isRibbon && i >= 38200;
      let cRole = 0.0;
      let sz = 0.85 + rand() * 0.75;
      let kd = 0.0;
      if (isCrown) { cRole = 5.0; sz = 1.35 + rand() * 1.45; kd = 1.0; }
      else if (isRibbon) { cRole = 1.0; sz = 1.15 + rand() * 1.1; kd = 1.0; }
      else if (isOrnament) { cRole = i % 3 === 0 ? 3.0 : 4.0; sz = 2.05 + rand() * 1.35; kd = 1.0; }
      else {
        const rTest = Math.hypot(posHelix[i3], posHelix[i3 + 2]);
        cRole = rTest > 0.75 && rand() < 0.22 ? 4.0 : (rand() < 0.65 ? 0.0 : 2.0);
      }
      meta[i4] = cRole;
      meta[i4 + 1] = sz;
      meta[i4 + 2] = phase;
      meta[i4 + 3] = kd;
    }

    // Nebula 星云散开态：四旋臂浩瀚银河漩涡（全视界环绕沉浸）
    const armIdx = i % 4;
    const galR = 0.25 + Math.pow(rand(), 0.58) * 5.8;
    const armAngle = (armIdx / 4) * TAU + galR * 1.15 + (rand() - 0.5) * (0.55 + galR * 0.12);
    const galY = (rand() - 0.5) * (1.85 / (0.45 + galR * 0.45)) + Math.sin(armAngle * 2.0) * 0.22;
    const xCenterOffset = i >= 55000 ? 4.6 : 0.0;
    posNebula[i3] = xCenterOffset + galR * Math.cos(armAngle);
    posNebula[i3 + 1] = 0.2 + galY;
    posNebula[i3 + 2] = galR * Math.sin(armAngle);
  }

  return {
    totalCount,
    posHelix,
    posPine,
    posSpire,
    posHeart,
    posNebula,
    meta,
  };
}

/**
 * 将任意祝福语/名字通过离屏 Canvas 采样为 3D 烟花粒子目标点阵
 */
export function rasterizeTextToPoints(text, maxPoints = 3600) {
  const clean = (text || 'Merry Christmas').trim().slice(0, 18);
  const canvas = document.createElement('canvas');
  canvas.width = 960;
  canvas.height = 280;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const fontSize = clean.length <= 5 ? 132 : clean.length <= 9 ? 98 : 72;
  ctx.font = `700 ${fontSize}px "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", system-ui, sans-serif`;
  ctx.fillText(clean, canvas.width / 2, canvas.height / 2);

  const img = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
  const candidates = [];
  const step = 3;
  for (let y = 0; y < canvas.height; y += step) {
    for (let x = 0; x < canvas.width; x += step) {
      const alpha = img[(y * canvas.width + x) * 4 + 3];
      if (alpha > 110) {
        const nx = ((x - canvas.width / 2) / (canvas.height / 2)) * 0.92;
        const ny = ((canvas.height / 2 - y) / (canvas.height / 2)) * 0.92;
        candidates.push(nx, ny);
      }
    }
  }

  if (candidates.length === 0) return new Float32Array([0, 0, 0]);

  const totalCandidates = candidates.length / 2;
  const outCount = Math.min(maxPoints, totalCandidates);
  const out = new Float32Array(outCount * 3);
  for (let i = 0; i < outCount; i++) {
    const pick = Math.floor((i / outCount) * totalCandidates) * 2;
    out[i * 3] = candidates[pick] + (Math.random() - 0.5) * 0.015;
    out[i * 3 + 1] = candidates[pick + 1] + (Math.random() - 0.5) * 0.015;
    out[i * 3 + 2] = (Math.random() - 0.5) * 0.08;
  }
  return out;
}
