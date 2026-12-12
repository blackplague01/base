import json
linhas = [json.loads(l) for l in open(r"C:\Users\marcu\AppData\Local\Temp\opencode\professora_piloto.jsonl", encoding="utf-8")]
for r in sorted(linhas, key=lambda x: x["n"])[:4]:
    print(f"#{r['n']} [{r['duracao']}s] P: {r['pergunta'][:90]}")
    print(f"   R: {r['resposta'][:220]}")
    print()
print("duracao media:", round(sum(r["duracao"] for r in linhas) / len(linhas), 1))
print("estimativa 1000 tiros / 2 workers:", round(sum(r["duracao"] for r in linhas) / len(linhas) * 1000 / 2 / 60), "min")
