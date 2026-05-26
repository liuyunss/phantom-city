/**
 * 幻影城市 - 主入口 main.js
 * 整合所有模块，处理UI交互
 */

// 全局场景实例
let cityScene = null;

/**
 * 页面加载完成后初始化
 */
window.addEventListener('DOMContentLoaded', () => {
  // 初始化3D场景
  cityScene = new City3D();
  cityScene.init();

  // 设置加载完成动画
  setTimeout(() => {
    const loader = document.getElementById('loader');
    if (loader) loader.classList.add('hidden');
  }, 800);

  // 绑定所有UI事件
  bindEvents();
});

/**
 * 绑定所有UI交互事件
 */
function bindEvents() {
  // --- 城市模板按钮 ---
  document.getElementById('btn-cyberpunk')?.addEventListener('click', () => {
    setActiveBtn('btn-cyberpunk');
    cityScene?.generateCity('cyberpunk');
    hideInfoCard();
  });

  document.getElementById('btn-downtown')?.addEventListener('click', () => {
    setActiveBtn('btn-downtown');
    cityScene?.generateCity('downtown');
    hideInfoCard();
  });

  document.getElementById('btn-futuristic')?.addEventListener('click', () => {
    setActiveBtn('btn-futuristic');
    cityScene?.generateCity('futuristic');
    hideInfoCard();
  });

  // --- 文件上传 ---
  const fileInput = document.getElementById('file-input');
  const uploadArea = document.getElementById('upload-area');
  const previewContainer = document.getElementById('preview-container');
  const previewImg = document.getElementById('preview-img');

  if (fileInput) {
    // 点击上传
    uploadArea?.addEventListener('click', () => fileInput.click());

    fileInput.addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (file && file.type.startsWith('image/')) {
        handleImageUpload(file);
      }
    });
  }

  // 拖拽上传
  uploadArea?.addEventListener('dragover', (e) => {
    e.preventDefault();
    uploadArea.classList.add('drag-over');
  });

  uploadArea?.addEventListener('dragleave', () => {
    uploadArea.classList.remove('drag-over');
  });

  uploadArea?.addEventListener('drop', (e) => {
    e.preventDefault();
    uploadArea.classList.remove('drag-over');
    const file = e.dataTransfer.files[0];
    if (file && file.type.startsWith('image/')) {
      handleImageUpload(file);
    }
  });

  // 生成按钮
  document.getElementById('btn-generate')?.addEventListener('click', () => {
    if (window.currentUploadImage) {
      cityScene?.generateCity('image', window.currentUploadImage);
      hideInfoCard();
    }
  });

  // 重置按钮
  document.getElementById('btn-reset')?.addEventListener('click', () => {
    resetImageUpload();
    cityScene?.generateCity('cyberpunk');
    setActiveBtn('btn-cyberpunk');
    hideInfoCard();
  });

  // --- 滑块 ---
  const sliderDensity = document.getElementById('slider-density');
  const sliderFlash = document.getElementById('slider-flash');
  const sliderSize = document.getElementById('slider-size');

  if (sliderDensity) {
    sliderDensity.addEventListener('input', (e) => {
      const val = e.target.value;
      const valEl = document.getElementById('val-density');
      if (valEl) valEl.textContent = val;
    });
    sliderDensity.addEventListener('change', (e) => {
      const density = parseInt(e.target.value);
      // 更新当前城市的密度并重新生成
      if (cityScene?.particleSystem) {
        cityScene.particleSystem.particleCount = density * 1500;
        // 从当前数据重新生成粒子
        // 注意：实际项目中这里需要保存当前cityData
      }
    });
  }

  if (sliderFlash) {
    sliderFlash.addEventListener('input', (e) => {
      const val = e.target.value;
      const valEl = document.getElementById('val-flash');
      if (valEl) valEl.textContent = val;
    });
    sliderFlash.addEventListener('change', (e) => {
      if (cityScene?.particleSystem) {
        cityScene.particleSystem.flashSpeed = parseFloat(e.target.value);
      }
    });
  }

  if (sliderSize) {
    sliderSize.addEventListener('input', (e) => {
      const val = e.target.value;
      const valEl = document.getElementById('val-size');
      if (valEl) valEl.textContent = val;
    });
    sliderSize.addEventListener('change', (e) => {
      const size = parseFloat(e.target.value);
      if (cityScene?.particleSystem) {
        cityScene.particleSystem.setSize(size);
      }
    });
  }

  // --- 信息卡片关闭 ---
  document.getElementById('info-close')?.addEventListener('click', hideInfoCard);

  // --- 右键菜单禁用 ---
  document.addEventListener('contextmenu', (e) => {
    if (e.target.tagName === 'CANVAS') {
      e.preventDefault();
    }
  });
}

/**
 * 处理图片上传
 */
function handleImageUpload(file) {
  const reader = new FileReader();
  reader.onload = (e) => {
    const img = new Image();
    img.onload = () => {
      // 保存为全局变量
      window.currentUploadImage = img;

      // 显示预览
      const previewImg = document.getElementById('preview-img');
      const previewContainer = document.getElementById('preview-container');
      const uploadArea = document.getElementById('upload-area');

      if (previewImg) {
        previewImg.src = e.target.result;
      }
      if (previewContainer) {
        previewContainer.classList.remove('hidden');
      }
      if (uploadArea) {
        uploadArea.style.display = 'none';
      }
    };
    img.src = e.target.result;
  };
  reader.readAsDataURL(file);
}

/**
 * 重置图片上传状态
 */
function resetImageUpload() {
  window.currentUploadImage = null;
  const fileInput = document.getElementById('file-input');
  const previewContainer = document.getElementById('preview-container');
  const uploadArea = document.getElementById('upload-area');

  if (fileInput) fileInput.value = '';
  if (previewContainer) previewContainer.classList.add('hidden');
  if (uploadArea) uploadArea.style.display = '';
}

/**
 * 隐藏信息卡片
 */
function hideInfoCard() {
  const card = document.getElementById('info-card');
  if (card) card.classList.add('hidden');
}

/**
 * 设置激活的按钮
 */
function setActiveBtn(btnId) {
  document.querySelectorAll('.ctrl-btn:not(.generate):not(.reset)').forEach(btn => {
    btn.classList.remove('active');
  });
  const btn = document.getElementById(btnId);
  if (btn) btn.classList.add('active');
}
