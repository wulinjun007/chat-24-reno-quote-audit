# 对话 24｜装修报价体检：标准项目、口径、漏项与重复计费

- 在线页面：https://wulinjun007.github.io/chat-24-reno-quote-audit/
- 完整报告：[report.md](report.md)（十节：需求、分层思维、GitHub 仓库、第一性原理、建站、100×、HMI 风险、心智模型、去 AI 味、验证）
- 交互工具：装修报价体检器（15 个标准项匹配、单位口径、参考区间、重复计费、漏项、逐行复算、导出 Markdown）
- 视觉风格：毛坯房·墨斗放线

## 本地运行

直接用浏览器打开 index.html 即可，无需安装依赖。

## 测试

```bash
node tests/core.test.js          # 核心逻辑单元测试
# 交互测试需 Playwright：tests/ui.interact.mjs 导出一个接收 page 的函数
```

## 说明

- 页面里 3 张照片为 AI 生成，已在图注标明；为了用 GitHub API 推送，图片以内嵌方式写进 index.html，assets/ 目录未入库。
- 示例报价是虚构数据。价格区间来自对话，未独立核验，不是官方定额。Grok 说生成的 xlsx 和 86 个来源未随对话导出。
- 对话来的内容标「来源：用户 Grok 对话，未独立核验」；阈值是建议值，推断已标注。试跑脚本和输出在 trials/。
- 代码以 MIT 许可发布；第三方仓库信息仅为引用。
