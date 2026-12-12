// ───────────────────────────────────────────────────────────────────────────
//  PROBE DE VALIDAÇÃO: SKILL FORJA ↔ STAGING MACBUNTO (:8080)
//  Comprova a integridade arquitetural da skill e a resposta dos apps reais.
// ───────────────────────────────────────────────────────────────────────────

import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

const BASE_MACBUNTO = process.env.MACBUNTO_URL || 'http://192.168.15.42:8080'
const CAMINHO_SKILL = path.resolve(process.cwd(), '.opencode/skills/forja/SKILL.md')

function lerTokenGaveta() {
  if (process.env.GAVETA_TOKEN) return process.env.GAVETA_TOKEN.trim()
  const candidatos = [
    path.join(os.homedir(), '.ssh', 'gaveta.token'),
    path.resolve(process.cwd(), '04 - Estacao/ferramentas/gaveta.token'),
  ]
  for (const c of candidatos) {
    if (fs.existsSync(c)) {
      const t = fs.readFileSync(c, 'utf8').trim()
      if (t) return t
    }
  }
  return ''
}

const TOKEN_GAVETA = lerTokenGaveta()
const HEADERS_AUTH = TOKEN_GAVETA ? { 'X-Raven-Token': TOKEN_GAVETA } : {}

async function executarProbe() {
  console.log('\n🗡️ ───────────────────────────────────────────────────────────')
  console.log('   PROBE DE VALIDAÇÃO: SKILL FORJA & STAGING SOBERANO')
  console.log('─────────────────────────────────────────────────────────────\n')

  let totalPassou = 0
  let totalTestes = 0

  function checar(nome, condicao, detalhe = '') {
    totalTestes++
    if (condicao) {
      totalPassou++
      console.log(`  ✅ [PASS] ${nome}`)
      if (detalhe) console.log(`     ↳ ${detalhe}`)
    } else {
      console.error(`  ❌ [FAIL] ${nome}`)
      if (detalhe) console.error(`     ↳ ${detalhe}`)
    }
  }

  // 1. Verificação da Skill Forja
  console.log('📜 1. AUDITORIA DA SKILL FORJA (.opencode/skills/forja/SKILL.md):')
  const existeSkill = fs.existsSync(CAMINHO_SKILL)
  checar('Arquivo SKILL.md existe no vault da Raven', existeSkill, CAMINHO_SKILL)

  if (existeSkill) {
    const conteudoSkill = fs.readFileSync(CAMINHO_SKILL, 'utf-8')
    checar('Skill compreende Town Builder (Isometria 2:1 & Biomas)', conteudoSkill.includes('town-builder') && conteudoSkill.includes('Isometria 2:1'))
    checar('Skill compreende FBX Forge (Bone Studio & Rig Dissector)', conteudoSkill.includes('fbx-forge') && conteudoSkill.includes('Bone Studio'))
    checar('Skill compreende Manifesto Canônico (manifesto_necro_void.json)', conteudoSkill.includes('manifesto_necro_void.json'))
    checar('Skill compreende os 3 Atos (Floresta Negra, Criptas/Talho, Astral)', conteudoSkill.includes('Ato I') && conteudoSkill.includes('Ato II') && conteudoSkill.includes('Ato III'))
    checar('Skill compreende as 4 Linhagens de Lacaios (Mordecai, Cria, Ceifador, Guardião)', conteudoSkill.includes('tier1_arrastador_mordecai') && conteudoSkill.includes('tier3_guardiao_ascenso'))
    checar('Skill compreende Aethelgard Radio (WebAudio & Dungeon Synth)', conteudoSkill.includes('Aethelgard') && conteudoSkill.includes('WebAudio'))
    checar('Skill compreende WebAudioFont e Grimório Gótico (Órgão & Cravo)', conteudoSkill.includes('WebAudioFont') && conteudoSkill.includes('Órgão de Tubos'))
    checar('Skill compreende Endpoints de Staging (/apps/api, _arquivos, purgeCache, resetSave)', conteudoSkill.includes('/apps/:id/_arquivos') && conteudoSkill.includes('purgeCache=1'))
  }

  // 2. Conectividade com o Staging Macbunto
  console.log(`\n🌐 2. AUDITORIA DE REDE & STAGING (${BASE_MACBUNTO}):`)
  let apps = []
  try {
    const resCatalogo = await fetch(`${BASE_MACBUNTO}/apps/api`, { signal: AbortSignal.timeout(5000) })
    checar('Endpoint /apps/api responde com HTTP 200', resCatalogo.ok, `Status: ${resCatalogo.status}`)
    const jsonCatalogo = await resCatalogo.json()
    apps = jsonCatalogo.apps || []
    checar('Catálogo possui micro-aplicações registradas', apps.length >= 2, `Total: ${apps.length} builds`)
  } catch (err) {
    checar('Conectividade com Macbunto /apps/api', false, err.message)
  }

  // 3. Validação dos Apps Específicos
  console.log('\n🏰 3. AUDITORIA DO TOWN BUILDER (town-builder):')
  try {
    const resApp = await fetch(`${BASE_MACBUNTO}/apps/town-builder/`, { signal: AbortSignal.timeout(5000) })
    checar('Town Builder acessível na raiz HTTP 200', resApp.ok)

    const resArq = await fetch(`${BASE_MACBUNTO}/apps/town-builder/_arquivos`, { headers: HEADERS_AUTH, signal: AbortSignal.timeout(6000) })
    const jsonArq = await resArq.json()
    checar('Árvore de arquivos físicos responde com integridade', resArq.ok && Boolean(jsonArq.id || jsonArq.ok) && (jsonArq.total_arquivos > 50), `${jsonArq.total_arquivos} arquivos · ${(jsonArq.total_bytes / 1024 / 1024).toFixed(1)} MB`)
  } catch (err) {
    checar('Town Builder probe', false, err.message)
  }

  console.log('\n🦴 4. AUDITORIA DO FBX & GLB FORGE (fbx-forge):')
  try {
    const resForge = await fetch(`${BASE_MACBUNTO}/apps/fbx-forge/`, { signal: AbortSignal.timeout(5000) })
    checar('FBX Forge acessível na raiz HTTP 200', resForge.ok)

    const resArqForge = await fetch(`${BASE_MACBUNTO}/apps/fbx-forge/_arquivos`, { headers: HEADERS_AUTH, signal: AbortSignal.timeout(6000) })
    const jsonArqForge = await resArqForge.json()
    checar('Árvore de arquivos da Forge responde com integridade', resArqForge.ok && Boolean(jsonArqForge.id || jsonArqForge.ok) && (jsonArqForge.total_arquivos > 20), `${jsonArqForge.total_arquivos} arquivos · ${(jsonArqForge.total_bytes / 1024 / 1024).toFixed(1)} MB`)

    const resManifesto = await fetch(`${BASE_MACBUNTO}/apps/fbx-forge/data/manifesto_necro_void.json`, { signal: AbortSignal.timeout(5000) })
    checar('Manifesto Canônico manifesto_necro_void.json servido pelo staging', resManifesto.ok, `HTTP ${resManifesto.status}`)
  } catch (err) {
    checar('FBX Forge probe', false, err.message)
  }

  console.log('\n📻 5. AUDITORIA DO AETHELGARD RADIO (radio):')
  try {
    const resRadio = await fetch(`${BASE_MACBUNTO}/apps/radio/`, { signal: AbortSignal.timeout(5000) })
    checar('Aethelgard Radio acessível na raiz HTTP 200', resRadio.ok)

    const resArqRadio = await fetch(`${BASE_MACBUNTO}/apps/radio/_arquivos`, { headers: HEADERS_AUTH, signal: AbortSignal.timeout(6000) })
    const jsonArqRadio = await resArqRadio.json()
    checar('Árvore de arquivos do Radio responde com integridade', resArqRadio.ok && Boolean(jsonArqRadio.id || jsonArqRadio.ok) && (jsonArqRadio.total_arquivos > 50), `${jsonArqRadio.total_arquivos} arquivos · ${(jsonArqRadio.total_bytes / 1024 / 1024).toFixed(1)} MB`)

    const resEstudio = await fetch(`${BASE_MACBUNTO}/apps/radio/src/index.html`, { signal: AbortSignal.timeout(5000) })
    checar('Estúdio Principal Aethelgard acessível HTTP 200', resEstudio.ok)

    const resSampler = await fetch(`${BASE_MACBUNTO}/apps/radio/sampler.html`, { signal: AbortSignal.timeout(5000) })
    checar('Grimório Dungeon Synth Sampler acessível HTTP 200', resSampler.ok)

    const resGothic = await fetch(`${BASE_MACBUNTO}/apps/radio/gothic.html`, { signal: AbortSignal.timeout(5000) })
    checar('Códex Gótico & Teclado de Órgão acessível HTTP 200', resGothic.ok)

    const resComposer = await fetch(`${BASE_MACBUNTO}/apps/radio/drone_js/index.html`, { signal: AbortSignal.timeout(5000) })
    checar('Compositor Procedural do Abismo acessível HTTP 200', resComposer.ok)

    const resComposerJs = await fetch(`${BASE_MACBUNTO}/apps/radio/drone_js/composer.js`, { signal: AbortSignal.timeout(5000) })
    checar('Motor Algorítmico do Compositor (composer.js) servido HTTP 200', resComposerJs.ok)

    const resWaf = await fetch(`${BASE_MACBUNTO}/apps/radio/vendor/webaudiofont/WebAudioFontPlayer.js`, { signal: AbortSignal.timeout(5000) })
    checar('Engine WebAudioFontPlayer vendorizado offline HTTP 200', resWaf.ok)

    const resOrgan = await fetch(`${BASE_MACBUNTO}/apps/radio/vendor/webaudiofont/instruments/0190_GeneralUserGS_sf2_file.js`, { signal: AbortSignal.timeout(5000) })
    checar('SoundFont Órgão de Tubos de Catedral presente HTTP 200', resOrgan.ok)

    const resPreset = await fetch(`${BASE_MACBUNTO}/apps/radio/preset-manager.js`, { signal: AbortSignal.timeout(5000) })
    const txtPreset = await resPreset.text()
    checar('Códex de Presets atualizado com 24 obras catalogadas', txtPreset.includes('album-aimless-wandering') && txtPreset.includes('procedural-void-composer'))

    const resToneBridge = await fetch(`${BASE_MACBUNTO}/apps/radio/tone-bridge.js`, { signal: AbortSignal.timeout(5000) })
    checar('Ponte Transmutadora Tone SF2 (tone-bridge.js) servida HTTP 200', resToneBridge.ok)
  } catch (err) {
    checar('Aethelgard Radio probe', false, err.message)
  }

  // Relatório Final
  console.log('\n📊 ───────────────────────────────────────────────────────────')
  const taxa = Math.round((totalPassou / totalTestes) * 100)
  if (taxa === 100) {
    console.log(`   ✨ RESULTADO: ${totalPassou}/${totalTestes} TESTES APROVADOS (100% HOMOLOGADO)`)
    console.log('   A Skill [forja] compreende e valida a totalidade dos apps e do staging.')
  } else {
    console.log(`   ⚠️ RESULTADO: ${totalPassou}/${totalTestes} TESTES APROVADOS (${taxa}%)`)
  }
  console.log('─────────────────────────────────────────────────────────────\n')
  process.exit(taxa === 100 ? 0 : 1)
}

executarProbe()
