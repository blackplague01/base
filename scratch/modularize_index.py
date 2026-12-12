import re

with open('apps/town-builder/index.html', 'r', encoding='utf-8') as f:
    content = f.read()

s_start = content.find('<script>')
s_end = content.rfind('</script>')
print(f"Script starts at {s_start}, ends at {s_end}")

before = content[:s_start]
after = content[s_end + len('</script>'):]
new_content = before + '<script type="module" src="./js/main.js"></script>' + after

with open('apps/town-builder/index.html', 'w', encoding='utf-8') as f:
    f.write(new_content)

print(f"Updated apps/town-builder/index.html successfully: {len(new_content.splitlines())} lines.")
