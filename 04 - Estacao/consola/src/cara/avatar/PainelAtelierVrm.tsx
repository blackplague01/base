// ───────────────────────────────────────────────────────────────────────────
//  PAINEL ATELIER VRM — ALFAIATARIA UV, MÁSCARAS RGBA & REINJEÇÃO BINÁRIA
//
//  Integrado ao Pose Studio (#/studio) e ao Hub Python (vrm_texturas.py):
//  - Secção 1 Independente (Corpo & Pele #11): Pele Realista Evoluída (com
//    seios, umbigo, pelve, vulva e tom de corpo inteiro unificado) + Pele Limpa
//    + botão rápido "Ver Nua / Mostrar Roupa";
//  - Secção 2 Independente (Guarda-Roupa 1-Clique #17/#13/#16): clicar em
//    qualquer corte (Cropped+Shorts, Camiseta+Shorts, Só Cropped, Só Shorts,
//    Calça, Regata) ou subir um PNG do VRoid veste IMEDIATAMENTE a Raven 3D
//    e ativa automaticamente `mat.visible = true`;
//  - Reinjeção binária direta no ficheiro .vrm com alinhamento de 4 bytes.
// ───────────────────────────────────────────────────────────────────────────

import { useState, useEffect, useCallback, useRef, type RefObject, type ChangeEvent } from "react"
import * as THREE from "three"
import type { VRM } from "@pixiv/three-vrm"
import { normalizarMaterial } from "./roupa"

interface PecaVrmInfo {
  id: string
  rotulo: string
  categoria: string
  descricao: string
  materialIndex: number
  materialName: string
  textureIndex: number
  imageIndex: number
  shadeImageIndex: number | null
  alphaMode: string
  urlOriginal: string
  urlAtual: string
}

interface ImagemVrmInfo {
  imageIndex: number
  name: string
  mimeType: string
  bufferView: number
  byteLength: number
  rotulo: string
  materiais: Array<{
    materialIndex: number
    materialName: string
    rotulo: string
    categoria: string
  }>
}

interface MoldeUvInfo {
  id: string
  nome: string
  descricao: string
  arquivo: string
  url: string
}

interface PresetTecidoInfo {
  id: string
  nome: string
  corSugerida: string
  corSecundaria: string
}

interface PropsPainelAtelier {
  vrmRef: RefObject<VRM | null>
  modeloVrmAtivo: string
}

