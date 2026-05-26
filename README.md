# 🌆 幻影城市 Phantom City

> 一个基于 Three.js 的 3D 粒子城市可视化项目

赛博朋克风格的粒子城市效果，支持图片生成自定义城市。

![幻影城市](https://gitee.com/theskies/phantom-city/raw/master/screenshot.png)

## ✨ 特性

- 🎆 **粒子城市渲染** - 使用 Three.js + ShaderMaterial 高效渲染 30000+ 粒子
- 🌃 **赛博朋克美学** - 蓝/青/紫/品红渐变，闪烁呼吸光效，Bloom 辉光后处理
- 📷 **图片生成城市** - 上传城市天际线剪影图，自动解析为 3D 粒子城市
- 🏙️ **预设城市模板** - 内置赛博朋克城市、金融中心、未来都市三种风格
- 🖱️ **交互控制** - 鼠标/触屏拖动旋转、滚轮缩放、点击建筑查看信息
- ⚡ **GPU 加速** - 粒子系统完全在 GPU 上渲染，流畅 60 FPS
- 📱 **响应式设计** - 自动适配桌面和移动端

## 🚀 快速开始

直接打开 `index.html` 文件即可运行，无需任何构建步骤。

```bash
# 本地运行（需要 HTTP 服务器）
python3 -m http.server 8080
# 或
npx serve .
```

然后在浏览器中访问 `http://localhost:8080`。

## 📸 图片生成城市

1. 点击左侧 **"拖拽或点击上传城市剪影图"** 区域
2. 上传一张城市天际线剪影图片
3. 点击 **"⚡ 生成粒子城市"** 按钮
4. 等待片刻，粒子城市即刻呈现！

### 图片处理说明

| 图片属性 | 映射到 | 说明 |
|---------|--------|------|
| 水平位置 (X) | 城市横向坐标 | 从左到右排列 |
| 垂直亮度 | 建筑高度 | 越亮越高 |
| 颜色 | 粒子颜色 | 保持原图色调 |
| 顶部颜色 | 粒子发光颜色 | 建筑顶部特征色 |

**推荐使用：** 黑白剪影图、城市天际线轮廓图、建筑照片。

## 🏗️ 架构

```
phantom-city/
├── index.html          # 主页面
├── css/
│   └── style.css       # 赛博朋克风格样式
├── js/
│   ├── main.js         # 入口，UI事件绑定
│   ├── city3d.js       # Three.js 场景、相机、后处理
│   ├── particles.js    # 粒子系统 (ShaderMaterial)
│   └── imageProcessor.js # 图片解析、城市模板
└── README.md
```

## 🎮 控制

- **左键拖动** - 旋转视角
- **滚轮** - 缩放
- **右键拖动** - 平移
- **点击建筑** - 查看建筑信息
- **点击模板** - 切换城市风格

## ⚙️ 技术栈

- **Three.js r160** - 3D 渲染引擎
- **ShaderMaterial** - 自定义粒子着色器
- **UnrealBloomPass** - 辉光后处理
- **OrbitControls** - 轨道控制器
- 纯前端实现，零后端依赖

## 📊 性能

- 粒子数量: 20,000 - 50,000
- 渲染方式: GPU (BufferGeometry + ShaderMaterial)
- 后处理: Bloom 辉光 (UnrealBloomPass)
- 目标帧率: 60 FPS

## 📝 开发

```bash
# 克隆仓库
git clone https://gitee.com/theskies/phantom-city.git

# 直接打开 index.html
```

## 📄 License

MIT License

---

Made with ❤️ by 老B | 幻影城市可视化引擎
