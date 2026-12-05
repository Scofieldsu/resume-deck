# resume-deck

俞元的简历，纯 HTML 写成：用浏览器打开就能看，不依赖框架，不用构建，离线可用。同一份内容做成两种形式，再用一个交互脚本填上手机号和出生年份，导出 PDF。

- `index.html`：横版翻页简历，11 页，可以直接放映；每页的演讲备注就是面试时的自我介绍稿。
- `a4.html`：A4 两页文字版，投递用。

## 在线查看

- 翻页简历：<https://scofieldsu.github.io/resume-deck/>
- A4 简历：<https://scofieldsu.github.io/resume-deck/a4.html>

在线版不带手机号和出生年份，这两项只出现在导出的 PDF 里。

> GitHub 的仓库页面只会把 HTML 当源码显示，不会执行脚本。
> 要在线查看，必须开启 GitHub Pages：仓库 **Settings → Pages → Source 选 Deploy from a branch → 分支 `main`、目录 `/ (root)`**，保存后等一两分钟即可访问上面的地址。

## 放映

用 Chrome 或 Edge 打开 `index.html`，按 F 全屏。画布固定 1920×1080，按窗口大小自动缩放。第 6 页右侧是 dsh-qa 的使用演示，翻到这页自动播放，播完停 8 秒再重播。

| 按键 | 作用 |
| --- | --- |
| → ↓ 空格 Enter PageDown | 下一页 |
| ← ↑ PageUp Backspace | 上一页 |
| Home / End | 第一页 / 最后一页 |
| O | 总览，点缩略图跳过去 |
| N | 显示或隐藏演讲备注 |
| P | 打开演讲者视图：计时、备注、下一页标题，两个窗口同步翻页 |
| F | 全屏 |
| B 或 . | 黑屏 |
| T | 切换浅色 / 深色主题 |

地址后面加 `#/6` 直接打开第 6 页。

手机上（包括微信里打开）：左右滑动，或点屏幕两侧翻页，底部也有翻页按钮；点屏幕左侧 30% 是上一页，其余位置是下一页。竖屏时整页转 90° 铺满屏幕，横过手机看；浏览器本身转成横屏时正常显示。双指放大查看时不会误翻页。

## 主题

两个页面都有浅色和深色两套主题，默认浅色。右上角按钮或按 T 切换，选择记在浏览器里，下次打开沿用。

颜色都是 `assets/theme.css` 里的变量：品牌色 `--c1` / `--c2`；职业三个阶段各一个颜色，`--s1` Python 后端、`--s2` 自动化测试、`--s3` 测试平台与 AI；每页的 `data-ch` 再换一组主色。

## 导出 PDF

双击 `导出简历.bat`，按提示回答四个问题：

```
手机号（回车跳过）：
出生年份（回车跳过）：
主题：1 浅色  2 深色
导出：1 A4 简历（投递用）  2 翻页简历  3 两份都要
```

第一次运行会自动建 Python 虚拟环境并装依赖，需要本机装好 Python 3.10 以上，以及 Chrome 或 Edge（脚本直接用系统浏览器渲染）。

- 输出到 `export/`，文件名形如 `俞元-测试开发工程师-简历-A4-浅色.pdf`，前缀在 `tools/export.py` 的 `NAME` 里改。
- A4 简历是矢量 PDF，文字可以选中、搜索，招聘系统能正常解析。
- 翻页简历每页截成 1920×1080 的图再合成 PDF，动画定格在最终状态。
- 回答记在 `.local/profile.json`，下次直接回车沿用；输入 `-` 清空这一项。

命令行用法：

```powershell
.venv\Scripts\python tools\export.py -y                                  # 不提问，沿用上次的回答
.venv\Scripts\python tools\export.py --theme light --what both --phone 18700000000 --born 1994
.venv\Scripts\python tools\export.py --check --theme dark --only 1,6     # 截图到 .tmp/check 检查版面，不导出
```

- `--what`：`a4`、`deck` 或 `both`。
- `--phone -`、`--born -`：不写这一项。
- `--check`：翻页简历和 A4 都逐页截图，A4 有内容超出页面时会提示；`--only` 只截翻页简历的这几页。

也可以直接在浏览器里打开 `a4.html` 按 Ctrl+P 打印，但这样不带手机号和出生年份。

## 隐私

- 页面源码里没有手机号和出生年份，导出时由脚本注入，只出现在生成的 PDF 里。
- 现在的公司写作「某互联网公司」。
- `export/`、`.local/` 和所有 PDF 都在 `.gitignore` 里，仓库默认不带 PDF。

## 目录

```
index.html        翻页简历：所有页面、每页自己的样式和演讲备注
a4.html           A4 两页文字版
assets/theme.css  浅色 / 深色两套颜色变量，以及主题切换按钮
assets/theme.js   主题切换和记忆，填入导出时注入的手机号和出生年份
assets/deck.css   通用样式：背景、版式、卡片、动画、导出和打印
assets/deck.js    翻页、逐步出现、总览、演讲者视图
assets/img/       项目截图和 GitHub 二维码
tools/export.py   交互式导出 PDF
导出简历.bat       双击运行导出
export/           导出结果，不进仓库
```

## 改一页

翻页简历和 showcase-deck 用同一套引擎。每页是 `<main class="deck">` 下面的一个 `<section class="slide">`：

```html
<section class="slide" data-ch="ai">
  <header class="hd">
    <div class="kicker rise">2026.06 – 至今 · 某互联网公司</div>
    <h1 class="t rise" style="--d:1">标题，<span class="g">渐变强调</span></h1>
  </header>
  <div class="bd">
    <div class="card rise" style="--d:2">翻到这页时自动出现</div>
  </div>
  <aside class="notes">演讲备注，放映时按 N 查看。</aside>
</section>
```

- **进场动画**：加 `rise`，用 `style="--d:3"` 控制先后。
- **按键逐步出现**：加 `f`，按一下出现一个；写了相同 `data-f="2"` 的同一步出现。
- **整页主色**：`data-ch` 可选 `intro`、`ai`、`qa`、`py`、`outro`，对应 `assets/theme.css` 里的几组颜色。
- **页脚**：作者和页码自动加上，作者名写在 `<main class="deck" data-author="...">`；某页不要页脚就给 section 加 `nofoot`。
- **私密信息**：写成 `<span data-private="born" data-fmt="%s 年生" hidden></span>`，导出时有值就按 `data-fmt` 填进去，没填就整项移除；里面有 `data-v` 子元素时只替换它的文字。
- **定时动画**：第 6 页的演示里，带 `data-at="秒数"` 的元素会在翻到这页后到点加上 `on`，样式里用 `.on` 触发动画。

## 地址参数

| 参数 | 作用 |
| --- | --- |
| `?theme=light` / `?theme=dark` | 临时指定主题，不改记住的选择 |
| `?presenter` | 演讲者视图（按 P 会自动打开） |
| `?export` | 动画全部定格在最终状态，导出脚本用 |
| `?print` | 所有页铺开，可以直接用浏览器打印 |

`?theme` 和 `?export` 两个页面都能用，其余只对翻页简历有效。
