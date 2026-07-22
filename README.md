<p align="center"><strong>简体中文</strong> · <a href="README.en.md">English</a></p>

# 番茄小说创作者工具

基于 Playwright 的番茄小说作家专区自动化工具，支持作品管理、章节发布等功能。

## 功能特性

- 🔐 **自动登录** - 扫码登录，保存鉴权状态
- 📝 **章节发布** - 自动填写章节信息，支持风险检测、发布设置
- 📚 **作品管理** - 查看作品列表、章节列表
- 🤖 **AI 选项** - 自动选择使用 AI 辅助创作

## 环境要求

- Node.js >= 20.0.0
- macOS / Linux / Windows
- 番茄小说作家账号

## 安装

```bash
# 克隆项目
git clone https://github.com/YOUR_USERNAME/fanqie-creator-tools.git
cd fanqie-creator-tools

# 安装依赖
npm install
```

## 快速开始

### 1. 登录

首次使用需要登录，登录态会持久化保存：

```bash
npm run auth
```

**操作流程：**
1. 运行命令后会自动打开浏览器
2. 在浏览器中点击右上角「登录」
3. 使用抖音/头条/火山账号扫码或密码登录
4. 登录后点击「作家专区」
5. 回到终端按 Enter 保存登录态

### 2. 查看作品列表

```bash
npm run works
```

输出示例：
```
正在打开作家专区...
已进入作家专区，正在点击工作台...
已进入工作台页面
正在查找作品列表...

✅ 找到 1 个作品:
  📖 瞬移的宇航的第 2 本书
     章节：4 章
     字数：5698 字
     状态：连载中
```

### 3. 发布章节

准备章节 JSON 文件：

```json
{
  "bookId": "7408194292948143129",
  "bookTitle": "我的小说",
  "chapterNum": "5",
  "chapterTitle": "新的征程",
  "chapterContent": "这里是正文内容，至少 1000 字...\n\n（正文内容）",
  "isFree": true,
  "authorSay": "作者有话说（可选）"
}
```

**注意事项：**
- 章节标题不能与已有章节重复
- 正文内容不能与已有章节大量重复
- 正文字数至少 1000 字
- 章节号只填阿拉伯数字（如 "5"）

发布章节：

```bash
npm run chapter:publish chapter.json
```

发布流程：
1. 自动填写章节号、标题、正文
2. 选择作品类型、性别、阵营
3. 点击下一步
4. 开启内容风险检测并确认
5. 在发布设置弹窗中选择使用 AI
6. 点击确认发布

## 可用命令

| 命令 | 功能 |
|------|------|
| `npm run auth` | 扫码登录，保存鉴权状态 |
| `npm run works` | 查看作品列表 |
| `npm run view` | 打开作家专区页面 |
| `npm run chapter:publish <chapter.json>` | 发布章节 |
| `npm run book:create` | 创建新书 |

## 项目结构

```
fanqie-creator-tools/
├── src/
│   ├── auth-fanqie.mjs        # 登录脚本
│   ├── fanqie-browser.mjs     # 浏览器配置
│   ├── open-fanqie-view.mjs   # 打开作家专区
│   ├── list-fanqie-works.mjs  # 作品列表
│   └── publish-fanqie-chapter.mjs  # 章节发布
├── chapter.example.json       # 章节 JSON 示例
├── package.json
└── README.md
```

## 配置

登录态保存在：`~/.playwright/fanqie-profile/`

如需切换账号，删除该目录后重新登录：

```bash
rm -rf ~/.playwright/fanqie-profile
npm run auth
```

## 常见问题

### Q: 登录态失效了怎么办？
A: 删除登录态目录后重新登录：
```bash
rm -rf ~/.playwright/fanqie-profile
npm run auth
```

### Q: 发布失败提示"重复标题"？
A: 章节标题不能与已有章节重复，请更换标题。

### Q: 发布失败提示"内容重复"？
A: 正文内容不能与已有章节大量重复，请修改内容。

### Q: 正文字数要求？
A: 至少 1000 字，否则无法发布。

### Q: 浏览器报错"ProcessSingleton"？
A: 关闭所有 Chrome 窗口后，删除锁文件：
```bash
rm -f ~/.playwright/fanqie-profile/Singleton*
```

## 技术栈

- [Playwright](https://playwright.dev/) - 浏览器自动化
- Node.js ES Modules

## 注意事项

- 本工具仅供学习交流使用
- 请遵守番茄小说平台规则
- 不要用于批量发布、刷量等违规行为
- 内容风险检测是必须步骤，无法跳过

## License

MIT License

## 贡献

欢迎提交 Issue 和 Pull Request！

## 免责声明

本工具仅供学习交流使用，请勿用于商业用途或违规行为。使用本工具产生的任何后果由使用者自行承担。
