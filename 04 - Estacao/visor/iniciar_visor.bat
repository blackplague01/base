@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo A ligar o Visor da Raven...
python servidor.py --abrir
if errorlevel 1 (
  echo.
  echo [!!] Falha ao arrancar. Verifica se o Python esta no PATH.
  pause
)
