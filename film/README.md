# HIKARI 开场镜头

用 Chrome 或 Edge 打开工作区根目录的 index.html 即可预览，无需本地服务器或联网。整段开场由滚动进度 p（0–1）驱动，反向滚动可逐帧回放。点击 Shop the collection 跳到商品区，点击 HIKARI 回到片头。开启系统“减少动态效果”或缺少 WebGL 2 时，使用由同一场景、同一最终机位导出的静帧 poster.jpg / portrait.jpg。

## 四章与实测滚动进度

进度 p = -film.top / (film.height − stage.height)。四个章节的标题与字幕写在 index.html / main.js 中：

| 章节 | p 区间 | 镜头与内容 |
| --- | --- | --- |
| 01 The cut | 0 – 0.32 | 高角度俯拍宽杯口；第 0–0.05 段八组切轮同步径向进刀，0.04 起按 hikari-glass 的八路刀路同时切割，斜向切槽随刀路逐段出现（未抛光处呈磨砂白，杯壁其余部分保持通透） |
| 02 The pass | 0.32 – 0.585 | 镜头俯冲进入切轮之间，随后用长焦（FOV 23–25°）微距横移跟随 0 号切轮的实时接触点（位置、法线、刀路切线、双切线均取自实际变形网格）；0.545 起切轮退刀并拉远到四分之三全景，露出已切完的整只磨砂杯身 |
| 03 The polish | 0.585 – 0.795 | 单只毛毡抛光轮从切纹带底部升到顶部，抛光线以上保持雾面、以下恢复通透；机位随抛光线上升绕行 |
| 04 The light | 0.795 – 1 | 低角度滑出并拉远，顶光渐亮；台面出现随杯身转角同步转动的八芒星 + 菱格焦散与色散边 |

## 文件与模块

- **main.js** 时间线、四章字幕、相机轨迹（全部为真实空间位移与视差，无缩放自转）、八轮/毡轮装配、动态分辨率（滚动中 0.4–0.8 MP，停稳后桌面 2 MP / 竖屏 1.1 MP）与 WebGL 回退。
- **glass.js** 整合自同级目录 `../hikari-glass/glass.js`（hikari-glass 新版）：无色、宽口微外扩、厚底矮身杯型；8 路等分 45° 的同步刀路（4 条菱格 + 4 条星芒／每轮），真实 V 槽按刀路局部生成；`getContacts(p)` 从变形后的网格插值给出 8 路接触点的位置、法线、切线、双切线、深度等。为成片做了三处调校并在文件内注明：第 1、3 条菱格刀路改为自杯口向下（开场从杯沿起刀）；新增逐顶点 `aCut` 属性供磨砂着色；新增 `surfacePoint()` 供毡轮落位。`spec` 中给出杯高 2.428、切纹带 0.58–2.06 等尺寸，成片里整体缩放 2.12/2.428 以匹配既有灯光与机位标尺。
- **light.js** 整合自同级目录 `../hikari-light/light.js`（hikari-light 新版）：中性棚拍顶光、暗台面、黑旗收边与柔和光柱；台面八芒星 + 菱格焦散按 yaw 转动并被黑旗裁切。成片调校：去掉材质内 tonemapping/colorspace 片段（统一由成片后期处理），提高焦散/池光亮度并收窄光带宽度，使焦散在成片暗调下清晰可读。
- **wheels.js** 新增：8 组高速切轮，每组含轮毂与 6 颗铜螺栓、六角锁母、带 6 个圆孔的拉丝钢盘、粘结金刚石磨料外缘（程序纹理：环纹、颗粒、闪点）、主轴轴承、带散热鳍片的电机、鞍座/立柱/压板支架与铜质冷却液喷嘴。切轮的局部坐标系直接由接触点基向量构成（X=法线、Y=刀路切线、Z=旋切轴），因此轮缘所在平面始终包含正在切出的 V 槽。另含毛毡抛光轮（绒面毡、黄铜轮毂、湿润抛光剂）。
- **crystal.js** 新增：无色水晶材质（宽柔光箱 + 冷/暖灯带 + 黑旗环境反射、远壁近似透射与 R/G/B 三通道色散、厚底聚光、按键着色）与景深/高光泛光/暗角后期镜头；磨砂只出现在已切出的槽内（`aCut`），抛光线以上保留雾面、以下转清透。
- **film.css** 画面、字幕、进度条与移动布局（影段高度 620vh，粘性舞台 100vh）。
- **hikari.js** 本地可直接执行的打包产物，内含 Three.js 0.160.1（许可证 THREE-LICENSE.txt）；仅改样式无需重建。
- **poster.jpg / portrait.jpg** 由成片最终机位（p=1）在同一场景直接渲染的桌面（1680×1050）与竖屏（780×1688）回退静帧。

### 重建脚本

在工作区根目录运行以下 PowerShell 命令可重建 `film/hikari.js`。依赖安装到临时目录。

```powershell
$build = Join-Path $env:TEMP 'hikari-film-build'
npm install --prefix $build three@0.160.1 esbuild@0.28.2
$env:NODE_PATH = Join-Path $build 'node_modules'
& "$build/node_modules/.bin/esbuild.cmd" film/main.js --bundle --minify --outfile=film/hikari.js --target=es2020
```

若沙箱或 npm 的 postinstall 被拦截，可加 `--ignore-scripts` 并直接调用 `node_modules/@esbuild/win32-x64/esbuild.exe`。

## 参考与核对

- 造型与纹样取自《水晶酒杯产品册》第 4 页：无色透明、宽口微外扩、厚底矮身，密集菱格叠八芒星芒切纹；去掉了旧片的瓶颈与钴蓝色，杯身不加任何商标或标牌。
- 八组切轮按圆周 45° 等分同步进刀，切轮位置与朝向逐一取自 glass.js 的 8 路接触接口，没有悬空或穿模；切纹只出现在刀路扫过的槽内，没有凭空显纹。
- 实测预览见工作区根目录 `preview/`：
  - 桌面关键帧（1440×900）：`01-cut-wheels.jpg` (p=0.03)、`02-cut-lattice.jpg` (p=0.20)、`03-pass-gap.jpg` (p=0.36)、`04-pass-contact.jpg` (p=0.46)、`05-polish-line.jpg` (p=0.66)、`06-polish-clear.jpg` (p=0.74)、`07-light-pullback.jpg` (p=0.88)、`08-light-hero.jpg` (p=1.00)。
  - 手机关键帧（390×844）：`mobile-cut.jpg` (p=0.20)、`mobile-pass.jpg` (p=0.46)、`mobile-polish.jpg` (p=0.70)、`mobile-light.jpg` (p=1.00)。
  - 实测运动预览：`motion.gif`（真实滚动截帧 32 帧，p=0 → 1，600×375，110 ms/帧）、`contact-sheet.jpg`（同批 32 帧带 p 标注联系表）。
- 检查过桌面 1440×900 与手机 390×844、四章中间帧、片后首页与商品区：Shop the collection 准确跳到 #collection，片后首页/商城 13 款商品与演示购物车逻辑保持不变；“减少动态效果”下自动切到静帧并显示 04/04 The light。
- 滚动可逆：玻璃几何与接触由 p 的纯函数生成（推进与回退均按最大 V 槽深度重算），相机、灯光、磨砂与焦散全部由 p 决定，反向滚动逐帧一致。
