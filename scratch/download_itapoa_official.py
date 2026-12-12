import urllib.request, ssl, os, pypdf

ctx = ssl.create_default_context()
ctx.check_hostname = False
ctx.verify_mode = ssl.CERT_NONE

headers = {'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)'}

dest_dir = r'03 - Estudo-ACT\itapoa\prova_oficial_2026'
os.makedirs(dest_dir, exist_ok=True)

gabarito_url = 'https://www.educaitapoa.sc.gov.br/images/uploads/2026/gabarito-preliminar-professor-de-arte-edital-39-2026-bf09e5.pdf'
prova_url = 'https://www.educaitapoa.sc.gov.br/images/uploads/2026/prova-professor-de-arte-edital-39-2026-7e740c.pdf'

gab_path = os.path.join(dest_dir, 'gabarito-preliminar-professor-de-arte-edital-39-2026.pdf')
prova_path = os.path.join(dest_dir, 'prova-professor-de-arte-edital-39-2026.pdf')

print('Baixando gabarito...')
req = urllib.request.Request(gabarito_url, headers=headers)
with urllib.request.urlopen(req, context=ctx, timeout=20) as resp:
    with open(gab_path, 'wb') as f:
        f.write(resp.read())
print('Gabarito salvo!')

print('Baixando prova...')
req = urllib.request.Request(prova_url, headers=headers)
with urllib.request.urlopen(req, context=ctx, timeout=30) as resp:
    with open(prova_path, 'wb') as f:
        f.write(resp.read())
print('Prova salva!')

# Read gabarito
reader_gab = pypdf.PdfReader(gab_path)
print(f'Gabarito pages: {len(reader_gab.pages)}')
print('=== CONTEUDO DO GABARITO OFICIAL ===')
for p in reader_gab.pages:
    print(p.extract_text())
