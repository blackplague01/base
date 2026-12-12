import urllib.request, ssl, re

ctx = ssl.create_default_context()
ctx.check_hostname = False
ctx.verify_mode = ssl.CERT_NONE
headers = {'User-Agent': 'Mozilla/5.0'}
url = 'https://www.educaitapoa.sc.gov.br/artigo/660/edital-n-039-2026-processo-seletivo-simplificado-act-2027'
req = urllib.request.Request(url, headers=headers)
with urllib.request.urlopen(req, context=ctx, timeout=10) as resp:
    html = resp.read().decode('utf-8', errors='ignore')

matches = re.findall(r'<a[^>]+href=["\']([^"\']+)["\'][^>]*>(.*?)</a>', html, re.DOTALL | re.IGNORECASE)
for h, t in matches:
    if 'arte' in h.lower() or 'arte' in t.lower():
        clean_t = re.sub(r'<[^>]+>', ' ', t).strip()
        print(f'{clean_t} --> {h}')
