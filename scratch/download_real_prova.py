import urllib.request, ssl, os, pypdf

ctx = ssl.create_default_context()
ctx.check_hostname = False
ctx.verify_mode = ssl.CERT_NONE

headers = {'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)'}

dest_dir = r'03 - Estudo-ACT\itapoa\prova_oficial_2026'
os.makedirs(dest_dir, exist_ok=True)

prova_url = 'https://www.educaitapoa.sc.gov.br/images/uploads/2026/prova-professor-de-arte-edital-39-2026-1c8f20.pdf'
prova_path = os.path.join(dest_dir, 'prova-professor-de-arte-edital-39-2026.pdf')

print('Baixando prova real...')
req = urllib.request.Request(prova_url, headers=headers)
with urllib.request.urlopen(req, context=ctx, timeout=30) as resp:
    data = resp.read()
    with open(prova_path, 'wb') as f:
        f.write(data)

print(f'Prova salva! Tamanho: {len(data)} bytes')

reader = pypdf.PdfReader(prova_path)
print(f'Total de páginas da prova: {len(reader.pages)}')

full_text = ''
for i, page in enumerate(reader.pages):
    full_text += f'\n=== PAGINA {i+1} ===\n' + page.extract_text()

with open(os.path.join(dest_dir, 'texto_completo_prova_oficial.txt'), 'w', encoding='utf-8') as f:
    f.write(full_text)

print('Texto salvo!')
for i, page in enumerate(reader.pages):
    print(f'--- P{i+1} ---')
    print(page.extract_text()[:400])
