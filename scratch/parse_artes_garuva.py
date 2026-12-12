import pypdf

reader = pypdf.PdfReader(r'03 - Estudo-ACT\garuva\01 - edital\rol-de-inscritos-23-11-2026.pdf')

full_text = ''
for i, page in enumerate(reader.pages):
    full_text += f'\n--- PAGINA {i+1} ---\n' + page.extract_text()

# Find the section "Professor de Anos Iniciais e Anos Finais Artes"
idx = full_text.find('Professor de Anos Iniciais e Anos Finais Artes')
if idx != -1:
    # Print next 3000 chars
    print(full_text[idx:idx+2500])
else:
    print('Nao achou a secao exata')
