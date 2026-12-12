import urllib.request, ssl, os, pypdf

ctx = ssl.create_default_context()
ctx.check_hostname = False
ctx.verify_mode = ssl.CERT_NONE

headers = {'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)'}

pdf_url = 'https://sctreinamentos.selecao.site/arquivo.php?file=edital/1/802/ae5ea149d00ff87a515642028387ff2a.pdf'
dest_path = r'03 - Estudo-ACT\garuva\01 - edital\rol-de-inscritos-23-11-2026.pdf'

print('Baixando PDF...')
req = urllib.request.Request(pdf_url, headers=headers)
with urllib.request.urlopen(req, context=ctx, timeout=30) as resp:
    data = resp.read()

with open(dest_path, 'wb') as f:
    f.write(data)

print(f'Salvo com sucesso: {len(data)} bytes')

# Now let's inspect the PDF
reader = pypdf.PdfReader(dest_path)
print(f'Total de páginas: {len(reader.pages)}')

# Search for Marcus Zerma or 157688 or Artes
found_marcus = []
artes_candidates = []

for idx, page in enumerate(reader.pages):
    text = page.extract_text()
    if 'zerma' in text.lower() or '157688' in text:
        found_marcus.append((idx+1, text))
    if 'artes' in text.lower() or 'arte' in text.lower():
        for line in text.split('\n'):
            if 'artes' in line.lower() or 'arte' in line.lower() or 'zerma' in line.lower():
                artes_candidates.append((idx+1, line.strip()))

print('\n=== MARCUS ENCONTRADO? ===')
if found_marcus:
    for p, t in found_marcus:
        print(f'Pagina {p}:')
        for line in t.split('\n'):
            if any(w in line.lower() for w in ['zerma', 'marcus', '157688', 'artes']):
                print('  ', line)
else:
    print('Marcus nao encontrado pelo nome completo, buscando por 157688...')

print(f'\nTotal de linhas mencionando Artes/Marcus: {len(artes_candidates)}')
for p, l in artes_candidates[:30]:
    print(f'P{p}: {l}')
