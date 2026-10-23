@echo off
setlocal
REM =====================================================================
REM   NO-AGENTE DA RAVEN - correr NA MAQUINA NOVA
REM
REM   Transforma ESTA maquina num NO' da rede: anuncia-se ao hub, busca a
REM   sua caixa de comandos e executa localmente (tarefas / shell) o que lhe
REM   for pedido. Deixa esta janela ABERTA enquanto quiseres o no' vivo.
REM
REM   Se o IP do hub mudar, edita a linha "set HUB=" em baixo.
REM =====================================================================

set HUB=http://192.168.18.105:8770

cd /d "%~dp0"

if exist "rede.json" goto correr

echo.
echo  Primeiro arranque nesta maquina.
echo  Cola o TOKEN da rede (a chave que o Criador te deu) e carrega Enter.
echo.
set /p TOK=TOKEN: 
if "%TOK%"=="" ( echo  (sem token - a sair) & pause & exit /b 1 )
> rede.json echo {"token":"%TOK%","permitir_shell":false}
echo  (token guardado em rede.json)

:correr
echo.
echo  A anunciar-me ao hub %HUB% ...
echo.
python no_agente.py --hub %HUB%
echo.
echo  (o no-agente parou - fecha esta janela)
pause
