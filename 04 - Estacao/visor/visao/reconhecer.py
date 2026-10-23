#!/usr/bin/env python
"""Reconhecimento facial LOCAL — YuNet (deteção) + SFace (assinatura).

==Nada sai da máquina:== os rostos conhecidos vivem em `rostos.json` e a
comparação é um cosseno local. O hub chama este script com uma imagem e ele
devolve JSON no stdout.

Robustez deliberada (fotos de telemóvel):
  - EXIF ORIENTATION aplicada (`exif_transpose`) — um rosto rodado não é um
    rosto ausente;
  - downscale a 1600 px — deteção rápida e estável;
  - limiar de deteção 0.6 (0.9 perdia caras em luz fraca);
  - fallback de ROTAÇÃO (0/90/180/270) se a primeira tentativa não achar cara;
  - HEIC via `pillow-heif` (fotos de iPhone);
  - devolve o tamanho/origem da imagem, para se diagnosticar.

Uso:
  python reconhecer.py --inscrever "Marcus" foto.jpg
  python reconhecer.py --reconhecer foto.jpg
  python reconhecer.py --listar
"""
import argparse
import json
import sys
import time
from pathlib import Path

AQUI = Path(__file__).resolve().parent
MODELO_DET = AQUI / "modelos" / "yunet.onnx"
MODELO_REC = AQUI / "modelos" / "sface.onnx"
ROSTOS = AQUI / "rostos.json"
LIMIAR = 0.363  # cosseno do SFace: >= limiar = mesma pessoa
LIMIAR_DET = 0.6
MAX_LADO = 1600


def _cv2():
    import cv2
    return cv2


def _ler_imagem(caminho: Path):
    """PIL primeiro (EXIF + HEIC + downscale); cv2 como rede de segurança."""
    import numpy as np
    cv2 = _cv2()
    try:
        from PIL import Image, ImageOps
        try:
            from pillow_heif import register_heif_opener
            register_heif_opener()
        except Exception:
            pass
        with Image.open(caminho) as im:
            im = ImageOps.exif_transpose(im).convert("RGB")
            w, h = im.size
            if max(w, h) > MAX_LADO:
                escala = MAX_LADO / max(w, h)
                im = im.resize((max(1, int(w * escala)), max(1, int(h * escala))))
            rgb = np.array(im)
        return cv2.cvtColor(rgb, cv2.COLOR_RGB2BGR), {
            "w": int(rgb.shape[1]), "h": int(rgb.shape[0]), "via": "PIL",
        }
    except Exception:
        pass
    img = cv2.imread(str(caminho))
    if img is not None:
        return img, {"w": int(img.shape[1]), "h": int(img.shape[0]), "via": "cv2"}
    return None, {"erro": "imagem ilegivel"}


def _detector(cv2, w, h):
    criar = getattr(cv2, "FaceDetectorYN_create", None)
    if criar is None:
        criar = cv2.FaceDetectorYN.create
    return criar(str(MODELO_DET), "", (w, h), LIMIAR_DET, 0.3, 5000)


def _reconhecedor(cv2):
    criar = getattr(cv2, "FaceRecognizerSF_create", None)
    if criar is None:
        criar = cv2.FaceRecognizerSF.create
    return criar(str(MODELO_REC), "")


def _maior_rosto(img):
    """O rosto mais CONFIANTE, testando rotações (EXIF/telemóvel).

    ==Uma cara rodada não é uma cara ausente== — e uma deteção falsa numa
    rotação errada não pode ganhar à verdadeira: escolhe-se pelo `score` e, em
    empate, pela área.
    """
    cv2 = _cv2()
    candidatos = []
    rotacoes = (None, cv2.ROTATE_90_CLOCKWISE, cv2.ROTATE_180,
                cv2.ROTATE_90_COUNTERCLOCKWISE)
    for angulo in rotacoes:
        alvo = img if angulo is None else cv2.rotate(img, angulo)
        h, w = alvo.shape[:2]
        det = _detector(cv2, w, h)
        det.setInputSize((w, h))
        saida = det.detect(alvo)
        faces = saida[1] if isinstance(saida, tuple) else saida
        if faces is None:
            continue
        for f in faces:
            score = float(f[14]) if len(f) > 14 else 0.0
            area = float(f[2]) * float(f[3])
            candidatos.append((score, area, f, alvo))
        # Na orientação original, uma cara confiante basta (poupa 3 rotações).
        if angulo is None and any(c[0] >= 0.85 for c in candidatos):
            break
    if not candidatos:
        return None, img
    score, area, f, alvo = max(candidatos, key=lambda c: (c[0], c[1]))
    return f, alvo


