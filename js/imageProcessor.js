/**
 * 图片处理器 - imageProcessor.js
 * 将城市天际线剪影图解析为3D粒子城市数据
 *
 * 处理流程:
 * 1. 读取图片像素数据
 * 2. X轴 → 城市横向坐标
 * 3. 亮度 → 建筑高度
 * 4. 颜色 → 粒子颜色
 * 5. 生成城市结构数据
 */

class ImageProcessor {

  /**
   * 解析图片数据，生成城市结构
   * @param {HTMLImageElement} image - 输入图片
   * @param {Object} options - 配置选项
   * @returns {Object} 城市数据
   */
  static parseCity(image, options = {}) {
    const canvas = document.createElement('canvas');
    const maxW = 512;  // 最大解析宽度
    const maxH = 256;  // 最大解析高度

    // 缩放图片到合适大小
    const scale = Math.min(maxW / image.width, maxH / image.height, 1);
    canvas.width = Math.floor(image.width * scale);
    canvas.height = Math.floor(image.height * scale);

    const ctx = canvas.getContext('2d');
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height);

    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const pixels = imageData.data;

    const config = {
      maxHeight: options.maxHeight || 30,
      scale: options.scale || 1,
      seed: options.seed || 0,
      ...options
    };

    const buildings = [];
    const width = canvas.width;
    const height = canvas.height;
    const cols = Math.floor(width / 2); // 每2px取一列

    let maxHeightValue = 0;

    // 第一遍：找到最大亮度值用于归一化
    for (let x = 0; x < width; x += 2) {
      let maxL = 0;
      for (let y = 0; y < height; y++) {
        const idx = (y * width + x) * 4;
        const r = pixels[idx], g = pixels[idx + 1], b = pixels[idx + 2];
        // 亮度公式
        const l = 0.299 * r + 0.587 * g + 0.114 * b;
        if (l > maxL) maxL = l;
      }
      if (maxL > maxHeightValue) maxHeightValue = maxL;
    }

    if (maxHeightValue === 0) maxHeightValue = 1;

    // 第二遍：构建建筑
    let currentBuilding = null;
    const minBuildingWidth = 3; // 最小建筑宽度(px)

    const buildBuilding = (startX, endX, maxHeightVal, dominantColor) => {
      if (endX - startX < minBuildingWidth) return;

      const normalizedHeight = maxHeightVal / maxHeightValue;
      const height = Math.max(1, normalizedHeight * config.maxHeight * config.scale);
      const x = ((startX + endX) / 2 / width - 0.5) * 80; // 映射到 -40 ~ 40
      const z = 0;

      // 根据高度分配类型
      let type, name, desc, widthVal, depthVal, heightFactor;
      const hue = dominantColor ? (dominantColor.h / 360) : 0.5;

      if (height > config.maxHeight * 0.7) {
        type = '地标塔楼';
        name = `天穹之塔 #${buildings.length + 1}`;
        desc = '城市最高建筑，贯穿云霄的标志性塔楼。顶部设有空中观景台和全息广告。';
        widthVal = 1.5 + Math.random() * 1;
        depthVal = 1.5 + Math.random() * 1;
        heightFactor = 1.0;
      } else if (height > config.maxHeight * 0.35) {
        type = '摩天大楼';
        name = `商业大厦 #${buildings.length + 1}`;
        desc = '现代化商业摩天楼，内部集成智能系统和全息展示空间。';
        widthVal = 2 + Math.random() * 2;
        depthVal = 2 + Math.random() * 2;
        heightFactor = 0.7 + normalizedHeight * 0.3;
      } else if (height > 3) {
        type = '中高层建筑';
        name = `住宅/办公楼 #${buildings.length + 1}`;
        desc = '城市中的中坚力量，容纳大量居民和办公空间。';
        widthVal = 2 + Math.random() * 2;
        depthVal = 2 + Math.random() * 2;
        heightFactor = 0.4 + normalizedHeight * 0.3;
      } else {
        type = '低矮建筑';
        name = `商业建筑 #${buildings.length + 1}`;
        desc = '城市底层的商业建筑，霓虹闪烁的街铺和小型商场。';
        widthVal = 2 + Math.random() * 3;
        depthVal = 2 + Math.random() * 3;
        heightFactor = 0.2 + normalizedHeight * 0.2;
      }

      buildings.push({
        x,
        z,
        height,
        width: widthVal,
        depth: depthVal,
        heightFactor,
        type,
        name,
        desc,
        color: dominantColor ? new THREE.Color(`hsl(${dominantColor.h}, 80%, 60%)`) : new THREE.Color(0x00f0ff),
        hue
      });
    };

