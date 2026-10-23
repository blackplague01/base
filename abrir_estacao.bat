@echo off
chcp 65001 >nul
title Raven - a estacao (consola + hub + agente)
REM ============================================================
REM   A PORTA DA RAIZ SOBERANA (C:\Users\marcu\Raven)
REM
REM   Acende a ESTACAO completa: consola (5173) + hub (8770) +
REM   agente.
REM ============================================================

set "ALVO=%~dp004 - Estacao\visor\acender_raven.bat"

if not exist "%ALVO%" (
  echo.
  echo [!!] Nao encontrei o launcher:
  echo      %ALVO%
  echo.
  echo      Ve o AGENTS.md e o 00 - Mapa.md.
  pause
  exit /b 1
)

call "%ALVO%"
