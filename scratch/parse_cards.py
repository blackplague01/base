import urllib.request, ssl, re

ctx = ssl.create_default_context()
ctx.check_hostname = False
ctx.verify_mode = ssl.CERT_NONE

headers = {'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)'}

url = 'https://portal.sctreinamentos.selecao.site/edital/index/andamento'

req = urllib.request.Request(url, headers=headers)
with urllib.request.urlopen(req, context=ctx, timeout=10) as resp:
    html = resp.read().decode('utf-8', errors='ignore')

# Match blocks or anchors that contain Garuva
cards = re.findall(r'<a[^>]+href=["\']([^"\']+)["\'][^>]*>(?:(?!</a>).)*?Garuva(?:(?!</a>).)*?</a>', html, re.IGNORECASE | re.DOTALL)
print('Cards encontradas com regex 1:', len(cards))
for c in cards:
    print('CARD LINK:', c)

# Or find href right before or after 'Garuva'
items = re.findall(r'href=["\'](/edital/ver/\d+)["\']', html)
print('Edital ver links:', set(items))
