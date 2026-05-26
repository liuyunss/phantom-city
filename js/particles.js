/**
 * 粒子系统 - Particles.js
 * 基于 Three.js 的 GPU 粒子渲染
 * 使用 ShaderMaterial 实现高性能粒子动画
 */

class ParticleSystem {
  constructor() {
    this.particleCount = 30000;
    this.particleSize = 3.0;
    this.flashSpeed = 8;
    this.geometry = null;
    this.material = null;
    this.points = null;
    this.particleData = [];     // 存储每个粒子的信息
    this.buildingMap = [];      // 建筑映射信息
    this.time = 0;
  }

  /**
   * 初始化粒子着色器材质
   * 使用自定义 shader 实现闪烁、呼吸光效
   */
  createMaterial() {
    this.material = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uSize: { value: this.particleSize },
        uPixelRatio: { value: Math.min(window.devicePixelRatio, 2) }
      },
      vertexShader: `
        uniform float uTime;
        uniform float uSize;
        uniform float uPixelRatio;

        attribute float aRandom;
        attribute float aFlash;
        attribute float aBuildingId;
        attribute vec3 aTargetPos;

        varying vec3 vColor;
        varying float vAlpha;
        varying float vBuildingId;

        void main() {
          vBuildingId = aBuildingId;

          // 粒子闪烁
          float flash = sin(uTime * aFlash + aRandom * 6.28) * 0.5 + 0.5;
          vAlpha = 0.4 + flash * 0.6;

          // 呼吸效果 - 粒子在目标位置和随机位置间轻微偏移
          vec3 pos = mix(position, aTargetPos, 0.0 + flash * 0.01);
          pos.y += sin(uTime * 0.5 + aRandom * 10.0) * 0.02;

          vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
          gl_PointSize = uSize * uPixelRatio * (80.0 / -mvPosition.z);
          gl_Position = projectionMatrix * mvPosition;

          // 将颜色从 uniform 中传递
          vColor = vec3(1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;

        varying vec3 vColor;
        varying float vAlpha;
        varying float vBuildingId;

        void main() {
          // 圆形粒子
          float dist = distance(gl_PointCoord, vec2(0.5));
          if (dist > 0.5) discard;

          // 边缘柔和
          float alpha = smoothstep(0.5, 0.1, dist) * vAlpha;

          // 核心更亮
          float core = smoothstep(0.2, 0.0, dist);
          vec3 color = vColor + vec3(0.3) * core;

          gl_FragColor = vec4(color, alpha * 0.8);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
  }

  /**
   * 创建粒子几何体
   */
  createGeometry() {
    this.geometry = new THREE.BufferGeometry();
  }

  /**
   * 从城市数据构建粒子
   * @param {Object} cityData - 城市数据，包含建筑信息
   */
  update(cityData) {
    const positions = [];
    const colors = [];
    const randoms = [];
    const flashes = [];
    const buildingIds = [];
    const targetPositions = [];
    this.particleData = [];
    this.buildingMap = [];

    let particleIndex = 0;

    // 颜色方案
    const colorCyberpunk = [
      new THREE.Color(0x00f0ff),  // 青色
      new THREE.Color(0xb026ff),  // 紫色
      new THREE.Color(0xff00aa),  // 品红
      new THREE.Color(0x00ff88),  // 绿色
      new THREE.Color(0xff6600)   // 橙色
    ];

    const buildings = cityData.buildings;

    for (let b = 0; b < buildings.length; b++) {
      const building = buildings[b];
      const colorBase = building.color || colorCyberpunk[b % colorCyberpunk.length];
      const density = cityData.density || 20;
      const buildingParticles = Math.floor(density * building.heightFactor * 50);

      const bx = building.x;
      const bz = building.z;
      const bh = building.height;
      const bw = building.width;
      const bd = building.depth;

      this.buildingMap.push({
        id: b,
        name: building.name,
        type: building.type,
        desc: building.desc,
        startIdx: particleIndex,
        count: buildingParticles,
        height: building.height,
        center: new THREE.Vector3(bx, bh / 2, bz)
      });

      for (let i = 0; i < buildingParticles && particleIndex < this.particleCount; i++) {
        // 在建筑体积内随机分布粒子
        const nx = Math.random() - 0.5;
        const ny = Math.random();
        const nz = Math.random() - 0.5;

        const px = bx + nx * bw;
        const py = ny * bh;
        const pz = bz + nz * bd;

        // 随机位置（作为动画效果）
        const rx = px + (Math.random() - 0.5) * 0.5;
        const ry = py + (Math.random() - 0.5) * 0.5;
        const rz = pz + (Math.random() - 0.5) * 0.5;

        positions.push(rx, ry, rz);
        targetPositions.push(px, py, pz);

        // 颜色渐变：底部偏暗，顶部偏亮
        const t = ny;
        const color = colorBase.clone().lerp(new THREE.Color(0xffffff), t * 0.3);
        colors.push(color.r, color.g, color.b);

        randoms.push(Math.random());
        flashes.push(0.5 + Math.random() * 1.5);
        buildingIds.push(b);

        this.particleData.push({
          index: particleIndex,
          buildingId: b,
          position: new THREE.Vector3(px, py, pz)
        });

        particleIndex++;
      }
    }

    // 添加空中漂浮粒子（氛围效果）
    const ambientCount = Math.floor(this.particleCount * 0.1);
    for (let i = 0; i < ambientCount && particleIndex < this.particleCount; i++) {
      const angle = Math.random() * Math.PI * 2;
      const radius = 5 + Math.random() * 40;
      const px = Math.cos(angle) * radius;
      const pz = Math.sin(angle) * radius;
      const py = 5 + Math.random() * 30;

      const color = new THREE.Color().setHSL(0.5 + Math.random() * 0.3, 1, 0.5 + Math.random() * 0.3);

      positions.push(px, py, pz);
      targetPositions.push(px, py, pz);
      colors.push(color.r, color.g, color.b);
      randoms.push(Math.random());
      flashes.push(0.3 + Math.random() * 0.5);
      buildingIds.push(-1);

      particleIndex++;
    }

    // 街道粒子线
    const streetParticles = Math.floor(this.particleCount * 0.05);
    for (let i = 0; i < streetParticles && particleIndex < this.particleCount; i++) {
      const lane = (Math.floor(Math.random() * 8) - 4) * 4;
      const px = (Math.random() - 0.5) * 80;
      const pz = lane;
      const py = 0.1 + Math.random() * 0.2;

      const color = new THREE.Color(0x4444ff);

      positions.push(px, py, pz);
      targetPositions.push(px, py, pz);
      colors.push(color.r, color.g, color.b);
      randoms.push(Math.random());
      flashes.push(2 + Math.random() * 3);
      buildingIds.push(-2);

      particleIndex++;
    }

    // 截断超出部分
    const count = Math.min(particleIndex, this.particleCount);

    this.geometry = new THREE.BufferGeometry();
    this.geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions.slice(0, count * 3), 3));
    this.geometry.setAttribute('aTargetPos', new THREE.Float32BufferAttribute(targetPositions.slice(0, count * 3), 3));
    this.geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors.slice(0, count * 3), 3));
    this.geometry.setAttribute('aRandom', new THREE.Float32BufferAttribute(randoms.slice(0, count), 1));
    this.geometry.setAttribute('aFlash', new THREE.Float32BufferAttribute(flashes.slice(0, count), 1));
    this.geometry.setAttribute('aBuildingId', new THREE.Float32BufferAttribute(buildingIds.slice(0, count), 1));

    // 更新粒子数量
    this.particleCount = count;

    // 创建或更新粒子对象
    if (this.points) {
      this.points.geometry = this.geometry;
    } else {
      this.createMaterial();
      this.points = new THREE.Points(this.geometry, this.material);
      this.points.frustumCulled = false;
    }

    // 更新粒子总数
    this.updateCount();
  }

  /**
   * 更新粒子数量显示
   */
  updateCount() {
    const el = document.getElementById('particle-count');
    if (el) {
      el.textContent = `粒子: ${this.particleCount.toLocaleString()}`;
    }
  }

  /**
   * 动画循环中更新uniforms
   */
  updateUniforms() {
    if (this.material) {
      this.time += 0.016;
      this.material.uniforms.uTime.value = this.time;
      this.material.uniforms.uSize.value = this.particleSize;
    }
  }

  /**
   * 更新粒子大小
   */
  setSize(size) {
    this.particleSize = size;
  }

  /**
   * 获取粒子对象
   */
  getMesh() {
    return this.points;
  }
}
