@echo off
chcp 65001 >nul
title RAVEN - arranque completo (hub + consola + agente)

REM ============================================================
REM   RAVEN - LAUNCHER COMPLETO (Soberano em RAVEN_HOME)
REM   Acende tudo de uma vez:
REM     1) o HUB      (o corpo/rosto)     - privado, 8770
REM     2) a CONSOLA  (a janela na rede)  - LAN, 5173
REM     3) o AGENTE   (opencode)          - a voz, minimizado
REM   Depois e' so abrir http://localhost:5173 e falar.
REM   O hub usa o mordomo (mata os antigos, arranca UM limpo).
REM ============================================================

set "VISOR=%~dp0"
for %%I in ("%~dp0..") do set "ESTACAO=%%~fI"
for %%I in ("%~dp0..\..") do set "RAVEN_HOME=%%~fI"
set "CONSOLA=%ESTACAO%\consola"

echo ============================================================
echo   RAVEN - a acender
echo   raven   : %RAVEN_HOME%
echo   visor   : %VISOR%
echo   consola : %CONSOLA%
echo ============================================================

echo [1/3] consola (a janela na rede)...
REM A JANELA VEM PRIMEIRO: o mordomo espera a voz do Kokoro (dezenas de segundos)
REM antes de devolver o controlo. Se a consola fosse depois, o ecra ficava
REM vazio todo esse tempo e parecia que nao reiniciava.
netstat -ano | findstr /c:":5173 " | findstr /i "LISTENING" >nul
if not errorlevel 1 (
  echo       consola ja acesa - nao duplico.
) else (
  start "Raven Consola" /min /d "%CONSOLA%" cmd /k npm run dev
  ping 127.0.0.1 -n 4 >nul
)

echo [2/3] hub (corpo/rosto) + voz...
powershell -NoProfile -ExecutionPolicy Bypass -File "%VISOR%gerir_visor.ps1" -Acao reiniciar
ping 127.0.0.1 -n 3 >nul

echo [3/3] agente (opencode, reiniciado para recarregar o plugin)...
REM ==O AGENTE E' REINICIADO, NAO SO' ACESO:== o plugin `.opencode\plugin\
REM visor_raven.ts` so' carrega no arranque do opencode. Um `start` cego deixava
REM dois agentes a escrever nos mesmos canais; o mordomo mata o desta casa e
REM acende UM. O projecto vai como argumento EXPLICITO (RAVEN_HOME), sem
REM depender do restauro de sessao - um TUI antigo abria o projecto errado.
powershell -NoProfile -ExecutionPolicy Bypass -File "%VISOR%gerir_visor.ps1" -Acao reiniciar_agente

echo.
echo   Pronto. Abre  http://localhost:5173
ping 127.0.0.1 -n 3 >nul
exit /b 0
