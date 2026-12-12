import urllib.request, ssl, re

ctx = ssl.create_default_context()
ctx.check_hostname = False
ctx.verify_mode = ssl.CERT_NONE

headers = {'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)'}

urls = [
    'https://portal.sctreinamentos.selecao.site/edital/index/andamento',
    'https://portal.sctreinamentos.selecao.site/edital'
]

for url in urls:
    try:
        print('=== Checando', url, '===')
        req = urllib.request.Request(url, headers=headers)
        with urllib.request.urlopen(req, context=ctx, timeout=10) as resp:
            html = resp.read().decode('utf-8', errors='ignore')
        
        # find links mentioning garuva
        lines = html.split('\n')
        for l in lines:
            if 'garuva' in l.lower():
                print('LINHA GARUVA:', l.strip()[:140])
        
        links = set(re.findall(r'href=["\']([^"\']+)["\']', html))
        for l in links:
            if 'garuva' in l.lower() or '010' in l.lower():
                print('LINK GARUVA:', l)
    except Exception as e:
        print('Erro:', e)