def _assinatura(img, rosto):
    cv2 = _cv2()
    rec = _reconhecedor(cv2)
    try:
        alinhado = rec.alignCrop(img, rosto)
    except Exception:
        alinhado = rec.alignCrop(img, rosto.reshape(1, -1))
    feat = rec.feature(alinhado)
    return [float(x) for x in feat.flatten()]


def _ler_registo() -> dict:
    try:
        d = json.loads(ROSTOS.read_text(encoding="utf-8"))
        return d if isinstance(d, dict) else {}
    except (OSError, ValueError):
        return {}


def _gravar_registo(d: dict) -> None:
    ROSTOS.write_text(json.dumps(d, ensure_ascii=False, indent=1), encoding="utf-8")


def _cosseno(a, b) -> float:
    import math
    if not a or not b or len(a) != len(b):
        return -1.0
    na = math.sqrt(sum(x * x for x in a))
    nb = math.sqrt(sum(x * x for x in b))
    if na == 0 or nb == 0:
        return -1.0
    return sum(x * y for x, y in zip(a, b)) / (na * nb)


def _processar(caminho: Path):
    img, meta = _ler_imagem(caminho)
    if img is None:
        return None, f"imagem ilegivel ({meta})", meta
    rosto, usada = _maior_rosto(img)
    if rosto is None:
        return None, f"nenhum rosto ({meta.get('w')}x{meta.get('h')}, {meta.get('via')})", meta
    return _assinatura(usada, rosto), None, meta


def main() -> int:
    ap = argparse.ArgumentParser(description="Reconhecimento facial local")
    ap.add_argument("--inscrever", metavar="NOME")
    ap.add_argument("--reconhecer", action="store_true")
    ap.add_argument("--listar", action="store_true")
    ap.add_argument("--limiar", type=float, default=LIMIAR)
    ap.add_argument("imagem", nargs="?")
    a = ap.parse_args()

    if a.listar:
        d = _ler_registo()
        print(json.dumps({"ok": True, "rostos": sorted(d.keys())}, ensure_ascii=False))
        return 0

    if not a.imagem:
        print(json.dumps({"ok": False, "erro": "falta a imagem"}, ensure_ascii=False))
        return 2
    caminho = Path(a.imagem)
    if not caminho.is_file():
        print(json.dumps({"ok": False, "erro": f"imagem nao existe: {caminho}"},
                         ensure_ascii=False))
        return 2

    feat, erro, meta = _processar(caminho)
    if erro:
        print(json.dumps({"ok": False, "erro": erro, "imagem": meta},
                         ensure_ascii=False))
        return 1

    if a.inscrever:
        d = _ler_registo()
        reg = d.get(a.inscrever)
        if not isinstance(reg, dict):
            reg = {}
        amostras = reg.get("assinaturas")
        if not isinstance(amostras, list):
            amostras = []
        antiga = reg.get("assinatura")
        if isinstance(antiga, list) and antiga and antiga not in amostras:
            amostras = [antiga] + amostras
        if feat not in amostras:
            amostras.append(feat)
        d[a.inscrever] = {
            "assinaturas": amostras[-5:],  # até 5 amostras por pessoa
            "criado": reg.get("criado") or time.strftime("%Y-%m-%d %H:%M:%S"),
        }
        _gravar_registo(d)
        print(json.dumps({"ok": True, "inscrito": a.inscrever,
                          "amostras": len(d[a.inscrever]["assinaturas"]),
                          "n": len(d), "imagem": meta}, ensure_ascii=False))
        return 0

    # RECONHECER
    d = _ler_registo()
    if not d:
        print(json.dumps({"ok": True, "conhecido": False,
                          "motivo": "nenhum rosto inscrito",
                          "imagem": meta}, ensure_ascii=False))
        return 0
    melhor_nome, melhor = "", -1.0
    for nome, reg in d.items():
        if not isinstance(reg, dict):
            continue
        amostras = reg.get("assinaturas")
        if not isinstance(amostras, list) or not amostras:
            antiga = reg.get("assinatura")
            amostras = [antiga] if isinstance(antiga, list) else []
        for amostra in amostras:
            s = _cosseno(feat, amostra)
            if s > melhor:
                melhor, melhor_nome = s, nome
    conhecido = melhor >= a.limiar
    print(json.dumps({"ok": True, "conhecido": bool(conhecido),
                      "nome": melhor_nome if conhecido else "",
                      "score": round(melhor, 4), "limiar": a.limiar,
                      "inscritos": sorted(d.keys()), "imagem": meta},
                     ensure_ascii=False))
    return 0


if __name__ == "__main__":
    sys.exit(main())
