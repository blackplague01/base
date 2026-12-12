import re

index_path = r'03 - Estudo-ACT\itapoa\simulados\INDEX.md'
with open(index_path, 'r', encoding='utf-8') as f:
    text = f.read()

lines = text.split('\n')
entries = []

for line in lines:
    line_s = line.strip()
    if line_s.startswith('|') and not line_s.startswith('| #') and not line_s.startswith('|---'):
        line_clean = line_s.replace(r'\|', '@@PIPE@@')
        parts = [p.strip().replace('@@PIPE@@', '|') for p in line_clean.split('|')]
        if parts[0] == '': parts = parts[1:]
        if parts and parts[-1] == '': parts = parts[:-1]
        
        sim_id = parts[0]
        # The result column is the LAST part
        res_col = parts[-1]
        
        # If there are only 3 parts (like line 09 where topics & result were merged or only 3 cols)
        # let's inspect
        if len(parts) == 3:
            # col 0: num, col 1: arq, col 2: result
            res_col = parts[2]
            
        if 'anulado' in res_col.lower():
            entries.append({'id': sim_id, 'acertos': 0, 'total': 0, 'erros': 0, 'status': 'anulado', 'res': res_col})
            continue
            
        m = re.search(r'(\d+)/(\d+)', res_col)
        if m:
            acertos = int(m.group(1))
            total = int(m.group(2))
            
            # errors: look for e.g. "3 erros" or "1 erro"
            m_err = re.search(r'(\d+)\s+erros?', res_col)
            if m_err:
                erros = int(m_err.group(1))
            elif '0 erros' in res_col or 'zero erros' in res_col.lower():
                erros = 0
            else:
                erros = total - acertos
                
            entries.append({'id': sim_id, 'acertos': acertos, 'total': total, 'erros': erros, 'status': 'ok', 'res': res_col})
        else:
            entries.append({'id': sim_id, 'acertos': None, 'total': None, 'erros': None, 'status': 'unknown', 'res': res_col})

simulados_validos = [e for e in entries if e['status'] == 'ok']
total_simulados = len(simulados_validos)
total_questoes = sum(e['total'] for e in simulados_validos)
total_acertos = sum(e['acertos'] for e in simulados_validos)
total_erros = sum(e['erros'] for e in simulados_validos)

print(f'Total de simulados validos: {total_simulados}')
print(f'Total de questoes resolvidas: {total_questoes}')
print(f'Total de acertos: {total_acertos}')
print(f'Total de erros: {total_erros}')
pct = (total_acertos / total_questoes) * 100
print(f'Taxa de acerto global: {pct:.2f}%')

print('\nDetalhamento por prova:')
for e in entries:
    print(f"ID: {e['id']:<6} | {e['acertos']}/{e['total']} | erros: {e['erros']} | status: {e['status']} | res_col: {e['res'][:50]}")
