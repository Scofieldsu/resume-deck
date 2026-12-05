"""导出简历 PDF。

直接运行会依次询问：手机号、出生年份、主题、导出哪一份。
回答记在 .local/profile.json（不进仓库），下次直接回车就沿用。

  .venv\\Scripts\\python tools\\export.py            # 交互导出
  .venv\\Scripts\\python tools\\export.py -y         # 全部沿用上次的回答
  .venv\\Scripts\\python tools\\export.py --theme light --what a4 --phone 18700000000 --born 1994
  .venv\\Scripts\\python tools\\export.py --check --theme light   # 逐页截图到 .tmp/check，检查版面用
"""

import argparse
import io
import json
import os
import re
import sys
import time
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DECK = ROOT / "index.html"
A4 = ROOT / "a4.html"
OUT = ROOT / "export"
PROFILE = ROOT / ".local" / "profile.json"
CHECK = ROOT / ".tmp" / "check"
NAME = "俞元-测试开发工程师-简历"

THEMES = {"light": "浅色", "dark": "深色"}
WHATS = {"a4": "A4 简历（投递用）", "deck": "翻页简历", "both": "两份都要"}

CHROME_CANDIDATES = [
    r"C:\Program Files\Google\Chrome\Application\chrome.exe",
    r"C:\Program Files (x86)\Google\Chrome\Application\chrome.exe",
    r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
    r"C:\Program Files\Microsoft\Edge\Application\msedge.exe",
]

os.system("")  # 让 Windows 控制台识别 ANSI 颜色
ACC, DIM, OK, ERR, END = "\033[38;5;141m", "\033[2m", "\033[38;5;79m", "\033[38;5;203m", "\033[0m"


def find_browser() -> str:
    for p in CHROME_CANDIDATES:
        if Path(p).exists():
            return p
    raise SystemExit(f"{ERR}找不到 Chrome 或 Edge，请先安装其中一个。{END}")


