@echo off
chcp 65001 >nul
cd /d "%~dp0"
if not exist ".venv\Scripts\python.exe" (
  echo 第一次运行，正在准备环境，大约需要一分钟……
  python -m venv .venv
  if errorlevel 1 (
    echo 没找到 Python，请先安装 Python 3.10 或更高版本。
    pause
    exit /b 1
  )
  ".venv\Scripts\python" -m pip install -q -r requirements.txt
)
".venv\Scripts\python" tools\export.py %*
pause
