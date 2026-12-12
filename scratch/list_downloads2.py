import urllib.request, ssl, re

ctx = ssl.create_default_context()
ctx.check_hostname = False
ctx.verify_mode = ssl.CERT_NONE

headers = {'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)'}

url = 'https://portal.sctreinamentos.selecao.site/edital/ver/802'

req = urllib.request.Request(url, headers=headers)
with urllib.request.urlopen(req, context=ctx, timeout=10) as resp:
    html = resp.read().decode('utf-8', errors='ignore')

matches = list(re.finditer(r'href=["\'](https://sctreinamentos\.selecao\.site/arquivo\.php\?file=[^"\']+)["\']', html))
for i, m in enumerate(matches):
    url_file = m.group(1)
    pos = m.start()
    before = html[max(0, pos-800):pos]
    # find text in spans or p
    texts = re.findall(r'<p[^>]*>(.*?)</p>', before, re.DOTALL | re.IGNORECASE)
    clean_texts = [re.sub(r'<[^>]+>', ' ', t).strip() for t in texts]
    print(f'=== ITEM {i+1} ===')
    print('  Texts:', clean_texts[-4:])
    print('  URL:', url_file)
