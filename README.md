# Particle-Planets-Demo

Particle-Planets-Demo 提取了 `Particle-Solar-System` 的核心渲染引擎代码，用于独立展示行星粒子场景的技术实现与二次开发方式。

线上完整版本：
[https://tenzindann.github.io/Particle-Planets/](https://tenzindann.github.io/Particle-Planets/)

## 技术概览

该引擎基于 `Three.js` 构建，核心思路是用大量 `Points` 粒子构造行星表面、云层和轨道元素，并通过噪声函数生成可控的空间分布形态。

- 渲染内核：`Three.js` 场景、相机、渲染器与几何体管理
- 形态生成：`simplex-noise` + `alea` 生成稳定、可复现的噪声场
- 场景模板：统一封装背景、相机初始参数、旋转目标等通用能力
- 行星配置：通过 Manifest 声明式配置不同天体的参数与动画行为

## 核心模块

- `src/engine/planet-engine.js`
  - 引擎入口，负责加载行星配置、创建对象、启动动画循环与更新逻辑。
- `src/engine/planet-manifest.js`
  - 行星声明式配置中心，定义每个星体的粒子规模、半径、颜色、倾角、轨道与速度参数。
- `src/engine/skins/*.js`
  - 各行星皮肤实现，负责将 manifest 参数映射为具体的粒子与材质生成策略。
- `src/js/SceneFactory.js`
  - 场景对象工厂，封装常见 `Three.js` 对象创建流程。
- `src/js/SatelliteFactory.js`
  - 卫星、轨道伴星等附属对象构建逻辑。
- `src/js/PlanetTemplate.js`
  - 行星页面模板层，组织场景初始化、镜头参数与交互基础能力。
- `src/lib/SimplexNoise.js`
  - 噪声封装层，统一管理随机种子与噪声采样接口。

## 渲染流程

1. 根据页面路由或输入参数确定行星 `slug`。
2. 从 `planet-manifest` 读取该行星的配置对象。
3. `planet-engine` 调用对应 `skin` 生成粒子几何体与材质。
4. 将主星体、云层、线框、卫星等对象挂载到场景树。
5. 在 `requestAnimationFrame` 循环中更新旋转、轨道和镜头状态并渲染。