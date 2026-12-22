# Lucifer 工具箱

一个纯静态的常用网址导航 / 工具箱，类似「刘明野的工具箱」的目录站结构：左侧分类、工具卡片、全局搜索、深浅主题、移动端适配。

网站完全免费托管：GitHub 仓库 + GitHub Pages，无需服务器、数据库、域名或 ICP 备案。

当前访问地址：<https://lucifer1689.github.io/Lucifer-Website/>

## 目录结构

```text
Lucifer-Website/
├── index.html      # 页面骨架
├── styles.css      # 样式与响应式布局
├── app.js          # 数据加载、搜索、分类筛选、主题切换
├── sites.json      # 所有工具条目（以后主要改这个文件）
├── favicon.svg     # 站点图标
└── README.md
```

## 如何添加 / 修改工具

打开 `sites.json`，在对应分类的 `items` 数组里追加一条：

```json
{
  "name": "工具名称",
  "url": "https://example.com/",
  "desc": "一句话介绍这个工具是做什么的。",
  "tags": ["标签一", "标签二"],
  "badge": "工"
}
```

- `badge` 是卡片左侧的字母/汉字图标，可省略（会自动取名称前两个字符）。
- `tags` 可省略。
- 新增一个分类：在 `categories` 数组里加一个对象，包含 `id`、`name`、`icon`、`color`、`desc`、`items`。
- 顶部「工具直达」对应 `quickLinks` 数组。

## 本地预览

因为页面通过 `fetch('./sites.json')` 读取数据，直接双击 `index.html` 可能被浏览器拦截。可以在当前目录启动一个临时静态服务器：

```powershell
# Python 3
python -m http.server 8080
```

然后打开 `http://localhost:8080/`。

## 部署

当前已通过 GitHub Pages 自动部署：仓库 `Settings → Pages` 中选择 `Deploy from a branch`，分支 `main`、目录 `/ (root)`。推送到 `main` 后会自动更新。

如果以后想换用 Cloudflare Pages，连接本 GitHub 仓库并设置：

- Framework preset：`None`
- Build command：留空
- Build output directory：`/`

## 说明

- 纯静态站点，无登录、无数据库、无服务端逻辑。
- 部分海外站点在中国大陆访问可能不稳定。
- GitHub Pages 免费二级域名不能绑定自定义根域名的 ICP 备案。