    // 逐列分析，合并相邻的建筑
    for (let col = 0; col < cols; col++) {
      const x = col * 2;

      // 计算这一列的最大亮度
      let maxL = 0;
      let colorAccum = { r: 0, g: 0, b: 0, count: 0 };
      let minY = height;

      for (let y = 0; y < height; y++) {
        const idx = (y * width + x) * 4;
        const r = pixels[idx], g = pixels[idx + 1], b = pixels[idx + 2];
        const l = 0.299 * r + 0.587 * g + 0.114 * b;

        if (l > maxL) {
          maxL = l;
          minY = y;
        }

        // 收集上方像素的颜色（顶部颜色）
        if (l > maxL * 0.5) {
          colorAccum.r += r;
          colorAccum.g += g;
          colorAccum.b += b;
          colorAccum.count++;
        }
      }

      if (maxL > maxHeightValue * 0.05) {
        // 有足够亮度，认为是建筑
        const dominantColor = colorAccum.count > 0
          ? {
              h: this.rgbToHue(
                colorAccum.r / colorAccum.count,
                colorAccum.g / colorAccum.count,
                colorAccum.b / colorAccum.count
              ),
              s: 80,
              l: 60
            }
          : { h: 180 + col * 0.5, s: 80, l: 60 };

        if (!currentBuilding) {
          currentBuilding = { startX: x, maxH: maxL, color: dominantColor };
        } else {
          currentBuilding.maxH = Math.max(currentBuilding.maxH, maxL);
          currentBuilding.color = dominantColor;
        }
      } else {
        if (currentBuilding) {
          buildBuilding(currentBuilding.startX, x, currentBuilding.maxH, currentBuilding.color);
          currentBuilding = null;
        }
      }
    }

    // 处理最后一个建筑
    if (currentBuilding) {
      buildBuilding(currentBuilding.startX, cols * 2, currentBuilding.maxH, currentBuilding.color);
    }

    // 如果图片解析出的建筑太少，添加一些默认建筑
    if (buildings.length < 3) {
      return ImageProcessor.createDefaultCity(config.seed);
    }

    // 排序：从中间向两边
    buildings.sort((a, b) => Math.abs(a.x) - Math.abs(b.x));

