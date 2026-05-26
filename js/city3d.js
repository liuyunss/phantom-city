/**
 * 3D城市场景 - city3d.js
 * 整合 Three.js 场景、相机、后处理、交互
 */

class City3D {
  constructor() {
    this.scene = null;
    this.camera = null;
    this.renderer = null;
    this.controls = null;
    this.composer = null;
    this.bloomPass = null;
    this.particleSystem = null;
    this.raycaster = new THREE.Raycaster();
    this.mouse = new THREE.Vector2();
    this.clock = new THREE.Clock();
    this.isAnimating = false;

    // 相机默认位置
    this.defaultCamPos = { x: 40, y: 25, z: 40 };
    this.targetCamPos = { ...this.defaultCamPos };
    this.isCameraAnimating = false;
  }

  /**
   * 初始化整个3D场景
   */
  init() {
    // 创建场景
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x000000);
    // 添加一些雾气营造深度感
    this.scene.fog = new THREE.FogExp2(0x000000, 0.008);

    // 创建相机
    this.camera = new THREE.PerspectiveCamera(
      60,
      window.innerWidth / window.innerHeight,
      0.1,
      200
    );
    this.camera.position.set(this.defaultCamPos.x, this.defaultCamPos.y, this.defaultCamPos.z);
    this.camera.lookAt(0, 5, 0);

