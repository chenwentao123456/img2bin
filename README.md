# img2bin

纯前端图片转 `.bin`（BGRA + 8 字节文件头）转换与校验工具，格式严格兼容 `lite-image2bin.js`。

- 在线地址：https://img2bin.iamcwt.eu.cc
- 所有图像解码、裁切缩放、BGRA 重排、ZIP 打包及 `.bin` 反向解析校验均在浏览器本地完成，不会上传任何图片到服务器。

## 功能特性

- **批量转换与下载**：支持拖拽 / 多选上传（PNG / JPG / JPEG / BMP / WebP 等），支持单张下载与一键打包 ZIP 导出。
- **尺寸与预设**：
  - **原始尺寸（默认）**：与 `lite-image2bin.js` 逐字节完全一致。
  - **336 × 480 预设**：支持一键横竖对调（480 × 336）。
  - **自定义尺寸**：支持 1–65535 像素自定义宽高及比例锁定。
- **裁切与缩放方式**：
  - **裁切填充（Cover）**：支持九宫格默认对齐与画布上**直接按住拖拽微调裁切位置**（每张图独立记忆偏移）。
  - **完整缩放（Contain）**：支持透明 / 黑色 / 白色 / 自定义底色填充及九宫格对齐。
  - **拉伸铺满（Stretch）**：直接铺满目标分辨率。
- **文件头与 Hex 检视**：实时查看 Magic、`sizeWord`、分辨率、字节拆分以及前 32 字节彩色标注 Hex Dump。
- **`.bin` 反向预览与校验**：拖入任意 `.bin` 文件校验头部完整性与字节长度，并在棋盘格上还原图像，支持导出为 `.png`。
- **界面体验**：简洁浅色现代工具风，支持深色模式切换（自动持久化）。

## 二进制格式规范

| 偏移 (Byte) | 长度 | 类型 | 说明 |
| :--- | :--- | :--- | :--- |
| `0..3` | 4 | `Uint32` (LE) | 固定标识 `256`（`0x00000100`，字节序 `00 01 00 00`） |
| `4..7` | 4 | `Uint32` (LE) | 打包尺寸 `(width << 0) + (height << 16)` |
| `8..` | `W × H × 4` | `Uint8[]` | 行优先像素数据，通道顺序为 **`BGRA`** |

总字节数：`8 + width * height * 4`。

## 本地开发与部署

```bash
# 安装依赖
npm install

# 启动开发服务器
npm run dev

# 运行单元测试
npx vitest run

# 构建生产产物 dist/
npm run build

# 使用零依赖 Node 静态服务托管 dist/（默认 http://127.0.0.1:4173）
npm run serve

# 一键启动本地静态服务 + Cloudflare Tunnel
npm run tunnel
```

Cloudflare Tunnel 配置模板见 [cloudflared/config.example.yml](cloudflared/config.example.yml)。请将本机真实配置保存为 `cloudflared/config.yml`（已被 `.gitignore` 忽略）。

## 许可证

本项目采用 **MIT + No Capture License (MITNC-1.1)**（`LicenseRef-MITNC-1.1`，Source-Available License, Not OSI Open Source），完整条款见 [LICENSE](LICENSE)。
