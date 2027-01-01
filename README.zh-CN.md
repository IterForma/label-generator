# Label Generator

[English](README.md) · [Русский](README.ru.md) · **简体中文**

一个轻量级的离线 Chrome/Edge 扩展和独立 HTML 工具，用于生成可打印的二维码（QR）、GS1 DataMatrix 和 Code 128 标签，适用于库存管理和标签打印。

**当前版本：4.2.7** · [在线使用](https://iterforma.github.io/label-generator/zh.html)

**4.2.7 更新：** 修正 ECC200 DataMatrix 填充边界，不改变数据、标签尺寸或文字；保留 4.2.6 的精简批量打印机制。

## 功能

- 两个内容相同的二维码，支持可选的自动调整字号的标签文字和居中的可读文字。
- GS1 DataMatrix 支持为已签发的标识码添加细小的可读文字。
- Code 128 和紧凑型多码标签：五个二维码、两个 Code 128 条形码，全部使用同一个值。
- SVG 矢量导出、PNG 图片导出、单张及批量打印。
- 24 种纸张尺寸预设、自定义尺寸，以及俄语、英语和简体中文界面。
- 本地运行，不发起网络请求，也不需要扩展权限。设置和可选的标签标题保存在本地；应用不会持久保存条码内容。

## 安装

1. 下载源代码（Code → Download ZIP）并解压。
2. 打开 `chrome://extensions`（或 `edge://extensions`），启用开发者模式。
3. 选择**加载已解压的扩展程序**，并选择包含 `manifest.json` 的文件夹。
4. 打开扩展程序。点击 ↗ 按钮可在当前浏览器窗口的新标签页中打开生成器。

也可以直接在 Chrome/Edge 中打开 `index.html`，无需安装扩展程序。

## 打印

输入自己的值或已有 GS1 标识码。矢量导出请选择 SVG，栅格图像请选择 PNG。批量打印时，每行输入一个值（QR 和 Code 128 也支持逗号分隔）。在设置中选择纸张尺寸，并在打印机驱动程序中使用相同尺寸。建议从 100% 缩放和零边距开始，批量打印前请打印一张样品并使用扫码器验证。

本工具不会签发官方 GS1 标识码。可扫码性取决于条码内容、介质、打印机和尺寸。自动化测试并不等同于实际打印质量认证。

## 开发

本项目没有运行时依赖，也不需要构建。使用 Node.js 20+ 运行离线冒烟测试：

```sh
node smoke-test.js
```

测试涵盖编码器属性、自定义纸张尺寸、多语言设置以及模拟浏览器 API 的新标签页状态传递。欢迎提交改进和可复现的问题报告。请使用虚构示例值，不要在问题报告中上传私有或生产环境的标识码。

## 许可证

项目原始代码采用 MIT 许可证（[LICENSE](LICENSE)）。QR 实现包含 Kazuhiko Arase 的 MIT 许可 QRCode for JavaScript（来自 qrcode-terminal）。第三方声明和许可证文本见 [LICENSE.txt](LICENSE.txt) 和 [APACHE-LICENSE.txt](APACHE-LICENSE.txt)。本项目与 GS1 或电商平台没有官方隶属关系。
