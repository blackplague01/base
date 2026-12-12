import urllib.request, ssl, re

ctx = ssl.create_default_context()
ctx.check_hostname = False
ctx.verify_mode = ssl.CERT_NONE

headers = {'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)'}

url = 'https://portal.sctreinamentos.selecao.site/edital/ver/802'

req = urllib.request.Request(url, headers=headers)
with urllib.request.urlopen(req, context=ctx, timeout=10) as resp:
    html = resp.read().decode('utf-8', errors='ignore')

# Match the table or card rows in #arquivos
# Look for blocks containing arquivo.php
blocks = re.findall(r'<div[^>]*class=["\'][^"\']*card[^"\']*["\'][^>]*>.*?arquivo\.php\?file=[^"\']+.*?</div>', html, re.DOTALL | re.IGNORECASE)
print(f'Total blocos achados: {len(blocks)}')
if not blocks:
    # let's search table rows
    blocks = re.findall(r'<tr[^>]*>.*?arquivo\.php\?file=[^"\']+.*?</tr>', html, re.DOTALL | re.IGNORECASE)
    print(f'Total tr achados: {len(blocks)}')

for b in blocks:
    clean = re.sub(r'<[^>]+>', ' ', b)
    clean = re.sub(r'\s+', ' ', clean).strip()
    href = re.search(r'href=["\']([^"\']+)["\']', b)
    print('ITEM:', clean)
    if href:
        print('  HREF:', href.group(1))

if not blocks:
    # let's just find snippet around arquivo.php
    for m in re.finditer(r'https://sctreinamentos\.selecao\.site/arquivo\.php\?file=[^"\']+', html):
        pos = m.start()
        print('SNIPPET:', re.sub(r'<[^>]+>', ' ', html[max(0, pos-200):min(len(html), pos+300)]))
