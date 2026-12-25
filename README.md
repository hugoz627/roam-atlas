# 云游世界 · Roam Atlas

从巴黎的比尔哈凯姆桥出发，环视塞纳河两岸，或在维也纳沿花园中轴线走近海神喷泉。首版收录四大洲、八处景点、九个实景机位，提供 25 个中文讲解热点和两个方向的移动热点。

![从比尔哈凯姆桥眺望埃菲尔铁塔](public/thumbs/eiffel.webp)

[巴黎全景原图](https://commons.wikimedia.org/wiki/File:Pont_de_Bir-Hakeim_and_the_Eiffel_Tower%2C_April_2007.jpg)由 Alexandre Duret-Lutz 拍摄。上图经过透视重投影、缩小和 WebP 转码，按 [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0/) 共享。

## 本地启动

建议使用 Node.js 22.12+ 和 npm，浏览器需支持 WebGL 2。无需密钥、数据库或在线地图服务。

```sh
npm ci
npm run dev
```

打开终端显示的本地地址，通常为 `http://localhost:5173`。首次加载只下载巴黎全景和下一站缩略图。打开探索面板会请求其余目的地的小图，切换时才取相应的本地全景。只有主动打开署名链接才会离开应用。

```sh
npm run build
npm run preview
```

生产构建在 `dist/`。请用 HTTP 服务打开，直接双击 HTML 无法加载全景。

## 游览

- 拖动或按方向键环视、俯仰。滚轮、双指捏合或 `+` / `-` 缩放。`R` 复位，`P` 开始或暂停慢游，拖动或缩放会立即打断慢游。
- 点击圆点阅读讲解。点景点名旁的 ⓘ 或按 `I` 可将任意看点转到屏幕中央，查看原文件、拍摄者和许可。
- 按 `E` 打开目的地，选择地区后点实景缩略图。进入美泉宫，点「查看路线」或自行转向背后的步道，再点双箭头「前往海神喷泉」。在新机位用同样方式返回大花坛。
- `H` 隐藏或恢复界面，`Esc` 关闭弹窗或恢复界面，`?` 显示操作说明。支持原生全屏的浏览器可用 `F`。
- 图片损坏、请求失败或超时时可重试、改选景点。已有画面时还可以返回原景。若 WebGL 2 不可用，请检查浏览器图形加速设置。

| 地区 | 目的地 | 机位 | 素材 ID |
| --- | --- | --- | --- |
| 欧洲 | 法国 · 埃菲尔铁塔 | 比尔哈凯姆桥 | `eiffel` |
| 欧洲 | 瑞士 · 克雷斯塔湖 | 湖西岸 | `lake` |
| 欧洲 | 瑞士 · 森蒂斯峰 | 利森格拉特山脊 | `alps` |
| 欧洲 | 奥地利 · 美泉宫 | 大花坛 ↔ 海神喷泉 | `park`、`neptune` |
| 亚洲 | 菲律宾 · 锡亚高岛 | 马格普蓬科海滩 | `beach` |
| 北美洲 | 加拿大 · 圣帕特里克大教堂 | 祭坛前厅 | `pat` |
| 非洲 | 南非 · 罗德斯纪念堂 | 纪念堂石阶 | `rhodes` |
| 欧洲 | 英国 · 威斯敏斯特宫 | 威斯敏斯特桥 | `london` |

## 验证

`npm test` 先运行 TypeScript 检查和 Vite 生产构建，再由 Playwright 自动启动并关闭本地预览。默认使用本机 Google Chrome。若已安装 Playwright 的 Chromium，可设置 `ROAM_CHROMIUM=1 npm test`。测试专用端口为 4189。

测试范围与截图索引见[验证记录](docs/VERIFICATION.md)。截图输出在 `.local/evidence/`，不随仓库发布。自动化使用 Chrome 模拟触控和移动视口，仍需真机验证设备发热、内存和浏览器差异。

## 维护与新增景点

渲染器在 `src/sphere.ts`，用同一个相机矩阵将屏幕射线映到球面，并将热点投影回屏幕。触控和相机状态在 `src/navigation.ts`，加载、换景和快捷键在 `src/main.ts`，面板和视觉样式分别在 `src/panels.ts` 和 `src/style.css`。

1. 找到允许再发布和修改的原文件，核对地点、作者、署名要求及文件页的投影说明。检查展开图和球面实测效果，包括上下极区、接缝及是否存在空洞或黑边。选用完整 360° × 180° 等距柱状照片。把原图放在忽略目录 `.local/`。
2. 为机位选一个唯一英文 ID。在 [src/credits.json](src/credits.json) 和[影像清单](docs/IMAGES.md)登记原图页、作者、许可、尺寸、核验依据、修改和共享要求。记录原始文件的 SHA-256，方便定位历史版本。
3. 用 ImageMagick 将原图等比缩至约 5.5K 至 6K，去掉元数据并编码为 WebP。以下示例以 `sample` 为 ID。优先保留细节并尽量控制在 4 MiB 内。
   ```sh
   magick .local/sample.jpg -colorspace sRGB -resize 5632x2816 -strip -quality 80 public/scenes/sample.webp
   ```
4. 在 [src/atlas.ts](src/atlas.ts) 增加目的地或机位。每处第一站是默认入口。`home` 指定朝向和垂直视角，可选 `portraitYaw` 调整竖屏构图。`spots` 中填 `note` 添加讲解，填 `target` 指向同一景点的另一机位，记得同时配置回程。
5. 使用展开图上从左上角量起的像素坐标。水平角 `yaw = 360 × x / 宽度 − 180`，俯仰角 `pitch = 90 − 180 × y / 高度`，单位均为度。转到每个标记核对实物，勿用屏幕百分比代替。
6. 在 [scripts/thumbs.sh](scripts/thumbs.sh) 添加一行 `thumbnail sample 水平角 俯仰角 水平视角`，用带 v360 滤镜的 FFmpeg 运行 `bash scripts/thumbs.sh` 重新生成缩略图。同步更新清单和测试，运行 `npm test` 并检查两种视口截图。

[首版规格](docs/SPEC.md) · [摄影作品与授权](docs/IMAGES.md) · [Lucide 图标许可](public/lucide-license.txt)