def load_profile() -> dict:
    try:
        return json.loads(PROFILE.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return {}


def save_profile(p: dict) -> None:
    PROFILE.parent.mkdir(parents=True, exist_ok=True)
    PROFILE.write_text(json.dumps(p, ensure_ascii=False, indent=2), encoding="utf-8")


def norm_phone(s: str) -> str | None:
    s = s.strip()
    digits = re.sub(r"[\s\-]", "", s)
    if digits.startswith("+86"):
        digits = digits[3:]
    if re.fullmatch(r"1\d{10}", digits):
        return f"{digits[:3]}-{digits[3:7]}-{digits[7:]}"
    if re.fullmatch(r"\+?[\d\s\-()]{6,20}", s):
        return s
    return None


def norm_born(s: str) -> str | None:
    s = s.strip()
    if re.fullmatch(r"\d{4}", s) and 1950 <= int(s) <= date.today().year - 16:
        return s
    return None


def ask_text(label: str, last: str, check) -> str:
    hint = f"回车沿用 {last}，输入 - 清空" if last else "回车跳过"
    while True:
        v = input(f"{label}{DIM}（{hint}）{END}：").strip()
        if not v:
            return last
        if v == "-":
            return ""
        got = check(v)
        if got:
            return got
        print(f"  {ERR}格式不对，再输一次{END}")


def ask_choice(label: str, options: dict, last: str | None) -> str:
    keys = list(options)
    menu = "  ".join(f"{ACC}{i + 1}{END} {options[k]}" for i, k in enumerate(keys))
    hint = f"回车沿用 {options[last]}" if last in options else f"回车默认 {options[keys[0]]}"
    last = last if last in options else keys[0]
    while True:
        v = input(f"{label}：{menu}{DIM}（{hint}）{END}：").strip()
        if not v:
            return last
        if v.isdigit() and 1 <= int(v) <= len(keys):
            return keys[int(v) - 1]
        print(f"  {ERR}输入 1 到 {len(keys)} 的数字{END}")


def write_bytes(f: Path, data: bytes) -> None:
    # 刚生成的文件偶尔被预览程序占用，重试几次
    for k in range(10):
        try:
            f.write_bytes(data)
            return
        except OSError:
            if k == 9:
                raise
            time.sleep(0.5)


def open_page(browser, url: str, priv: dict, viewport: dict):
    page = browser.new_page(viewport=viewport, device_scale_factor=1)
    page.add_init_script(f"window.__private = {json.dumps(priv, ensure_ascii=False)};")
    page.goto(url, wait_until="load")
    page.evaluate("document.fonts.ready")
    page.wait_for_timeout(500)
    return page


def deck_shots(browser, theme: str, priv: dict, only: set[int] | None = None) -> list[bytes]:
    page = open_page(browser, f"{DECK.as_uri()}?export&theme={theme}#/1", priv, {"width": 1920, "height": 1080})
    total = page.evaluate("window.__deck.total")
    shots = []
    for i in range(total):
        if only and i + 1 not in only:
            continue
        page.evaluate(f"window.__deck.go({i}, 'all')")
        page.wait_for_timeout(350)
        shots.append(page.screenshot())
    page.close()
    return shots


def export_deck(browser, theme: str, priv: dict) -> Path:
    from PIL import Image

    pages = [Image.open(io.BytesIO(b)).convert("RGB") for b in deck_shots(browser, theme, priv)]
    buf = io.BytesIO()
    pages[0].save(buf, "PDF", save_all=True, append_images=pages[1:], resolution=144, quality=90)
    out = OUT / f"{NAME}-翻页-{THEMES[theme]}.pdf"
    write_bytes(out, buf.getvalue())
    return out


def export_a4(browser, theme: str, priv: dict) -> Path:
    page = open_page(browser, f"{A4.as_uri()}?export&theme={theme}", priv, {"width": 1200, "height": 1600})
    data = page.pdf(format="A4", print_background=True, prefer_css_page_size=True, margin={"top": "0", "right": "0", "bottom": "0", "left": "0"})
    page.close()
    out = OUT / f"{NAME}-A4-{THEMES[theme]}.pdf"
    write_bytes(out, data)
    return out


def check(browser, theme: str, priv: dict, only: set[int] | None) -> None:
    CHECK.mkdir(parents=True, exist_ok=True)
    for i, b in enumerate(deck_shots(browser, theme, priv, only)):
        n = sorted(only)[i] if only else i + 1
        write_bytes(CHECK / f"{theme}-deck-{n:02d}.png", b)
    page = open_page(browser, f"{A4.as_uri()}?export&theme={theme}", priv, {"width": 1000, "height": 1400})
    page.emulate_media(media="print")
    for k, el in enumerate(page.locator(".page").all()):
        write_bytes(CHECK / f"{theme}-a4-{k + 1}.png", el.screenshot())
        over = el.evaluate("e => e.scrollHeight - e.clientHeight")
        if over > 1:
            print(f"  {ERR}A4 第 {k + 1} 页超出 {over}px{END}")
    page.close()
    print(f"截图 -> {CHECK}")


def main() -> None:
    ap = argparse.ArgumentParser(description="导出简历 PDF")
    ap.add_argument("-y", "--yes", action="store_true", help="不提问，沿用上次的回答")
    ap.add_argument("--phone", help="手机号，传 - 表示不写")
    ap.add_argument("--born", help="出生年份，传 - 表示不写")
    ap.add_argument("--theme", choices=list(THEMES))
    ap.add_argument("--what", choices=list(WHATS))
    ap.add_argument("--check", action="store_true", help="逐页截图检查版面，不导出 PDF")
    ap.add_argument("--only", help="配合 --check，只截翻页简历的这几页，例如 1,4")
    a = ap.parse_args()

    prof = load_profile()
    interactive = not a.yes and not a.check and sys.stdin.isatty()
    if interactive:
        print(f"\n{ACC}俞元 · 简历导出{END}\n{DIM}手机号和出生年份只写进导出的 PDF，不会进仓库。{END}\n")

    def pick_text(arg, key, label, norm):
        if arg is not None:
            return "" if arg == "-" else (norm(arg) or sys.exit(f"{ERR}{label}格式不对：{arg}{END}"))
        return ask_text(label, prof.get(key, ""), norm) if interactive else prof.get(key, "")

    phone = pick_text(a.phone, "phone", "手机号", norm_phone)
    born = pick_text(a.born, "born", "出生年份", norm_born)
    theme = a.theme or (ask_choice("主题", THEMES, prof.get("theme")) if interactive else prof.get("theme", "light"))
    what = "a4" if a.check else a.what or (ask_choice("导出", WHATS, prof.get("what")) if interactive else prof.get("what", "a4"))
    if not a.check:
        save_profile({"phone": phone, "born": born, "theme": theme, "what": what})

    priv = {k: v for k, v in {"phone": phone, "born": born}.items() if v}
    only = {int(x) for x in a.only.split(",")} if a.only else None

    from playwright.sync_api import sync_playwright

    print(f"\n{DIM}正在生成：{THEMES[theme]}主题 · 手机号{'已填' if phone else '不写'} · 出生年份{'已填' if born else '不写'}{END}")
    OUT.mkdir(exist_ok=True)
    outs = []
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=find_browser(), headless=True)
        if a.check:
            check(browser, theme, priv, only)
        else:
            if what in ("a4", "both"):
                outs.append(export_a4(browser, theme, priv))
            if what in ("deck", "both"):
                outs.append(export_deck(browser, theme, priv))
        browser.close()

    for f in outs:
        print(f"{OK}✓{END} {f.relative_to(ROOT)}")
    if outs and interactive and input(f"\n打开所在文件夹？{DIM}（Y/n）{END}：").strip().lower() in ("", "y", "yes"):
        os.startfile(OUT)


if __name__ == "__main__":
    try:
        main()
    except KeyboardInterrupt:
        print(f"\n{DIM}已取消{END}")