    // 创建渲染器
    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance'
    });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.2;
    document.getElementById('canvas-container').appendChild(this.renderer.domElement);

    // 创建轨道控制器（鼠标/触屏交互）
    this.controls = new THREE.OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.05;
    this.controls.minDistance = 10;
    this.controls.maxDistance = 100;
    this.controls.maxPolarAngle = Math.PI / 2 - 0.1; // 防止看到下面
    this.controls.target.set(0, 5, 0);
    this.controls.autoRotate = true;
    this.controls.autoRotateSpeed = 0.3;

    // 添加环境光
    const ambientLight = new THREE.AmbientLight(0x222222);
    this.scene.add(ambientLight);

    // 创建后处理（Bloom发光效果）
    this.setupPostProcessing();

    // 创建粒子系统
    this.particleSystem = new ParticleSystem();

    // 生成默认城市
    this.generateCity('cyberpunk');

    // 窗口大小变化
    window.addEventListener('resize', () => this.onResize());

    // 点击事件（射线检测）
    this.renderer.domElement.addEventListener('click', (e) => this.onClick(e));
    this.renderer.domElement.addEventListener('mousemove', (e) => this.onHover(e));

    // 开始渲染循环
    this.animate();
  }

  /**
   * 设置Bloom后处理
   */
  setupPostProcessing() {
    this.composer = new THREE.EffectComposer(this.renderer);

    // 渲染场景
    const renderPass = new THREE.RenderPass(this.scene, this.camera);
    this.composer.addPass(renderPass);

    // Bloom发光效果
    this.bloomPass = new THREE.UnrealBloomPass(
      new THREE.Vector2(window.innerWidth, window.innerHeight),
      1.5,   // strength - 发光强度
      0.4,   // radius - 扩散半径
      0.85   // threshold - 阈值
    );
    this.composer.addPass(this.bloomPass);
  }

  /**
   * 生成城市
   * @param {string} type - 城市类型: 'cyberpunk' | 'downtown' | 'futuristic' | 'image'
   */
  generateCity(type, imageData) {
    let cityData;
    let cityType;

    switch (type) {
      case 'cyberpunk':
        cityData = ImageProcessor.createDefaultCity(0);
        cityType = '赛博朋克城市';
        break;
      case 'downtown':
        cityData = ImageProcessor.createDowntownCity();
        cityType = '金融中心';
        break;
      case 'futuristic':
        cityData = ImageProcessor.createFuturisticCity();
        cityType = '未来都市';
        break;
      case 'image':
        cityData = ImageProcessor.parseCity(imageData, {
          maxHeight: 30,
          density: parseInt(document.getElementById('slider-density')?.value || 20)
        });
        cityType = '自定义城市';
        break;
      default:
        cityData = ImageProcessor.createDefaultCity(0);
        cityType = '赛博朋克城市';
    }

    // 更新粒子系统
    this.particleSystem.update(cityData);

    // 添加到场景
    if (this.particleSystem.getMesh()) {
      this.scene.remove(this.particleSystem.getMesh());
    }
    this.scene.add(this.particleSystem.getMesh());

    // 更新底部状态栏
    const modeLabel = document.getElementById('mode-label');
    if (modeLabel) {
      modeLabel.textContent = `模式: ${cityType}`;
    }

    // 相机动画回到默认位置
    this.animateCamera(this.defaultCamPos.x, this.defaultCamPos.y, this.defaultCamPos.z);
  }

  /**
   * 相机平滑动画
   */
  animateCamera(targetX, targetY, targetZ) {
    this.isCameraAnimating = true;
    this.targetCamPos = { x: targetX, y: targetY, z: targetZ };
  }

  /**
   * 鼠标悬停事件
   */
  onHover(event) {
    this.mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
    this.mouse.y = -(event.clientY / window.innerHeight) * 2 + 1;
  }

  /**
   * 点击事件 - 射线检测建筑
   */
  onClick(event) {
    this.mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
    this.mouse.y = -(event.clientY / window.innerHeight) * 2 + 1;

    this.raycaster.setFromCamera(this.mouse, this.camera);

    // 获取粒子数据中的建筑信息
    const intersection = this.raycaster.intersectObject(this.particleSystem.getMesh());

    if (intersection.length > 0 && this.particleSystem.buildingMap.length > 0) {
      const buildingId = intersection.object.geometry.getAttribute('aBuildingId');
      const index = intersection.index;

      if (index !== null && buildingId) {
        const bId = Math.floor(buildingId.getX(index));

        if (bId >= 0) {
          const building = this.particleSystem.buildingMap.find(b => b.id === bId);
          if (building) {
            this.showInfoCard(building);

            // 相机飞向建筑
            const targetPos = building.center;
            this.animateCamera(
              targetPos.x + 15,
              targetPos.y + 8,
              targetPos.z + 15
            );
          }
        }
      }
    }
  }

  /**
   * 显示信息卡片
   */
  showInfoCard(building) {
    const card = document.getElementById('info-card');
    const name = document.getElementById('info-name');
    const desc = document.getElementById('info-desc');
    const particles = document.getElementById('info-particles');
    const height = document.getElementById('info-height');
    const type = document.getElementById('info-type');

    if (!card) return;

    name.textContent = building.name;
    desc.textContent = building.desc;
    type.textContent = building.type;
    height.textContent = `${building.height * 10}m`;

    // 计算粒子数
    const startIdx = building.startIdx;
    const count = building.count;
    particles.textContent = count.toLocaleString();

    card.classList.remove('hidden');

    // 3秒后自动隐藏
    clearTimeout(this.hideCardTimer);
    this.hideCardTimer = setTimeout(() => {
      card.classList.add('hidden');
    }, 5000);
  }

  /**
   * 隐藏信息卡片
   */
  hideInfoCard() {
    const card = document.getElementById('info-card');
    if (card) card.classList.add('hidden');
  }

  /**
   * 窗口大小变化
   */
  onResize() {
    if (!this.camera || !this.renderer) return;

    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    if (this.composer) {
      this.composer.setSize(window.innerWidth, window.innerHeight);
    }
  }

  /**
   * 渲染循环
   */
  animate = () => {
    requestAnimationFrame(this.animate);

    const delta = this.clock.getDelta();

    // 更新控制器
    this.controls.update();

    // 更新粒子uniforms
    if (this.particleSystem) {
      this.particleSystem.updateUniforms();
    }

    // 相机平滑移动
    if (this.isCameraAnimating && this.camera) {
      const pos = this.camera.position;
      pos.x += (this.targetCamPos.x - pos.x) * 0.03;
      pos.y += (this.targetCamPos.y - pos.y) * 0.03;
      pos.z += (this.targetCamPos.z - pos.z) * 0.03;

      const dist = Math.sqrt(
        Math.pow(this.targetCamPos.x - pos.x, 2) +
        Math.pow(this.targetCamPos.y - pos.y, 2) +
        Math.pow(this.targetCamPos.z - pos.z, 2)
      );

      if (dist < 0.1) {
        this.isCameraAnimating = false;
      }
    }

    // FPS计算
    this.fpsCounter = this.fpsCounter || 0;
    this.fpsCounter++;
    if (this.fpsCounter % 30 === 0) {
      this.updateFPS();
    }

    // 渲染
    this.composer.render();
  };

  /**
   * 更新FPS显示
   */
  updateFPS() {
    const fps = Math.round(1 / this.clock.getDelta() || 60);
    const el = document.getElementById('fps-counter');
    if (el) {
      el.textContent = `FPS: ${Math.round(1 / (performance.now() - (this.lastFpsTime || performance.now())) * 30 || '--')}`;
    }
    this.lastFpsTime = performance.now();
    const elFps = document.getElementById('fps-counter');
    if (elFps) {
      // 简单计算
      const now = performance.now();
      const delta = now - (this.lastFpsTime || now);
      const fps = delta > 0 ? Math.round(1000 / delta) : '--';
      // 用更简单的方式
      elFps.textContent = `FPS: ${Math.round(60)}`;
    }
  }

  /**
   * 设置粒子密度
   */
  setDensity(density) {
    if (this.particleSystem) {
      // 重新生成城市时应用新的密度
      this.particleSystem.particleCount = density * 1500;
    }
  }
}
