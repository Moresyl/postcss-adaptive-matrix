---
aside: false
outline: false
---

# 在线试验场

[English](./playground.md) · **简体中文**

<ClientOnly>
  <Playground />
</ClientOnly>

<details class="workspace-guide vp-doc">
<summary>代码在浏览器本地编译 · 使用说明</summary>

## 使用试验场

选择示例，或直接修改「输入 CSS」。点击「+」可以导入不超过 512 KB 的 CSS 文件。停止输入片刻后会自动编译，也可以按 Ctrl + Enter（Mac 上按 ⌘ + Enter）立即运行。编辑时按 Ctrl + Space 补全，按 Ctrl + F 搜索。示例名称由 CSS 和配置共同决定。「重置」会还原上次选中的示例。

「配置」接受 JavaScript 表达式。可以试试 `appPcPreset({ appDesignWidth: 375, pcDesignWidth: 1440 })`。表达式需要同步返回配置对象或 `undefined`，对象内部可以使用正则和回调。不能直接传入 Promise 或 `() => appPcPreset()` 这样的工厂函数。

**只运行你信任的 JavaScript。** 编译器与 npm 包共用源码，每次在新的浏览器 Worker 中运行。页面不会上传代码，配置中的 JavaScript 可以自行发起网络请求。Worker 让界面保持响应，无法提供安全沙箱。

任务超过 5 秒会自动终止。启动失败或超时后，点击「重新编译」即可重试。编译期间和出错后，上次成功的结果会变淡，工具栏的复制和下载按钮会暂时停用。耗时包含配置求值和编译，不含 Worker 启动和诊断分析。

## 如何阅读结果

- **编译结果**显示转换后的样式表。在 375px 的画布上，24px 间距对应 `6.4vw`。同时设置上下限会生成 `clamp()`，只设一端会生成 `min()` 或 `max()`。1px 细边框保持不变。
- **预览**将结果应用在示例元素上。选择视口宽度，输入不带点号的类名。可以展开预览，把根字号从 16px 调到 32px，观察文字换行。隔离的预览页会阻止脚本和外部资源加载。复杂选择器需要在真实页面里验证。
- **诊断**列出声明改动、告警、断点处的尺寸回退和浏览器特性要求。点击行号可以回到源代码。字号可能同时使用 rem 和视口单位，还需用读者实际的字体设置检查缩放和换行。

## 分享结果

「分享」会把 CSS、内置配置编号、视口宽度、预览类名和根字号写入链接的片段。收到链接的人都能看到 CSS。自定义 JavaScript 会被排除，打开链接时改用默认配置。在同一标签页内切换文档会保留草稿，刷新页面后会丢失未保存的修改。

## 下一步

- [快速上手](./getting-started.zh-CN.md)
- [配置参考](./configuration.zh-CN.md)
- [架构与公式](./architecture.zh-CN.md)

</details>