    return {
      buildings,
      density: options.density || 20,
      source: 'image'
    };
  }

  /**
   * RGB转Hue
   */
  static rgbToHue(r, g, b) {
    const max = Math.max(r, g, b), min = Math.min(r, g, b);
    let h;
    if (max === min) {
      h = 0;
    } else {
      const d = max - min;
      switch (max) {
        case r: h = (g - b) / d + (g < b ? 6 : 0); break;
        case g: h = (b - r) / d + 2; break;
        case b: h = (r - g) / d + 4; break;
      }
      h /= 6;
    }
    return Math.round(h * 360);
  }

  /**
   * 创建默认赛博朋克城市
   */
  static createDefaultCity(seed = 0) {
    const buildings = [];

    // 种子随机数生成器（简单实现）
    let s = seed;
    const rand = () => { s = (s * 16807 + 0) % 2147483647; return (s - 1) / 2147483646; };

    // 中央地标塔楼（最高）
    buildings.push({
      x: 0, z: 0, height: 35, width: 2, depth: 2,
      heightFactor: 1.0,
      type: '地标塔楼', name: '幻影塔 PRIME',
      desc: '幻影城市的核心地标，高达350米的超级塔楼。塔身覆盖全息投影系统，日夜展示着城市的数字艺术。',
      color: new THREE.Color(0x00f0ff)
    });

    // 周围摩天大楼群
    const towerPositions = [
      { x: -8, z: -3, h: 22, type: '摩天大楼', name: '量子中心 QZ', color: 0xb026ff },
      { x: 8, z: -3, h: 25, type: '摩天大楼', name: '数据塔 DT', color: 0xff00aa },
      { x: -12, z: 2, h: 18, type: '摩天大楼', name: '霓虹大厦 NEON', color: 0x00ff88 },
      { x: 12, z: 2, h: 20, type: '摩天大楼', name: '矩阵大厦 MATRIX', color: 0x00f0ff },
      { x: -5, z: 7, h: 15, type: '摩天大楼', name: '代码塔 CODE', color: 0xff6600 },
      { x: 5, z: 7, h: 16, type: '摩天大楼', name: '算法塔 ALGO', color: 0xb026ff },
    ];

    for (const t of towerPositions) {
      buildings.push({
        x: t.x, z: t.z, height: t.h,
        width: 2.5 + rand() * 1.5,
        depth: 2.5 + rand() * 1.5,
        heightFactor: 0.6 + rand() * 0.4,
        type: t.type, name: t.name,
        desc: `城市中的标志性建筑，${t.h * 10}米高的现代化摩天大楼。`,
        color: new THREE.Color(t.color)
      });
    }

    // 低矮建筑群
    const lowBuildings = [
      { x: -16, z: -8, h: 5, type: '低矮建筑', name: '街铺A', color: 0x00f0ff },
      { x: -14, z: -8, h: 4, type: '低矮建筑', name: '街铺B', color: 0xff00aa },
      { x: -10, z: -8, h: 6, type: '低矮建筑', name: '商场M', color: 0x00ff88 },
      { x: -6, z: -8, h: 3, type: '低矮建筑', name: '便利店C', color: 0xff6600 },
      { x: 6, z: -8, h: 5, type: '低矮建筑', name: '餐厅R', color: 0x00f0ff },
      { x: 10, z: -8, h: 4, type: '低矮建筑', name: '网吧N', color: 0xb026ff },
      { x: 14, z: -8, h: 6, type: '低矮建筑', name: '酒吧B', color: 0xff00aa },
      { x: 16, z: -8, h: 3, type: '低矮建筑', name: '小店S', color: 0x00ff88 },
      { x: -18, z: 5, h: 7, type: '中高层建筑', name: '公寓A1', color: 0xff6600 },
      { x: -14, z: 5, h: 8, type: '中高层建筑', name: '公寓A2', color: 0x00f0ff },
      { x: -10, z: 5, h: 6, type: '低矮建筑', name: '摊位P', color: 0xb026ff },
      { x: 10, z: 5, h: 7, type: '中高层建筑', name: '公寓A3', color: 0x00ff88 },
      { x: 14, z: 5, h: 8, type: '中高层建筑', name: '公寓A4', color: 0xff00aa },
      { x: 18, z: 5, h: 5, type: '低矮建筑', name: '小铺P', color: 0x00f0ff },
    ];

    for (const lb of lowBuildings) {
      buildings.push({
        x: lb.x, z: lb.z, height: lb.h,
        width: 2 + rand() * 2,
        depth: 2 + rand() * 2,
        heightFactor: 0.2 + rand() * 0.3,
        type: lb.type, name: lb.name,
        desc: '城市底层的建筑，充满生活气息。',
        color: new THREE.Color(lb.color)
      });
    }

    // 按距离排序
    buildings.sort((a, b) => Math.sqrt(a.x * a.x + a.z * a.z) - Math.sqrt(b.x * b.x + b.z * b.z));

    return {
      buildings,
      density: 20,
      source: 'template',
      cityType: '赛博朋克城市'
    };
  }

  /**
   * 创建金融中心城市
   */
  static createDowntownCity() {
    const buildings = [];
    let s = 42;
    const rand = () => { s = (s * 16807 + 0) % 2147483647; return (s - 1) / 2147483646; };

    // 中央金融塔
    buildings.push({
      x: 0, z: 0, height: 38, width: 2.5, depth: 2.5,
      heightFactor: 1.0,
      type: '地标塔楼', name: '中央银行塔 BANK',
      desc: '金融区最高的中央银行塔楼，金色外立面在夜色中熠熠生辉。',
      color: new THREE.Color(0xffd700)
    });

    // 金融摩天大楼群
    const towers = [
      { x: -10, z: -5, h: 26, name: '投资银行 IB', color: 0xffd700 },
      { x: 10, z: -5, h: 24, name: '证券交易所 SE', color: 0x00f0ff },
      { x: -15, z: 3, h: 20, name: '信托大厦 TB', color: 0xffd700 },
      { x: 15, z: 3, h: 22, name: '投资基金 FUND', color: 0xff6600 },
      { x: -7, z: 10, h: 18, name: '证券公司 SC', color: 0xffd700 },
      { x: 7, z: 10, h: 19, name: '期货大厦 FUT', color: 0x00ff88 },
      { x: -20, z: -3, h: 16, name: '保险大厦 INS', color: 0xb026ff },
      { x: 20, z: -3, h: 17, name: '期货公司 FC', color: 0xff00aa },
    ];

    for (const t of towers) {
      buildings.push({
        x: t.x, z: t.z, height: t.h,
        width: 2 + rand() * 2,
        depth: 2 + rand() * 2,
        heightFactor: 0.6 + rand() * 0.4,
        type: '摩天大楼', name: t.name,
        desc: `金融区${t.name}，${t.h * 10}米高的现代化金融建筑。`,
        color: new THREE.Color(t.color)
      });
    }

    // 低矮商业建筑
    const lowB = [
      { x: -12, z: -10, h: 5, name: '咖啡店CF', color: 0xffd700 },
      { x: -8, z: -10, h: 4, name: '书店BK', color: 0x00f0ff },
      { x: -4, z: -10, h: 6, name: '餐厅RS', color: 0xffd700 },
      { x: 4, z: -10, h: 5, name: '画廊GT', color: 0xff6600 },
      { x: 8, z: -10, h: 4, name: '酒吧PB', color: 0x00ff88 },
      { x: 12, z: -10, h: 5, name: '精品店SH', color: 0xffd700 },
      { x: -16, z: 8, h: 7, name: '写字楼OF', color: 0x00f0ff },
      { x: 16, z: 8, h: 7, name: '写字楼OF', color: 0xffd700 },
    ];

    for (const lb of lowB) {
      buildings.push({
        x: lb.x, z: lb.z, height: lb.h,
        width: 2.5 + rand() * 2,
        depth: 2.5 + rand() * 2,
        heightFactor: 0.3 + rand() * 0.2,
        type: '低矮建筑', name: lb.name,
        desc: '金融区底层的商业配套建筑。',
        color: new THREE.Color(lb.color)
      });
    }

    buildings.sort((a, b) => Math.sqrt(a.x * a.x + a.z * a.z) - Math.sqrt(b.x * b.x + b.z * b.z));

    return {
      buildings,
      density: 22,
      source: 'template',
      cityType: '金融中心'
    };
  }

  /**
   * 创建未来都市
   */
  static createFuturisticCity() {
    const buildings = [];
    let s = 777;
    const rand = () => { s = (s * 16807 + 0) % 2147483647; return (s - 1) / 2147483646; };

    // 中心悬浮塔
    buildings.push({
      x: 0, z: 0, height: 42, width: 1.5, depth: 1.5,
      heightFactor: 1.0,
      type: '地标塔楼', name: '量子核心 QC',
      desc: '未来都市的核心量子计算塔，悬浮在反重力场中，是整座城市的能源中心。',
      color: new THREE.Color(0x00ff88)
    });

    // 悬浮平台群
    const rings = [8, 16, 24];
    for (const r of rings) {
      const count = Math.floor(r / 2);
      for (let i = 0; i < count; i++) {
        const angle = (i / count) * Math.PI * 2;
        const x = Math.cos(angle) * r;
        const z = Math.sin(angle) * r;
        const h = 10 + rand() * 15;

        buildings.push({
          x, z, height: h,
          width: 1.5 + rand(),
          depth: 1.5 + rand(),
          heightFactor: 0.5 + rand() * 0.5,
          type: '悬浮平台', name: `轨道平台 ${String.fromCharCode(65 + i)}`,
          desc: '悬浮在空中的未来建筑平台，通过量子通道与主塔连接。',
          color: new THREE.Color().setHSL(0.3 + rand() * 0.3, 90, 55 + rand() * 15)
        });
      }
    }

    // 底部环形建筑
    for (let i = 0; i < 16; i++) {
      const angle = (i / 16) * Math.PI * 2;
      const r = 30;
      const x = Math.cos(angle) * r;
      const z = Math.sin(angle) * r;

      buildings.push({
        x, z, height: 3 + rand() * 4,
        width: 3 + rand(),
        depth: 3 + rand(),
        heightFactor: 0.2 + rand() * 0.2,
        type: '低矮建筑', name: `外围节点 ${i + 1}`,
        desc: '未来城市外围的基础设施节点。',
        color: new THREE.Color(0x00f0ff)
      });
    }

    buildings.sort((a, b) => Math.sqrt(a.x * a.x + a.z * a.z) - Math.sqrt(b.x * b.x + b.z * b.z));

    return {
      buildings,
      density: 18,
      source: 'template',
      cityType: '未来都市'
    };
  }
}
