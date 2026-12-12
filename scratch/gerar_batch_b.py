import json, sys
sys.path.insert(0, r'C:\Users\marcu\Raven\04 - Estacao\visor')
import atendimento.api as a

c = a._widget_contexto()
partes = [c[0:1294], c[2233:3404], c[3985:4650], c[6923:7293], c[6453:6923]]
nucleo = ' '.join(p.strip() for p in partes) + ' '
blocos = {
    'temas_gemini': c[1294:1823],
    'fluxo_sinal': c[1823:2233],
    'agenda_cliente': c[3404:3985],
    'placar_gosto': c[4650:5063],
    'temperos_teatro': c[5063:6453],
    'casa': c[7293:10578],
    'consola_admin': c[10578:11750],
    'palco': c[11750:13074],
    'arcade_dados': c[13074:13854],
    'chamados': c[13854:14749],
    'ficheiros_opiniao': c[14749:16133],
}
# placeholders dinamicos
nucleo_tpl = nucleo.replace('opencode-go/muse-ember-1.1-free', '{_auditor_modelo()}')
agenda_tpl = blocos['agenda_cliente'].replace('850 modelos', '{_n_modelos} modelos')
blocos['agenda_cliente'] = agenda_tpl

linhas = []
linhas.append('_WIDGET_NUCLEO = ' + repr(nucleo_tpl))
linhas.append('')
linhas.append('_WIDGET_BLOCOS: dict[str, str] = {')
for k, v in blocos.items():
    linhas.append('    ' + repr(k) + ': ' + repr(v) + ',')
linhas.append('}')
linhas.append('')
linhas.append('def _widget_contexto(mensagem: str = "") -> str:')
linhas.append('    """Contexto do widget por intencao (Batch B).')
linhas.append('')
linhas.append('    Nucleo curto sempre presente (identidade, limites, intencao, variacao,')
linhas.append('    conjugacao) + blocos sob demanda selecionados por palavra-chave da')
linhas.append('    pergunta. Verbatim do contexto anterior dividido sem perda.')
linhas.append('    """')
linhas.append('    _cat = _ler_catalogo_modelos()')
linhas.append('    _n_modelos = len(_cat["modelos"]) if _cat else 0')
linhas.append('    _nucleo = _WIDGET_NUCLEO.replace("{_auditor_modelo()}", _auditor_modelo())')
linhas.append('    _t = (mensagem or "").lower()')
linhas.append('    _sel: list[str] = []')
linhas.append('')
linhas.append('    def _tem(*palavras: str) -> bool:')
linhas.append('        return any(p in _t for p in palavras)')
linhas.append('')
linhas.append('    if _tem("gemini", "tema", "temas", "preset", "escuro", "claro", "contraste", "personalizado"):')
linhas.append('        _sel.append(_WIDGET_BLOCOS["temas_gemini"])')
linhas.append('    if _tem("sinal", "fluxo", "esboco", "tatuei", "agendado", "combinado", "perdido", "fechado"):')
linhas.append('        _sel.append(_WIDGET_BLOCOS["fluxo_sinal"])')
linhas.append('    if _tem("agenda", "cliente", "clientes", "sessao", "sessoes", "catalogo", "modelo", "modelos"):')
linhas.append('        _sel.append(_WIDGET_BLOCOS["agenda_cliente"].replace("{_n_modelos}", str(_n_modelos)))')
linhas.append('    if _tem("placar", "dono da vez", "governanca", "gamificacao", "natal", "comida", "gosto"):')
linhas.append('        _sel.append(_WIDGET_BLOCOS["placar_gosto"])')
linhas.append('    if _tem("teatro", "sim, e", "spolin", "cena", "personagem", "improvis"):')
linhas.append('        _sel.append(_WIDGET_BLOCOS["temperos_teatro"])')
linhas.append('    if _tem("casa", "arranque", "acender", "mordomo", "servidor", "kokoro", "vault", "obsidian", "sinapse", "digest", "dataview", "wikilink", "golem", "macbunto", "painel"):')
linhas.append('        _sel.append(_WIDGET_BLOCOS["casa"])')
linhas.append('    if _tem("consola", "vrm", "corpo", "rosto", "camera", "admin"):')
linhas.append('        _sel.append(_WIDGET_BLOCOS["consola_admin"])')
linhas.append('    if _tem("palco", "pilha", "acervo", "arte", "matriz", "moldura", "tipografia", "cinzel", "garamond"):')
linhas.append('        _sel.append(_WIDGET_BLOCOS["palco"])')
linhas.append('    if _tem("arcade", "jogo", "jogos", "rom", "rele", "tailscale", "funnel", "sqlite"):')
linhas.append('        _sel.append(_WIDGET_BLOCOS["arcade_dados"])')
linhas.append('    if _tem("chamado", "chamados", "ponte", "canal", "higiene"):')
linhas.append('        _sel.append(_WIDGET_BLOCOS["chamados"])')
linhas.append('    if _tem("ficheiro", "arquivo", "codigo", "opiniao", "segredo"):')
linhas.append('        _sel.append(_WIDGET_BLOCOS["ficheiros_opiniao"])')
linhas.append('    return _nucleo + (" ".join(s.strip() for s in _sel) + " " if _sel else "")')
linhas.append('')

open(r'C:\Users\marcu\Raven\scratch\novo_widget_contexto.py', 'w', encoding='utf-8').write('\n'.join(linhas))
print('gerado:', len(linhas), 'linhas')
print('nucleo tpl len:', len(nucleo_tpl))
print('blocos:', {k: len(v) for k, v in blocos.items()})
