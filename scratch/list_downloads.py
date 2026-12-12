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
print(f'Total matches: {len(matches)}')
for m in matches:
    url_file = m.group(1)
    pos = m.start()
    # text before
    before = html[max(0, pos-250):pos]
    clean_before = re.sub(r'<[^>]+>', ' ', before)
    clean_before = re.sub(r'\s+', ' ', clean_before).strip()
    print(f'FILE: {clean_before} ---> {url_file}')
