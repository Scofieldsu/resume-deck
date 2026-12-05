# resume-deck

俞元的简历，两种形式，同一套视觉：

- `index.html`：横版翻页简历，11 页，可以直接放映；每页备注就是面试时的自我介绍稿。
- `a4.html`：A4 两页文字版，导出 PDF 投递用，文字可选中、可搜索。

两份都有浅色和深色两套主题，默认浅色，右上角按钮或按 T 切换，选择会被记住。

## 查看

用 Chrome 或 Edge 打开 `index.html` 或 `a4.html`，不需要构建。

翻页简历的按键：← → 翻页，O 总览，N 备注，P 演讲者视图，F 全屏，B 黑屏，T 切换主题。

## 导出 PDF

双击 `导出简历.bat`，按提示回答四个问题：

```
手机号（回车跳过）：
出生年份（回车跳过）：
主题：1 浅色  2 深色
导出：1 A4 简历（投递用）  2 翻页简历  3 两份都要
```

PDF 输出到 `export/`。回答记在 `.local/profile.json`，下次直接回车就沿用。

第一次运行会自动建 Python 虚拟环境，需要本机装好 Python 3.10 以上，以及 Chrome 或 Edge（脚本直接用系统浏览器渲染）。

也可以在命令行里用：

```powershell
.venv\Scripts\python tools\export.py -y                       # 全部沿用上次的回答
.venv\Scripts\python tools\export.py --theme light --what a4 --phone 18700000000 --born 1994
.venv\Scripts\python tools\export.py --check --theme dark      # 逐页截图到 .tmp/check，检查版面
```

## 隐私

- 页面源码里没有手机号和出生年份，导出时由脚本注入，只出现在生成的 PDF 里。
- `export/`、`.local/` 和所有 PDF 都在 `.gitignore` 里，仓库默认不带 PDF。

## 目录

```
index.html        翻页简历：每页的内容、样式和自我介绍备注
a4.html           A4 两页文字版
assets/theme.css  深浅两套主题的颜色变量，以及主题切换按钮
assets/theme.js   主题切换、记住选择、填入导出时注入的私密信息
assets/deck.css   翻页简历的版式、卡片、动画
assets/deck.js    翻页、逐步出现、总览、演讲者视图
assets/img/       项目截图和 GitHub 二维码
tools/export.py   交互式导出 PDF
导出简历.bat       双击运行导出
```
