import urllib.request, ssl, re

ctx = ssl.create_default_context()
ctx.check_hostname = False
ctx.verify_mode = ssl.CERT_NONE

headers = {'User-Agent': 'Mozilla/5.0'}
url = 'https://www.educaitapoa.sc.gov.br/artigo/660/edital-n-039-2026-processo-seletivo-simplificado-act-2027'

try:
    req = urllib.request.Request(url, headers=headers)
    with urllib.request.urlopen(req, context=ctx, timeout=10) as resp:
        html = resp.read().decode('utf-8', errors='ignore')

    print('Tamanho html:', len(html))

    links = re.findall(r'<a[^>]+href=["\']([^"\']+)["\'][^>]*>(.*?)</a>', html, re.IGNORECASE | re.DOTALL)
    print(f'Total links: {len(links)}')
    for href, text in links:
        clean_text = re.sub(r'<[^>]+>', '', text).strip()
        if any(k in href.lower() or k in clean_text.lower() for k in ['pdf', 'gabarito', 'resultado', 'edital', 'prova', 'download', 'upload']):
            print(f'LINK: {clean_text} --> {href}')
            
    # Also search for text mentions of gabarito in html
    paragraphs = re.findall(r'<p[^>]*>(.*?)</p>', html, re.IGNORECASE | re.DOTALL)
    print(f'\nTotal paragrafos: {len(paragraphs)}')
    for p in paragraphs:
        cp = re.sub(r'<[^>]+>', '', p).strip()
        if any(w in cp.lower() for w in ['gabarito', '23/11', 'prova']):
            print('PARAGRAFO:', cp)
except Exception as e:
    print('Erro:', e)
