import pypdf

reader = pypdf.PdfReader(r'03 - Estudo-ACT\itapoa\prova_oficial_2026\prova-professor-de-arte-edital-39-2026.pdf')
print('Num pages:', len(reader.pages))
full_text = ''
for i, page in enumerate(reader.pages):
    full_text += f'\n=== PAGINA {i+1} ===\n' + page.extract_text()

with open(r'03 - Estudo-ACT\itapoa\prova_oficial_2026\texto_prova_oficial.txt', 'w', encoding='utf-8') as f:
    f.write(full_text)

# Let's search for deficiência or similar
for line in full_text.split('\n'):
    if any(w in line.lower() for w in ['defici', 'especial', 'inclus', 'questão', 'questao']):
        print(line[:120])
