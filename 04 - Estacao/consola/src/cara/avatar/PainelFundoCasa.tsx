// ───────────────────────────────────────────────────────────────────────────
//  PAINEL CENÁRIO & FUNDO DA CASA — Visor da Consola & Pose Studio
//
//  Interface dedicada para gerir o cenário cinematográfico da Casa da Raven:
//  - Modo Ciclo 24h (Hora da Casa) / Cenário Fixo / Só Gradiente (Vazio)
//  - As 4 atmosferas canónicas: Amanhecer, Dia, Noite, Madrugada
//  - Ensaio imediato de qualquer atmosfera no viewport 3D e no visor
//  - Upload de novas fotografias / cenários (PNG, JPG, WebP) via Hub
//  - Acompanhamento de câmara com parallax suave (Close, Torso, Inteiro)
//  - Controlo de véu de fusão (opacidade)
// ───────────────────────────────────────────────────────────────────────────

import { useState, useEffect, useCallback, useRef, type ChangeEvent } from "react"
import {
  useHoraDaCasa,
  useConfigFundoCasa,
  PRESETS_HORA,
  type NomeHoraCasa,
  type ModoFundoCasa,
  CONFIG_FUNDO_PADRAO,
} from "../hora"

export function PainelFundoCasa() {
  const casa = useHoraDaCasa()
  const [configFundo, setConfigFundo] = useConfigFundoCasa()
  const [fundosServidor, setFundosServidor] = useState<
    Array<{ nome: string; arquivo: string; hora: string; url: string }>
  >([])
  const [processando, setProcessando] = useState<boolean>(false)
  const [feedback, setFeedback] = useState<{ tipo: "ok" | "erro"; texto: string } | null>(null)
  const [horaAlvoUpload, setHoraAlvoUpload] = useState<NomeHoraCasa | "galeria">("galeria")
  const uploadFundoInputRef = useRef<HTMLInputElement>(null)

  const carregarFundos = useCallback(async () => {
    try {
      const res = await fetch("/api/vrm/fundos")
      if (res.ok) {
        const dados = await res.json()
        if (Array.isArray(dados.fundos)) setFundosServidor(dados.fundos)
      }
    } catch {
      /* silêncio */
    }
  }, [])

  useEffect(() => {
    void carregarFundos()
  }, [carregarFundos])

  const aoSubirImagemFundo = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = async () => {
      const b64 = reader.result as string
      try {
        setProcessando(true)
        const res = await fetch("/api/vrm/fundos", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            nome: file.name.replace(/\.[^/.]+$/, ""),
            imagemB64: b64,
            alvoHora: horaAlvoUpload !== "galeria" ? horaAlvoUpload : null,
          }),
        })
        const resDados = await res.json()
        if (resDados.ok) {
          setFeedback({ tipo: "ok", texto: `Imagem de fundo "${file.name}" instalada com sucesso!` })
          await carregarFundos()
          if (horaAlvoUpload !== "galeria") {
            setConfigFundo({
              ...configFundo,
              imagensPorHora: {
                ...configFundo.imagensPorHora,
                [horaAlvoUpload]: resDados.url,
              },
            })
          } else {
            setConfigFundo({
              ...configFundo,
              modo: "fixo",
              imagemFixa: resDados.url,
            })
          }
        } else {
          setFeedback({ tipo: "erro", texto: resDados.error || "Erro ao salvar imagem de fundo." })
        }
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : String(err)
        setFeedback({ tipo: "erro", texto: `Falha no upload do fundo: ${msg}` })
      } finally {
        setProcessando(false)
        if (uploadFundoInputRef.current) uploadFundoInputRef.current.value = ""
      }
    }
    reader.readAsDataURL(file)
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
      {/* ── 1. CABEÇALHO & IDENTIDADE DA CASA ─────────────────────────────── */}
      <div
        className="studio-painel-secao"
        style={{
          border: "1px solid rgba(138, 127, 208, 0.32)",
          background: "rgba(20, 24, 36, 0.6)",
          borderRadius: 8,
          padding: 12,
        }}
      >
        <div
          className="studio-painel-secao-titulo"
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: 8,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <span style={{ fontSize: 13, fontWeight: 700, color: "#f3f4f6" }}>
              🖼️ Cenário & Fundo da Casa
            </span>
            <span
              style={{
                fontSize: 10,
                background: "rgba(138, 127, 208, 0.25)",
                color: "#c4b5fd",
                padding: "2px 8px",
                borderRadius: 4,
                fontWeight: 600,
              }}
            >
              {configFundo.modo === "hora"
                ? configFundo.horaForcada
                  ? `Ensaio: ${configFundo.horaForcada}`
                  : casa.rotulo
                : configFundo.modo === "fixo"
                  ? "Cenário Fixo"
                  : "Só Gradiente"}
            </span>
          </div>

          <button
            type="button"
            className="studio-btn-secundario"
            style={{ fontSize: 11, padding: "3px 8px" }}
            onClick={() => {
              setConfigFundo({ ...CONFIG_FUNDO_PADRAO })
              setFeedback({ tipo: "ok", texto: "Cenários restaurados para o padrão de fábrica!" })
            }}
            title="Restaura os fundos originais das 4 horas do dia"
          >
            ↺ Padrão
          </button>
        </div>

        <p style={{ fontSize: 11, color: "#9ca3af", margin: "0 0 12px 0", lineHeight: 1.45 }}>
          O cenário da Consola e do Pose Studio vive atrás da Raven. Ele sincroniza automaticamente
          com o relógio de 24 horas, acompanha a câmara com efeito parallax suave e aceita o envio
          de imagens suas sem sair do estúdio.
        </p>

        {/* ── 2. SELETOR DE MODO ───────────────────────────────────────────── */}
        <div style={{ display: "flex", gap: 6, marginBottom: 12 }}>
          {[
            { id: "hora", rotulo: "🕒 Ciclo 24h (Hora da Casa)" },
            { id: "fixo", rotulo: "📌 Cenário Fixo" },
            { id: "gradiente", rotulo: "🌑 Só Gradiente" },
          ].map((m) => (
            <button
              key={m.id}
              type="button"
              className={`studio-seletor-lado-btn ${configFundo.modo === m.id ? "ativo" : ""}`}
              style={{ flex: 1, fontSize: 11, padding: "8px 6px", fontWeight: 600 }}
              onClick={() => setConfigFundo({ ...configFundo, modo: m.id as ModoFundoCasa })}
            >
              {m.rotulo}
            </button>
          ))}
        </div>

        {/* ── 3. AS 4 ATMOSFERAS DA CASA ──────────────────────────────────── */}
        <div style={{ marginBottom: 12 }}>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: 8,
            }}
          >
            <span style={{ fontSize: 11, fontWeight: 700, color: "#e2e8f0" }}>
              As 4 Atmosferas da Casa:
            </span>
            {configFundo.horaForcada && (
              <button
                type="button"
                style={{
                  fontSize: 10,
                  background: "transparent",
                  border: "none",
                  color: "#00f3ff",
                  cursor: "pointer",
                  textDecoration: "underline",
                  padding: 0,
                }}
                onClick={() => setConfigFundo({ ...configFundo, horaForcada: null })}
              >
                Voltar ao relógio real ({casa.nome})
              </button>
            )}
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
            {(["amanhecer", "dia", "noite", "madrugada"] as NomeHoraCasa[]).map((hNome) => {
              const hInfo = PRESETS_HORA[hNome]
              const urlImg = configFundo.imagensPorHora?.[hNome] || hInfo.imagem
              const ehAtivaNoRelogio = casa.nome === hNome && !configFundo.horaForcada
              const ehForcada = configFundo.horaForcada === hNome
              const ehAtivaAgora = ehForcada || (ehAtivaNoRelogio && configFundo.modo === "hora")

              return (
                <div
                  key={hNome}
                  style={{
                    position: "relative",
                    borderRadius: 6,
                    overflow: "hidden",
                    border: ehAtivaAgora
                      ? "2px solid #00f3ff"
                      : "1px solid rgba(255,255,255,0.12)",
                    background: "#0c0d13",
                    display: "flex",
                    flexDirection: "column",
                    boxShadow: ehAtivaAgora ? "0 0 10px rgba(0,243,255,0.25)" : "none",
                  }}
                >
                  <div
                    style={{
                      height: 64,
                      width: "100%",
                      backgroundImage: `url("${urlImg}")`,
                      backgroundSize: "cover",
                      backgroundPosition: "50% 30%",
                      position: "relative",
                      cursor: "pointer",
                    }}
                    onClick={() => {
                      if (configFundo.modo === "fixo") {
                        setConfigFundo({ ...configFundo, imagemFixa: urlImg })
                      } else {
                        setConfigFundo({
                          ...configFundo,
                          horaForcada: configFundo.horaForcada === hNome ? null : hNome,
                        })
                      }
                    }}
                    title={`Clique para ensaiar a atmosfera de ${hInfo.rotulo}`}
                  >
                    <div
                      style={{
                        position: "absolute",
                        inset: 0,
                        background:
                          "linear-gradient(180deg, transparent 35%, rgba(0,0,0,0.85) 100%)",
                      }}
                    />
                    <span
                      style={{
                        position: "absolute",
                        bottom: 4,
                        left: 6,
                        fontSize: 10,
                        fontWeight: 700,
                        color: "#fff",
                        textShadow: "0 1px 3px rgba(0,0,0,0.9)",
                      }}
                    >
                      {hInfo.rotulo.split(" ")[0]} {hInfo.nome.toUpperCase()}
                    </span>
                    {ehAtivaAgora && (
                      <span
                        style={{
                          position: "absolute",
                          top: 4,
                          right: 4,
                          fontSize: 9,
                          background: "#00f3ff",
                          color: "#000",
                          fontWeight: 700,
                          padding: "1px 5px",
                          borderRadius: 3,
                        }}
                      >
                        {ehForcada ? "ENSAIO" : "VIVA"}
                      </span>
                    )}
                  </div>

                  <div
                    style={{
                      display: "flex",
                      padding: "5px 8px",
                      justifyContent: "space-between",
                      alignItems: "center",
                      background: "rgba(0,0,0,0.45)",
                    }}
                  >
                    <button
                      type="button"
                      style={{
                        fontSize: 10,
                        background: "transparent",
                        border: "none",
                        color: "#9ca3af",
                        cursor: "pointer",
                        padding: 0,
                      }}
                      onClick={() => {
                        setHoraAlvoUpload(hNome)
                        uploadFundoInputRef.current?.click()
                      }}
                      title={`Subir imagem personalizada para o horário de ${hNome}`}
                    >
                      📤 Trocar Imagem
                    </button>

                    {configFundo.modo === "fixo" && (
                      <button
                        type="button"
                        style={{
                          fontSize: 10,
                          background:
                            configFundo.imagemFixa === urlImg
                              ? "rgba(0,243,255,0.2)"
                              : "transparent",
                          border: "none",
                          color: configFundo.imagemFixa === urlImg ? "#00f3ff" : "#9ca3af",
                          cursor: "pointer",
                          padding: "1px 5px",
                          borderRadius: 3,
                          fontWeight: 600,
                        }}
                        onClick={() => setConfigFundo({ ...configFundo, imagemFixa: urlImg })}
                      >
                        {configFundo.imagemFixa === urlImg ? "✓ Fixa" : "Fixar"}
                      </button>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* ── 4. PARALLAX & VÉU DE OPACIDADE ──────────────────────────────── */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: 8,
            marginBottom: 12,
            background: "rgba(255,255,255,0.03)",
            padding: 10,
            borderRadius: 6,
          }}
        >
          <div className="studio-slider-grupo" style={{ marginBottom: 0 }}>
            <div className="studio-slider-cabecalho">
              <span>Véu de Fusão (Opacidade do Fundo)</span>
              <span>{Math.round((configFundo.opacidade ?? 0.48) * 100)}%</span>
            </div>
            <input
              type="range"
              min={0.15}
              max={0.95}
              step={0.05}
              value={configFundo.opacidade ?? 0.48}
              onChange={(e) =>
                setConfigFundo({ ...configFundo, opacidade: Number(e.target.value) })
              }
            />
          </div>

          <label
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              fontSize: 11,
              cursor: "pointer",
              color: "#d1d5db",
            }}
          >
            <input
              type="checkbox"
              checked={configFundo.parallaxCamera}
              onChange={(e) =>
                setConfigFundo({ ...configFundo, parallaxCamera: e.target.checked })
              }
              style={{ accentColor: "#00f3ff", width: 14, height: 14 }}
            />
            <span>Acompanhar Câmara com Parallax Suave (Close 🔍 / Torso 🧍 / Inteiro 📐)</span>
          </label>
        </div>

        {/* ── 5. GALERIA DE CENÁRIOS PERSONALIZADOS ───────────────────────── */}
        {fundosServidor.filter((f) => f.hora === "galeria").length > 0 && (
          <div style={{ marginBottom: 12 }}>
            <span
              style={{
                fontSize: 11,
                fontWeight: 700,
                color: "#e2e8f0",
                display: "block",
                marginBottom: 6,
              }}
            >
              Cenários Extras Enviados:
            </span>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 6 }}>
              {fundosServidor
                .filter((f) => f.hora === "galeria")
                .map((f) => (
                  <div
                    key={f.arquivo}
                    style={{
                      height: 54,
                      borderRadius: 4,
                      backgroundImage: `url("${f.url}")`,
                      backgroundSize: "cover",
                      backgroundPosition: "center",
                      border:
                        configFundo.imagemFixa === f.url
                          ? "2px solid #00f3ff"
                          : "1px solid rgba(255,255,255,0.15)",
                      cursor: "pointer",
                      position: "relative",
                    }}
                    onClick={() =>
                      setConfigFundo({ ...configFundo, modo: "fixo", imagemFixa: f.url })
                    }
                    title={`Usar "${f.nome}" como cenário fixo`}
                  >
                    <span
                      style={{
                        position: "absolute",
                        bottom: 2,
                        left: 4,
                        fontSize: 9,
                        color: "#fff",
                        textShadow: "0 1px 2px #000",
                        fontWeight: 600,
                      }}
                    >
                      {f.nome}
                    </span>
                  </div>
                ))}
            </div>
          </div>
        )}

        {/* Input Oculto de Upload e Botão Geral */}
        <input
          ref={uploadFundoInputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          style={{ display: "none" }}
          onChange={(e) => void aoSubirImagemFundo(e)}
        />

        <button
          type="button"
          className="studio-btn-secundario"
          style={{
            width: "100%",
            fontSize: 11,
            padding: "8px 10px",
            borderColor: "rgba(0, 243, 255, 0.45)",
            color: "#00f3ff",
            fontWeight: 600,
          }}
          disabled={processando}
          onClick={() => {
            setHoraAlvoUpload("galeria")
            uploadFundoInputRef.current?.click()
          }}
          title="Fazer upload de um arquivo PNG/JPG/WebP para a galeria de cenários"
        >
          {processando ? "⏳ A carregar imagem..." : "📤 Subir Nova Imagem de Fundo (PNG / JPG / WebP)"}
        </button>
      </div>

      {feedback && (
        <div
          className={feedback.tipo === "ok" ? "studio-alerta-sucesso" : "studio-alerta-erro"}
          style={{ fontSize: 11 }}
        >
          {feedback.texto}
        </div>
      )}
    </div>
  )
}
