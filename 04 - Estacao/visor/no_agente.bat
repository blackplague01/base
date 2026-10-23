@echo off
REM =====================================================================
REM   NO-AGENTE DA RAVEN - correr NA OUTRA MAQUINA
REM
REM   Este script transforma ESTA maquina num NO' da rede: anuncia-se ao
REM   hub, busca a sua caixa de comandos e executa localmente (tarefas /
REM   shell) o que lhe for pedido. O hub fica na outra maquina (o Blackplague).
REM
REM   O que copiar para esta pasta (junto deste .bat):
REM     no_agente.py     (o executor)
REM     tarefas.json     (as receitas locais)
REM     rede.json        (so' o TOKEN - copia do visor da maquina do hub)
REM
REM   Depois: duplo-clique neste .bat. Se o IP do hub mudar, edita em baixo.
REM =====================================================================

set HUB=http://192.168.18.105:8770

cd /d "%~dp0"
python no_agente.py --hub %HUB% %*
echo.
echo (o no-agente parou - fecha esta janela)
pause
