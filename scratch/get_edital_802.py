import urllib.request, ssl, re

ctx = ssl.create_default_context()
ctx.check_hostname = False
ctx.verify_mode = ssl.CERT_NONE

headers = {'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)'}

url = 'https://portal.sctreinamentos.selecao.site/edital/ver/802'

req = urllib.request.Request(url, headers=headers)
with urllib.request.urlopen(req, context=ctx, timeout=10) as resp:
    html = resp.read().decode('utf-8', errors='ignore')

print('Tamanho edital 802:', len(html))

# find all downloadable files / publications
# often <a href="...arquivo.php?..." or similar
files = re.findall(r'<a[^>]+href=["\']([^"\']+)["\'][^>]*>(.*?)</a>', html, re.IGNORECASE | re.DOTALL)
print(f'Total links: {len(files)}')
for href, text in files:
    clean_text = re.sub(r'<[^>]+>', '', text).strip()
    if any(k in href.lower() or k in clean_text.lower() for k in ['pdf', 'arquivo', 'inscrit', 'homolog', 'relação', 'rol', 'edital', 'retifica', 'isencao', 'isenção']):
        print(f'ARQUIVO: [{clean_text}] --> {href}')