export function PainelAtelierVrm({ vrmRef, modeloVrmAtivo }: PropsPainelAtelier) {
  const nomeFicheiroVrm = modeloVrmAtivo.startsWith("/")
    ? modeloVrmAtivo.split("/").pop() || "raven_oficial.vrm"
    : "raven_oficial.vrm"

  const [carregando, setCarregando] = useState<boolean>(false)
  const [processando, setProcessando] = useState<boolean>(false)
  const [injetando, setInjetando] = useState<boolean>(false)
  const [feedback, setFeedback] = useState<{ tipo: "ok" | "erro"; texto: string } | null>(null)

  const [, setPecas] = useState<PecaVrmInfo[]>([])
  const [imagens, setImagens] = useState<ImagemVrmInfo[]>([])
  const [moldes, setMoldes] = useState<MoldeUvInfo[]>([])
  const [tecidos, setTecidos] = useState<PresetTecidoInfo[]>([])

  // Índice da ROUPA/PEÇA ativa (17 = Roupa Principal por omissão; nunca é sobrescrito pelos botões de Pele!)
  const [indiceAtivo, setIndiceAtivo] = useState<number>(17)
  const [moldeAtivo, setMoldeAtivo] = useState<string>("conjunto_cropped_shorts")
  const [tecidoAtivo, setTecidoAtivo] = useState<string>("veludo_carmesim")
  const [corPrimaria, setCorPrimaria] = useState<string>("#7a1228")
  const [corSecundaria, setCorSecundaria] = useState<string>("#182032")
  const [brilho, setBrilho] = useState<number>(1.0)
  const [contraste] = useState<number>(1.05)
  const [preservarDobras, setPreservarDobras] = useState<number>(0.45)
  const [opacidade, setOpacidade] = useState<number>(1.0)
  const [promptIa, setPromptIa] = useState<string>("")
  const [imagemCustomB64, setImagemCustomB64] = useState<string | null>(null)
  const [nomeImagemCustom, setNomeImagemCustom] = useState<string>("")

  const [urlPreview2D, setUrlPreview2D] = useState<string>("")
  const [peleAtivaTipo, setPeleAtivaTipo] = useState<"original" | "limpa" | "evoluida">("original")
  const [mostrarAvancadoIdx, setMostrarAvancadoIdx] = useState<boolean>(false)

  // Visibilidade individual das malhas/materiais de roupa no palco 3D
  const [visibilidadePecas, setVisibilidadePecas] = useState<Record<string, boolean>>({
    N00_010_01_Onepiece_00_CLOTH_02: true,
    N00_010_01_Onepiece_00_CLOTH_01: true,
    N00_010_01_Onepiece_00_CLOTH: true,
    N00_008_01_Shoes_01_CLOTH: true,
  })

  const uploadInputRef = useRef<HTMLInputElement>(null)

  // ── 1. ALTERNAR VISIBILIDADE DE PEÇA INDIVIDUAL NO 3D ─────────────────────
  const alternarVisibilidadeMaterial = useCallback(
    (nomeMatBase: string, visivel: boolean) => {
      setVisibilidadePecas((prev) => ({ ...prev, [nomeMatBase]: visivel }))
      const vrm = vrmRef.current
      if (!vrm) return
      vrm.scene.traverse((obj) => {
        const mesh = obj as THREE.Mesh
        if (!mesh.isMesh || !mesh.material) return
        const listaMats = Array.isArray(mesh.material) ? mesh.material : [mesh.material]
        for (const mat of listaMats) {
          if (normalizarMaterial(mat.name) === nomeMatBase) {
            mat.visible = visivel
            mat.needsUpdate = true
          }
        }
      })
    },
    [vrmRef],
  )

  // ── 2. APLICAÇÃO AO VIVO DE TEXTURA NO MODELO 3D (THREE.JS / MTOON) ──────
  const aplicarTexturaNoThreeJs = useCallback(
    (imageIndex: number, urlTextura: string, forcarVisivel = true) => {
      const vrm = vrmRef.current
      if (!vrm) return

      const imgInfo = imagens.find((im) => im.imageIndex === imageIndex)
      const nomesMateriaisAlvo = new Set<string>(
        (imgInfo?.materiais ?? []).map((m) => m.materialName),
      )
      if (nomesMateriaisAlvo.size === 0) {
        if (imageIndex === 17) nomesMateriaisAlvo.add("N00_010_01_Onepiece_00_CLOTH_02")
        if (imageIndex === 13) {
          nomesMateriaisAlvo.add("N00_010_01_Onepiece_00_CLOTH_01")
          nomesMateriaisAlvo.add("N00_010_01_Onepiece_00_CLOTH")
        }
        if (imageIndex === 16) nomesMateriaisAlvo.add("N00_008_01_Shoes_01_CLOTH")
        if (imageIndex === 11) nomesMateriaisAlvo.add("N00_000_00_Body_00_SKIN")
      }

      // Se estamos a vestir uma peça de roupa (#17, #13, #16), garante que ela fica VISÍVEL no 3D!
      if (forcarVisivel) {
        setVisibilidadePecas((prev) => {
          const prox = { ...prev }
          for (const nm of nomesMateriaisAlvo) {
            if (nm in prox) prox[nm] = true
          }
          return prox
        })
      }

      const loader = new THREE.TextureLoader()
      loader.load(
        urlTextura,
        (novaTex) => {
          novaTex.flipY = false
          novaTex.colorSpace = THREE.SRGBColorSpace
          novaTex.wrapS = THREE.RepeatWrapping
          novaTex.wrapT = THREE.RepeatWrapping
          novaTex.needsUpdate = true

          vrm.scene.traverse((obj) => {
            const mesh = obj as THREE.Mesh
            if (!mesh.isMesh || !mesh.material) return
            const listaMats = Array.isArray(mesh.material) ? mesh.material : [mesh.material]
            for (const mat of listaMats) {
              const nomeNorm = normalizarMaterial(mat.name)
              if (nomesMateriaisAlvo.has(nomeNorm)) {
                if (forcarVisivel) {
                  mat.visible = true
                }
                const mAny = mat as unknown as Record<string, unknown>
                mAny.map = novaTex
                if ("shadeMultiplyTexture" in mAny) {
                  mAny.shadeMultiplyTexture = novaTex
                }
                const uniforms = mAny.uniforms as Record<string, { value: unknown }> | undefined
                if (uniforms) {
                  if (uniforms.map) uniforms.map.value = novaTex
                  if (uniforms.shadeMultiplyTexture) uniforms.shadeMultiplyTexture.value = novaTex
                }
                if ("uniformsNeedUpdate" in mAny) {
                  mAny.uniformsNeedUpdate = true
                }
                mat.needsUpdate = true
              }
            }
          })
        },
        undefined,
        (err) => {
          console.error("Erro ao carregar textura no Three.js:", err)
        },
      )
    },
    [vrmRef, imagens],
  )

  // ── 3. CARREGAR METADADOS DO VRM NO HUB ───────────────────────────────────
  const carregarInspecaoVrm = useCallback(async () => {
    setCarregando(true)
    setFeedback(null)
    try {
      const r = await fetch(`/api/vrm/texturas?modelo=${encodeURIComponent(nomeFicheiroVrm)}`)
      const dados = await r.json()
      if (!r.ok || !dados?.ok) {
        throw new Error(dados?.error || `HTTP ${r.status}`)
      }
      const listaPecas = (dados.pecas ?? []) as PecaVrmInfo[]
      const listaImgs = (dados.imagens ?? []) as ImagemVrmInfo[]
      setPecas(listaPecas)
      setImagens(listaImgs)
      setMoldes((dados.moldes ?? []) as MoldeUvInfo[])
      setTecidos((dados.tecidos ?? []) as PresetTecidoInfo[])

      const temCloth02 = listaPecas.some((p) => p.imageIndex === 17 && p.categoria === "roupa_principal")
      const idxInicial = temCloth02 ? 17 : 13
      setIndiceAtivo(idxInicial)
      const pecaInicial = listaPecas.find((p) => p.imageIndex === idxInicial)
      if (pecaInicial) {
        setUrlPreview2D(pecaInicial.urlAtual)
      }
    } catch (e) {
      setFeedback({
        tipo: "erro",
        texto: `Não foi possível inspecionar texturas: ${e instanceof Error ? e.message : String(e)}`,
      })
    } finally {
      setCarregando(false)
    }
  }, [nomeFicheiroVrm])

  useEffect(() => {
    void carregarInspecaoVrm()
  }, [carregarInspecaoVrm])

  const aoSelecionarIndice = async (novoIdx: number) => {
    setIndiceAtivo(novoIdx)
    setFeedback(null)
    try {
      const r = await fetch(
        `/api/vrm/texturas?modelo=${encodeURIComponent(nomeFicheiroVrm)}&indice=${novoIdx}`,
      )
      const dados = await r.json()
      if (r.ok && dados?.ok && dados.urlAtual) {
        setUrlPreview2D(dados.urlAtual)
      }
    } catch {
      /* silêncio */
    }
  }

  // ── 4. GERAR E VESTIR PREVIEW 3D (ROUPA OU PELE) ──────────────────────────
  const gerarEVestirPreview = async (opcoesExtra?: {
    indice?: number
    molde?: string
    modoPeleLimpa?: boolean
    presetTecido?: string
    cor1?: string
    cor2?: string
    customB64?: string | null
  }) => {
    const alvoIdx = opcoesExtra?.indice ?? indiceAtivo
    const alvoMolde = opcoesExtra?.molde ?? moldeAtivo
    const ehPeleLimpa = opcoesExtra?.modoPeleLimpa ?? false
    const alvoTecido = opcoesExtra?.presetTecido ?? tecidoAtivo
    const alvoCor1 = opcoesExtra?.cor1 ?? corPrimaria
    const alvoCor2 = opcoesExtra?.cor2 ?? corSecundaria
    const alvoCustomB64 = opcoesExtra?.customB64 !== undefined ? opcoesExtra.customB64 : imagemCustomB64

    setProcessando(true)
    setFeedback(null)
    try {
      const r = await fetch("/api/vrm/mascara-rgba", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          modelo: nomeFicheiroVrm,
          imageIndex: alvoIdx,
          molde: alvoMolde,
          presetTecido: alvoTecido,
          corPrimaria: alvoCor1,
          corSecundaria: alvoCor2,
          brilho,
          contraste,
          opacidade,
          preservarDobras,
          imagemCustomB64: alvoCustomB64,
          promptIa: promptIa.trim() || undefined,
          modoPeleLimpa: ehPeleLimpa,
        }),
      })
      const dados = await r.json()
      if (!r.ok || !dados?.ok) {
        throw new Error(dados?.error || `HTTP ${r.status}`)
      }
      setUrlPreview2D(dados.urlPreview)
      // Aplica no Three.js e força visibilidade = true na peça alvo!
      aplicarTexturaNoThreeJs(alvoIdx, dados.urlPreview, true)

      if (ehPeleLimpa || alvoMolde === "pele_limpa" || alvoMolde === "pele_evoluida") {
        setPeleAtivaTipo(alvoMolde === "pele_evoluida" ? "evoluida" : "limpa")
        setFeedback({
          tipo: "ok",
          texto:
            alvoMolde === "pele_evoluida"
              ? "🧬 Pele Realista Evoluída aplicada ao Corpo (#11) com tom inferior unificado e anatomia genital visível!"
              : "✨ Pele Limpa aplicada ao Corpo (#11) sem meias/luvas pintadas!",
        })
      } else {
        setFeedback({
          tipo: "ok",
          texto: `👗 Roupa vestida ao vivo na Raven 3D (Peça #${alvoIdx} · Corte: ${alvoMolde})!`,
        })
      }
    } catch (e) {
      setFeedback({
        tipo: "erro",
        texto: `Falha ao processar textura: ${e instanceof Error ? e.message : String(e)}`,
      })
    } finally {
      setProcessando(false)
    }
  }

  // ── 5. CONTROLOS DIRETOS DO CORPO / PELE (NÃO ALTERAM O SELETOR DE ROUPA) ──
  const aplicarPeleNoCorpo = async (evoluida: boolean, despirParaInspecionar = false) => {
    await gerarEVestirPreview({
      indice: 11,
      molde: evoluida ? "pele_evoluida" : "pele_limpa",
      modoPeleLimpa: !evoluida,
    })
    // Esconde as argolas íntimas (CLOTH_01) para não atravessarem o corpo/roupa
    alternarVisibilidadeMaterial("N00_010_01_Onepiece_00_CLOTH_01", false)
    alternarVisibilidadeMaterial("N00_010_01_Onepiece_00_CLOTH", false)
    if (despirParaInspecionar) {
      alternarVisibilidadeMaterial("N00_010_01_Onepiece_00_CLOTH_02", false)
    }
  }

  const alternarModoNuaOuVestida = (mostrarRoupa: boolean) => {
    alternarVisibilidadeMaterial("N00_010_01_Onepiece_00_CLOTH_02", mostrarRoupa)
    if (!mostrarRoupa) {
      alternarVisibilidadeMaterial("N00_010_01_Onepiece_00_CLOTH_01", false)
      alternarVisibilidadeMaterial("N00_010_01_Onepiece_00_CLOTH", false)
    }
  }

  // ── 6. ESCOLHER CORTE DE ROUPA E VESTIR IMEDIATAMENTE COM 1 CLIQUE ────────
  const escolherMoldeEVestir = async (idMolde: string) => {
    setMoldeAtivo(idMolde)
    const alvoRoupa = indiceAtivo === 11 ? 17 : indiceAtivo
    if (indiceAtivo === 11) {
      setIndiceAtivo(17)
    }
    // Se a pele ainda estiver com as meias listradas originais e o corte mostra pernas/barriga,
    // ativa automaticamente a pele evoluída no corpo (#11) por baixo da roupa!
    if (peleAtivaTipo === "original" && idMolde !== "original") {
      await aplicarPeleNoCorpo(true, false)
    }
    await gerarEVestirPreview({
      indice: alvoRoupa,
      molde: idMolde,
    })
  }

  // ── 7. REINJETAR NO BUFFER BINÁRIO DO .VRM (GRAVAÇÃO DEFINITIVA) ──────────
  const gravarNoFicheiroVrm = async (restaurarOriginal = false, indiceEspecifico?: number) => {
    const alvoIdx = indiceEspecifico ?? indiceAtivo
    setInjetando(true)
    setFeedback(null)
    try {
      const r = await fetch("/api/vrm/injetar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          modelo: nomeFicheiroVrm,
          imageIndex: alvoIdx,
          usarPreview: !restaurarOriginal,
          restaurarOriginal,
        }),
      })
      const dados = await r.json()
      if (!r.ok || !dados?.ok) {
        throw new Error(dados?.error || `HTTP ${r.status}`)
      }
      if (dados.urlAtual) {
        setUrlPreview2D(dados.urlAtual)
        aplicarTexturaNoThreeJs(alvoIdx, dados.urlAtual, true)
      }
      setFeedback({
        tipo: "ok",
        texto: restaurarOriginal
          ? `↺ Peça #${alvoIdx} restaurada ao original em ${dados.modelo} (${(dados.totalVrmBytes / 1048576).toFixed(2)} MB).`
          : `💾 Textura #${alvoIdx} gravada definitivamente no ficheiro ${dados.modelo} (${(dados.newByteLength / 1024).toFixed(1)} KB)!`,
      })
    } catch (e) {
      setFeedback({
        tipo: "erro",
        texto: `Erro ao gravar no .vrm: ${e instanceof Error ? e.message : String(e)}`,
      })
    } finally {
      setInjetando(false)
    }
  }

  // ── 8. UPLOAD DE IMAGEM / ROUPA PNG DO VROID (APLICA NA HORA!) ────────────
  const aoSubirImagemCustom = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setNomeImagemCustom(file.name)
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === "string") {
        const b64 = reader.result
        setImagemCustomB64(b64)
        // Usa o molde "original" por omissão ao subir um PNG para preservar 100% os recortes do PNG (ex: coração vazado)
        setMoldeAtivo("original")
        const alvoRoupa = indiceAtivo === 11 ? 17 : indiceAtivo
        if (indiceAtivo === 11) setIndiceAtivo(17)
        void gerarEVestirPreview({
          indice: alvoRoupa,
          molde: "original",
          customB64: b64,
        })
      }
    }
    reader.readAsDataURL(file)
    e.target.value = ""
  }

  const roupaPrincipalVisivel = visibilidadePecas.N00_010_01_Onepiece_00_CLOTH_02 ?? true

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      {/* ── BLOCO 1: CORPO & PELE DA RAVEN (ÍNDICE #11) ── */}
      <div
        className="studio-card-secao"
        style={{
          padding: 10,
          border: "1px solid rgba(0, 243, 255, 0.25)",
          borderRadius: 8,
          background: "rgba(0, 243, 255, 0.03)",
        }}
      >
        <div
          className="studio-painel-secao-titulo"
          style={{ marginBottom: 6, display: "flex", justifyContent: "space-between", alignItems: "center" }}
        >
          <span>🧍‍♀️ 1. Corpo & Pele da Raven (#11)</span>
          <span style={{ fontSize: 10, opacity: 0.75 }}>
            {peleAtivaTipo === "evoluida"
              ? "🧬 Realista Ativa"
              : peleAtivaTipo === "limpa"
                ? "✨ Limpa Ativa"
                : "Original"}
          </span>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6, marginBottom: 8 }}>
          <button
            type="button"
            className="studio-btn-cristalizar"
            style={{ fontSize: 11, padding: "7px 8px" }}
            disabled={processando}
            onClick={() => void aplicarPeleNoCorpo(true, false)}
            title="Aplica a Pele Realista com tom unificado nas pernas/ancas, mamilos alinhados e genital visível"
          >
            🧬 Pele Realista Evoluída
          </button>
          <button
            type="button"
            className="studio-btn-secundario"
            style={{ fontSize: 11, padding: "7px 8px" }}
            disabled={processando}
            onClick={() => void aplicarPeleNoCorpo(false, false)}
            title="Aplica pele anime lisa sem meias/luvas listradas"
          >
            ✨ Pele Limpa (Anime)
          </button>
        </div>

        {/* Botões rápidos para Inspecionar Nua vs Mostrar Roupa + Gravar Pele */}
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 8 }}>
          <button
            type="button"
            className={`studio-seletor-lado-btn ${!roupaPrincipalVisivel ? "ativo" : ""}`}
            style={{ flex: 1, fontSize: 11, padding: "5px 8px" }}
            onClick={() => alternarModoNuaOuVestida(false)}
            title="Esconde a roupa para inspecionar o corpo e a pele 100% nua"
          >
            👁️ Ver Nua (Despir)
          </button>
          <button
            type="button"
            className={`studio-seletor-lado-btn ${roupaPrincipalVisivel ? "ativo" : ""}`}
            style={{ flex: 1, fontSize: 11, padding: "5px 8px" }}
            onClick={() => alternarModoNuaOuVestida(true)}
            title="Mostra a camada de Roupa Principal (#17) sobre o corpo"
          >
            👗 Mostrar Roupa (#17)
          </button>
          {peleAtivaTipo !== "original" && (
            <button
              type="button"
              className="studio-btn-secundario"
              style={{
                width: "100%",
                fontSize: 11,
                padding: "5px 8px",
                borderColor: "rgba(34, 197, 94, 0.5)",
                color: "#86efac",
              }}
              disabled={injetando}
              onClick={() => void gravarNoFicheiroVrm(false, 11)}
            >
              💾 Gravar Pele Definitivamente no .VRM (#11)
            </button>
          )}
        </div>

        {/* Checkboxes individuais de camadas */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 4, fontSize: 10, opacity: 0.9 }}>
          <label style={{ display: "flex", alignItems: "center", gap: 4, cursor: "pointer" }}>
            <input
              type="checkbox"
              checked={visibilidadePecas.N00_010_01_Onepiece_00_CLOTH_02 ?? true}
              onChange={(e) =>
                alternarVisibilidadeMaterial("N00_010_01_Onepiece_00_CLOTH_02", e.target.checked)
              }
            />
            <span>Roupa (#17)</span>
          </label>
          <label style={{ display: "flex", alignItems: "center", gap: 4, cursor: "pointer" }}>
            <input
              type="checkbox"
              checked={visibilidadePecas.N00_010_01_Onepiece_00_CLOTH_01 ?? true}
              onChange={(e) => {
                alternarVisibilidadeMaterial("N00_010_01_Onepiece_00_CLOTH_01", e.target.checked)
                alternarVisibilidadeMaterial("N00_010_01_Onepiece_00_CLOTH", e.target.checked)
              }}
            />
            <span>Argolas (#13)</span>
          </label>
          <label style={{ display: "flex", alignItems: "center", gap: 4, cursor: "pointer" }}>
            <input
              type="checkbox"
              checked={visibilidadePecas.N00_008_01_Shoes_01_CLOTH ?? true}
              onChange={(e) =>
                alternarVisibilidadeMaterial("N00_008_01_Shoes_01_CLOTH", e.target.checked)
              }
            />
            <span>Botas (#16)</span>
          </label>
        </div>
      </div>

      {/* ── BLOCO 2: GUARDA-ROUPA & CORTES DE COSTURA (1 CLIQUE JA VESTE!) ── */}
      <div
        className="studio-card-secao"
        style={{
          padding: 10,
          border: "1px solid rgba(201, 162, 39, 0.28)",
          borderRadius: 8,
          background: "rgba(201, 162, 39, 0.03)",
        }}
      >
        <div className="studio-painel-secao-titulo" style={{ marginBottom: 6 }}>
          <span>👗 2. Escolher Roupa (Clica para Vestir na Hora)</span>
        </div>
        <p style={{ fontSize: 11, opacity: 0.8, margin: "0 0 8px 0", lineHeight: 1.35 }}>
          Clica em qualquer modelo abaixo para vestir imediatamente a Raven 3D (ou sobe o teu próprio PNG de roupa abaixo):
        </p>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6, marginBottom: 10 }}>
          {moldes.map((m) => (
            <button
              key={m.id}
              type="button"
              className={`studio-seletor-lado-btn ${moldeAtivo === m.id && indiceAtivo === 17 ? "ativo" : ""}`}
              style={{ fontSize: 11, padding: "7px 7px", textAlign: "left" }}
              disabled={processando}
              onClick={() => void escolherMoldeEVestir(m.id)}
              title={m.descricao}
            >
              {m.nome}
            </button>
          ))}
        </div>

        {/* Upload Direto de Roupa PNG (VRoid) ou Estampa */}
        <div
          style={{
            padding: 8,
            borderRadius: 6,
            background: "rgba(255,255,255,0.04)",
            border: "1px dashed rgba(0, 243, 255, 0.3)",
            marginBottom: 10,
          }}
        >
          <input
            type="file"
            ref={uploadInputRef}
            accept="image/png,image/jpeg,image/webp"
            style={{ display: "none" }}
            onChange={aoSubirImagemCustom}
          />
          <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
            <button
              type="button"
              className="studio-btn-secundario"
              style={{ flex: 1, fontSize: 11, padding: "6px 8px" }}
              disabled={processando}
              onClick={() => uploadInputRef.current?.click()}
            >
              📁 {nomeImagemCustom ? `PNG Ativo: ${nomeImagemCustom}` : "Subir Roupa PNG do VRoid / Estampa"}
            </button>
            {imagemCustomB64 && (
              <button
                type="button"
                className="studio-btn-secundario"
                style={{ fontSize: 11, padding: "6px 8px" }}
                onClick={() => {
                  setImagemCustomB64(null)
                  setNomeImagemCustom("")
                }}
              >
                ✕ Remover PNG
              </button>
            )}
          </div>
          <span style={{ display: "block", fontSize: 10, opacity: 0.7, marginTop: 4 }}>
            Suporta camisas/tops transparentes do VRoid (preserva recortes como coração vazado, rendas e decotes).
          </span>
        </div>

        {/* Tecido e Cores (quando não está a usar um PNG próprio, ou para recolorir) */}
        <div style={{ marginBottom: 8 }}>
          <span style={{ fontSize: 11, opacity: 0.85, display: "block", marginBottom: 4 }}>
            Tecido Procedural & Cores:
          </span>
          <select
            className="studio-select-poses"
            style={{ width: "100%", fontSize: 12, marginBottom: 6 }}
            value={tecidoAtivo}
            onChange={(e) => {
              const id = e.target.value
              setTecidoAtivo(id)
              const t = tecidos.find((x) => x.id === id)
              if (t) {
                setCorPrimaria(t.corSugerida)
                setCorSecundaria(t.corSecundaria)
                void gerarEVestirPreview({
                  indice: indiceAtivo === 11 ? 17 : indiceAtivo,
                  presetTecido: id,
                  cor1: t.corSugerida,
                  cor2: t.corSecundaria,
                })
              }
            }}
          >
            {tecidos.map((t) => (
              <option key={t.id} value={t.id}>
                {t.nome}
              </option>
            ))}
          </select>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: moldeAtivo.startsWith("conjunto_") ? "1fr 1fr" : "1fr",
              gap: 8,
            }}
          >
            <label
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                fontSize: 11,
                background: "rgba(255,255,255,0.04)",
                padding: "5px 8px",
                borderRadius: 6,
              }}
            >
              <span>{moldeAtivo.startsWith("conjunto_") ? "Cor de Cima (Top):" : "Cor da Roupa:"}</span>
              <input
                type="color"
                value={corPrimaria}
                onChange={(e) => setCorPrimaria(e.target.value)}
                style={{ width: 28, height: 22, border: "none", background: "transparent", cursor: "pointer" }}
              />
            </label>

            {moldeAtivo.startsWith("conjunto_") && (
              <label
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  fontSize: 11,
                  background: "rgba(255,255,255,0.04)",
                  padding: "5px 8px",
                  borderRadius: 6,
                }}
              >
                <span>Cor de Baixo (Shorts):</span>
                <input
                  type="color"
                  value={corSecundaria}
                  onChange={(e) => setCorSecundaria(e.target.value)}
                  style={{ width: 28, height: 22, border: "none", background: "transparent", cursor: "pointer" }}
                />
              </label>
            )}
          </div>
        </div>

        {/* Sliders de Acabamento */}
        <div className="studio-slider-grupo" style={{ marginBottom: 6 }}>
          <div className="studio-slider-cabecalho">
            <span>Dobras & Sombras do Tecido</span>
            <span>{Math.round(preservarDobras * 100)}%</span>
          </div>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={preservarDobras}
            onChange={(e) => setPreservarDobras(Number(e.target.value))}
          />
        </div>

        <div className="studio-slider-grupo" style={{ marginBottom: 6 }}>
          <div className="studio-slider-cabecalho">
            <span>Brilho</span>
            <span>{brilho.toFixed(2)}x</span>
          </div>
          <input
            type="range"
            min={0.3}
            max={2.2}
            step={0.05}
            value={brilho}
            onChange={(e) => setBrilho(Number(e.target.value))}
          />
        </div>

        <div className="studio-slider-grupo" style={{ marginBottom: 8 }}>
          <div className="studio-slider-cabecalho">
            <span>Opacidade Alpha (Transparência)</span>
            <span>{Math.round(opacidade * 100)}%</span>
          </div>
          <input
            type="range"
            min={0.15}
            max={1.0}
            step={0.05}
            value={opacidade}
            onChange={(e) => setOpacidade(Number(e.target.value))}
          />
        </div>

        <input
          type="text"
          className="studio-input-texto"
          style={{ fontSize: 11, marginBottom: 8 }}
          placeholder="Opcional: gerar estampa por IA gratuita (ex: black gothic lace)..."
          value={promptIa}
          onChange={(e) => setPromptIa(e.target.value)}
        />

        {/* Botões Principais de Vestir e Gravar */}
        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          <button
            type="button"
            className="studio-btn-cristalizar"
            disabled={processando}
            onClick={() =>
              void gerarEVestirPreview({
                indice: indiceAtivo === 11 ? 17 : indiceAtivo,
              })
            }
          >
            {processando ? "⏳ A costurar e vestir na Raven 3D..." : "👗 Atualizar & Vestir Roupa na Raven 3D"}
          </button>

          <div style={{ display: "flex", gap: 6 }}>
            <button
              type="button"
              className="studio-btn-secundario"
              style={{ flex: 1, borderColor: "rgba(34, 197, 94, 0.5)", color: "#86efac" }}
              disabled={injetando || processando}
              onClick={() => void gravarNoFicheiroVrm(false, indiceAtivo === 11 ? 17 : indiceAtivo)}
              title="Injeta a roupa atual definitivamente no ficheiro .vrm"
            >
              {injetando ? "A gravar..." : `💾 Gravar Roupa no .VRM (#${indiceAtivo === 11 ? 17 : indiceAtivo})`}
            </button>

            <button
              type="button"
              className="studio-btn-secundario"
              style={{ fontSize: 11 }}
              disabled={injetando || processando}
              onClick={() => void gravarNoFicheiroVrm(true, indiceAtivo === 11 ? 17 : indiceAtivo)}
              title="Restaura o traje gótico original desta peça no ficheiro .vrm"
            >
              ↺ Restaurar Traje Original
            </button>
          </div>
        </div>
      </div>

      {/* ── BLOCO 3: SELETOR AVANÇADO DE OUTRAS PEÇAS / ÍNDICE CONFIGURÁVEL (0..N-1) ── */}
      <div>
        <button
          type="button"
          className="studio-btn-secundario"
          style={{ width: "100%", fontSize: 11, padding: "5px 8px" }}
          onClick={() => setMostrarAvancadoIdx((v) => !v)}
        >
          {mostrarAvancadoIdx ? "▾ Ocultar Outras Peças / Índice Técnico VRM" : "▸ Editar Outras Peças (Botas #16, Argolas #13, Índice 0..23)"}
        </button>

        {mostrarAvancadoIdx && (
          <div style={{ marginTop: 8, padding: 8, background: "rgba(255,255,255,0.03)", borderRadius: 6 }}>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6, marginBottom: 8 }}>
              {[
                { idx: 17, rotulo: "👗 Roupa Principal (#17)" },
                { idx: 13, rotulo: "⛓️ Argolas / Íntimo (#13)" },
                { idx: 16, rotulo: "👢 Botas / Calçado (#16)" },
                { idx: 11, rotulo: "🧍‍♀️ Pele do Corpo (#11)" },
              ].map((item) => (
                <button
                  key={item.idx}
                  type="button"
                  className={`studio-seletor-lado-btn ${indiceAtivo === item.idx ? "ativo" : ""}`}
                  style={{ fontSize: 11, padding: "6px 6px" }}
                  onClick={() => void aoSelecionarIndice(item.idx)}
                >
                  {item.rotulo}
                </button>
              ))}
            </div>

            <div className="studio-controle-linha" style={{ gap: 6 }}>
              <span style={{ fontSize: 11, opacity: 0.8 }}>Índice VRM (0..{Math.max(0, imagens.length - 1)}):</span>
              <select
                className="studio-select-poses"
                style={{ flex: 1, fontSize: 11 }}
                value={indiceAtivo}
                disabled={carregando}
                onChange={(e) => void aoSelecionarIndice(Number(e.target.value))}
              >
                {imagens.map((img) => (
                  <option key={img.imageIndex} value={img.imageIndex}>
                    {img.rotulo} ({(img.byteLength / 1024).toFixed(0)} KB)
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}
      </div>

      {feedback && (
        <div
          className={feedback.tipo === "ok" ? "studio-alerta-sucesso" : "studio-alerta-erro"}
          style={{ fontSize: 11 }}
        >
          {feedback.texto}
        </div>
      )}

      {/* ── BLOCO 4: INSPEÇÃO DO MAPA UV 2D (COM FUNDO TRANSPARENTE RGBA) ── */}
      {urlPreview2D && (
        <div>
          <div
            className="studio-painel-secao-titulo"
            style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}
          >
            <span>Mapa UV 2D Ativo (RGBA 2048×2048)</span>
            <a
              href={urlPreview2D}
              download={`raven_tex_${indiceAtivo}.png`}
              style={{ fontSize: 11, color: "#00f3ff", textDecoration: "none" }}
            >
              📥 Baixar PNG
            </a>
          </div>
          <div
            style={{
              width: "100%",
              aspectRatio: "1 / 1",
              borderRadius: 8,
              overflow: "hidden",
              border: "1px solid rgba(255,255,255,0.12)",
              backgroundImage:
                "linear-gradient(45deg, #181a24 25%, transparent 25%), linear-gradient(-45deg, #181a24 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #181a24 75%), linear-gradient(-45deg, transparent 75%, #181a24 75%)",
              backgroundSize: "16px 16px",
              backgroundPosition: "0 0, 0 8px, 8px -8px, -8px 0",
              backgroundColor: "#0e1017",
            }}
          >
            <img
              src={urlPreview2D}
              alt="Preview UV RGBA"
              style={{ width: "100%", height: "100%", objectFit: "contain", display: "block" }}
            />
          </div>
        </div>
      )}
    </div>
  )
}
