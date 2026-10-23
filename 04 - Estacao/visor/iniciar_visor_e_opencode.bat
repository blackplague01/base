@echo off
chcp 65001 >nul
title RAVEN - arranque (a porta unica)

REM ============================================================
REM   RAVEN - VISOR + OPENCODE
REM
REM   2026-10-23: o visor antigo (rosto 2D/3D em JS solto, pagina
REM   em 8770) foi desligado. ==A janela e' a consola (:5173).==
REM   Este ficheiro deixou de ter logica propria: encaminha para o
REM   launcher completo (consola + hub + agente).
REM
REM   Mantido para nao quebrar atalhos antigos. O alvo verdadeiro:
REM     04 - Estacao\visor\acender_raven.bat
REM ============================================================

set "ALVO=%~dp0acender_raven.bat"

if not exist "%ALVO%" (
  echo.
  echo [!!] Nao encontrei o launcher completo:
  echo      %ALVO%
  echo.
  pause
  exit /b 1
)

call "%ALVO%"
