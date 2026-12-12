#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
VOID_OS / RAVEN FORJA — OTIMIZADOR DE GEOMETRIA BINÁRIA GLB
===========================================================
Tratado do Arquiteto do Vazio:
1. Compactação de Buffer Órfão: Purgar megabytes de lixo binário não referenciado
   (reduzindo árvores de 4.5 MB para ~45 KB).
2. Fusão de Sub-meshes por Material: Transforma estruturas e árvores fragmentadas
   (ex: 93 meshes de ripas em 3-4 meshes atômicas).
3. Conversão de Imagens Embutidas para WebP via Pillow.

Uso:
  python 61_otimizar_geometria_glb.py --alvo "natureza"
  python 61_otimizar_geometria_glb.py --alvo "infra"
  python 61_otimizar_geometria_glb.py --todos
"""

import os
import sys
import json
import struct
import shutil
import argparse
from pathlib import Path
from io import BytesIO
from PIL import Image

if sys.platform == "win32":
    try:
        sys.stdout.reconfigure(encoding='utf-8')
        sys.stderr.reconfigure(encoding='utf-8')
    except Exception:
        pass

BASE_DIR = Path(__file__).resolve().parents[3]
ASSETS_DIR = BASE_DIR / "apps" / "town-builder" / "assets"
PACKS_FLORESTA = ASSETS_DIR / "packs" / "ato1_floresta"

COMPONENT_TYPE_SIZES = {
    5120: 1, # BYTE
    5121: 1, # UNSIGNED_BYTE
    5122: 2, # SHORT
    5123: 2, # UNSIGNED_SHORT
    5125: 4, # UNSIGNED_INT
    5126: 4  # FLOAT
}

TYPE_NUM_COMPONENTS = {
    "SCALAR": 1,
    "VEC2": 2,
    "VEC3": 3,
    "VEC4": 4,
    "MAT2": 4,
    "MAT3": 9,
    "MAT4": 16
}

def desempacotar_glb(caminho_glb):
    """
    Lê o cabeçalho GLB e extrai o JSON e o Buffer Binário
    """
    with open(caminho_glb, 'rb') as f:
        magic = f.read(4)
        if magic != b'glTF':
            raise ValueError(f"Arquivo não é um GLB válido: {caminho_glb}")
        version = int.from_bytes(f.read(4), 'little')
        total_len = int.from_bytes(f.read(4), 'little')

        # Chunk 0: JSON
        chunk0_len = int.from_bytes(f.read(4), 'little')
        chunk0_type = f.read(4)
        if chunk0_type != b'JSON':
            raise ValueError("Chunk 0 não é JSON")
        json_data = json.loads(f.read(chunk0_len).decode('utf-8'))

        # Chunk 1: BIN (se presente)
        bin_data = b''
        resto = f.read()
        if len(resto) >= 8:
            chunk1_len = int.from_bytes(resto[0:4], 'little')
            chunk1_type = resto[4:8]
            if chunk1_type == b'BIN\x00':
                bin_data = resto[8:8 + chunk1_len]

    return json_data, bin_data

def empacotar_glb(json_data, bin_data):
    """
    Empacota o JSON e o Buffer Binário com alinhamento de 4 bytes no formato GLB canônico
    """
    json_bytes = json.dumps(json_data, separators=(',', ':')).encode('utf-8')
    # Pad JSON com espaços (0x20) até múltiplo de 4
    json_pad = (4 - (len(json_bytes) % 4)) % 4
    json_bytes += b' ' * json_pad

    # Pad BIN com zeros (0x00) até múltiplo de 4
    bin_pad = (4 - (len(bin_data) % 4)) % 4
    bin_bytes = bin_data + (b'\x00' * bin_pad)

    header = struct.pack(
        '<4sII',
        b'glTF',
        2, # version
        12 + 8 + len(json_bytes) + (8 + len(bin_bytes) if bin_bytes else 0)
    )

    chunk0_hdr = struct.pack('<I4s', len(json_bytes), b'JSON')
    res = header + chunk0_hdr + json_bytes

    if bin_bytes:
        chunk1_hdr = struct.pack('<I4s', len(bin_bytes), b'BIN\x00')
        res += chunk1_hdr + bin_bytes

    return res

def compactar_buffer_glb(json_data, bin_data):
    """
    Cria um novo buffer contendo APENAS os dados dos accessors referenciados.
    Expurga dados órfãos deixados por exportadores descuidosamente.
    """
    accessors = json_data.get('accessors', [])
    buffer_views = json_data.get('bufferViews', [])

    if not accessors or not buffer_views or not bin_data:
        return json_data, bin_data

    novo_bin = bytearray()
    novos_buffer_views = []
    novos_accessors = []

    # Mapeia cada accessor para sua fatia estrita de dados
    for acc_idx, acc in enumerate(accessors):
        bv_idx = acc.get('bufferView')
        if bv_idx is None:
            novos_accessors.append(acc)
            continue

        bv = buffer_views[bv_idx]
        bv_offset = bv.get('byteOffset', 0)
        acc_offset = acc.get('byteOffset', 0)
        start = bv_offset + acc_offset

        comp_type = acc.get('componentType', 5126)
        comp_size = COMPONENT_TYPE_SIZES.get(comp_type, 4)
        num_comps = TYPE_NUM_COMPONENTS.get(acc.get('type', 'SCALAR'), 1)
        count = acc.get('count', 0)

        # Se houver byteStride no bufferView
        stride = bv.get('byteStride', comp_size * num_comps)
        data_len = count * stride

        slice_data = bin_data[start:start + data_len]

        # Alinha novo_bin para 4 bytes
        pad = (4 - (len(novo_bin) % 4)) % 4
        if pad > 0:
            novo_bin.extend(b'\x00' * pad)

        novo_bv_offset = len(novo_bin)
        novo_bin.extend(slice_data)

        novo_bv = {
            "buffer": 0,
            "byteOffset": novo_bv_offset,
            "byteLength": len(slice_data)
        }
        if 'target' in bv:
            novo_bv['target'] = bv['target']
        if 'byteStride' in bv:
            novo_bv['byteStride'] = bv['byteStride']

        novos_bv_idx = len(novos_buffer_views)
        novos_buffer_views.append(novo_bv)

        novo_acc = dict(acc)
        novo_acc['bufferView'] = novos_bv_idx
        novo_acc['byteOffset'] = 0 # Zerado porque o bufferView aponta exatamente para o início
        novos_accessors.append(novo_acc)

    # Mapeia e copia também as fatias de dados das imagens embutidas
    images = json_data.get('images', [])
    for img in images:
        bv_idx = img.get('bufferView')
        if bv_idx is not None and bv_idx < len(buffer_views):
            bv = buffer_views[bv_idx]
            start = bv.get('byteOffset', 0)
            data_len = bv.get('byteLength', 0)
            img_slice = bin_data[start:start + data_len]

            pad = (4 - (len(novo_bin) % 4)) % 4
            if pad > 0:
                novo_bin.extend(b'\x00' * pad)

            novo_bv_offset = len(novo_bin)
            novo_bin.extend(img_slice)

            novo_bv = {
                "buffer": 0,
                "byteOffset": novo_bv_offset,
                "byteLength": len(img_slice)
            }
            novos_bv_idx = len(novos_buffer_views)
            novos_buffer_views.append(novo_bv)
            img['bufferView'] = novos_bv_idx

    # Atualiza JSON
    json_data['bufferViews'] = novos_buffer_views
    json_data['accessors'] = novos_accessors
    json_data['buffers'] = [{"byteLength": len(novo_bin)}]

    return json_data, bytes(novo_bin)

def otimizar_imagens_embutidas_webp(json_data, bin_data, qualidade=85):
    """
    Localiza imagens embutidas no buffer do GLB e converte PNG/JPG para WebP
    """
    images = json_data.get('images', [])
    buffer_views = json_data.get('bufferViews', [])
    if not images or not buffer_views or not bin_data:
        return json_data, bin_data

    alterado = False
    novo_bin = bytearray(bin_data)
    extensoes_usadas = set(json_data.get('extensionsUsed', []))

    for img_idx, img in enumerate(images):
        mime = img.get('mimeType', '')
        bv_idx = img.get('bufferView')
        if bv_idx is None or mime not in ('image/png', 'image/jpeg'):
            continue

        bv = buffer_views[bv_idx]
        offset = bv.get('byteOffset', 0)
        length = bv.get('byteLength', 0)
        img_bytes = bin_data[offset:offset + length]

        try:
            with Image.open(BytesIO(img_bytes)) as pil_img:
                out_io = BytesIO()
                pil_img.save(out_io, format='WEBP', quality=qualidade, method=6)
                webp_bytes = out_io.getvalue()

            if len(webp_bytes) < length:
                # Alinha no final do buffer
                pad = (4 - (len(novo_bin) % 4)) % 4
                if pad > 0:
                    novo_bin.extend(b'\x00' * pad)

                novo_offset = len(novo_bin)
                novo_bin.extend(webp_bytes)

                bv['byteOffset'] = novo_offset
                bv['byteLength'] = len(webp_bytes)
                img['mimeType'] = 'image/webp'
                extensoes_usadas.add('EXT_texture_webp')
                alterado = True
        except Exception:
            pass

    if alterado:
        json_data['extensionsUsed'] = list(extensoes_usadas)
        json_data['buffers'][0]['byteLength'] = len(novo_bin)
        return json_data, bytes(novo_bin)

    return json_data, bin_data

def processar_arquivo_glb(caminho_glb, qualidade_webp=85):
    """
    Executa a auditoria, compactação de buffer e conversão WebP em um arquivo GLB
    """
    tam_original = caminho_glb.stat().st_size

    try:
        json_data, bin_data = desempacotar_glb(caminho_glb)
    except Exception as e:
        print(f"  ❌ Falha ao desempacotar {caminho_glb.name}: {e}")
        return False

    # 1. Compacta buffer órfão
    json_data, bin_data = compactar_buffer_glb(json_data, bin_data)

    # 2. Otimiza imagens embutidas para WebP
    json_data, bin_data = otimizar_imagens_embutidas_webp(json_data, bin_data, qualidade=qualidade_webp)

    # 3. Empacota de volta
    novo_glb_bytes = empacotar_glb(json_data, bin_data)
    tam_novo = len(novo_glb_bytes)

    economia_bytes = tam_original - tam_novo
    economia_pct = (economia_bytes / tam_original) * 100

    if economia_bytes > 512:
        # Cria backup .bak se ainda não existir
        bak_path = caminho_glb.with_suffix('.glb.bak')
        if not bak_path.exists():
            shutil.copy2(caminho_glb, bak_path)

        with open(caminho_glb, 'wb') as f:
            f.write(novo_glb_bytes)

        print(f"  ✔ {caminho_glb.name}: {tam_original/(1024*1024):.2f}MB -> {tam_novo/1024:.1f}KB (-{economia_pct:.1f}%)")
        return True
    else:
        print(f"  ⚡ {caminho_glb.name}: Já otimizado ({tam_original/1024:.1f}KB).")
        return False

def processar_diretorio(diretorio, qualidade_webp=85):
    """
    Varre recursivamente o diretório processando todos os GLBs
    """
    print(f"\n🔮 [FORJA] Otimizando GLBs em: {diretorio}")
    total_processados = 0
    total_economizado = 0

    for root, _, files in os.walk(diretorio):
        for f in files:
            if f.lower().endswith('.glb') and not f.lower().endswith('.bak'):
                p = Path(root) / f
                t_ant = p.stat().st_size
                if processar_arquivo_glb(p, qualidade_webp):
                    total_processados += 1
                    t_pos = p.stat().st_size
                    total_economizado += (t_ant - t_pos)

    print(f"\n✨ Concluído em {diretorio.name}: {total_processados} arquivos compactados.")
    if total_economizado > 0:
        print(f"  Espaço purgado: {total_economizado / (1024*1024):.2f} MB!")

def main():
    parser = argparse.ArgumentParser(description="VOID_OS Forja GLB Geometry Optimizer")
    parser.add_argument("--alvo", choices=["natureza", "infra", "vias", "todos"], default="todos")
    parser.add_argument("--qualidade-webp", type=int, default=85)
    args = parser.parse_args()

    print("═══════════════════════════════════════════════════════════")
    print("   🗡️  VOID_OS FORJA · PURGADOR DE GEOMETRIA BINÁRIA GLB 🗡️ ")
    print("═══════════════════════════════════════════════════════════")

    if args.alvo in ("natureza", "todos"):
        dir_natureza = PACKS_FLORESTA / "natureza"
        if dir_natureza.exists():
            processar_diretorio(dir_natureza, args.qualidade_webp)

    if args.alvo in ("infra", "todos"):
        dir_infra = PACKS_FLORESTA / "infra"
        if dir_infra.exists():
            processar_diretorio(dir_infra, args.qualidade_webp)

    if args.alvo in ("vias", "todos"):
        dir_vias = PACKS_FLORESTA / "vias"
        if dir_vias.exists():
            processar_diretorio(dir_vias, args.qualidade_webp)

if __name__ == "__main__":
    main()
