// Testes do repouso do rig (o bug da T-pose).
//   node --test src/cara/avatar/clipes.test.ts   (ou: npm run test)
//
// O que se prova aqui: o repouso é ABSOLUTO. Aplicá-lo duas, três, dez vezes
// tem de dar sempre o mesmo — nunca a soma. Quando era multiplicativo, cada
// remontagem do componente rodava os braços outra vez e o corpo voltava à
// T-pose (ou ficava com os braços no ar).
import { test } from "node:test"
import assert from "node:assert/strict"
import * as THREE from "three"
import { ANIM_PARA_CLIPE, CLIPES, GESTOS, OSSOS_VIVOS, REPOUSO, clipParaAnim, criarClipDoGesto, reposeInicial, reporRepouso } from "./clipes.ts"

function rigFalso() {
  const ossos: Record<string, THREE.Object3D> = {}
  for (const nome of OSSOS_VIVOS) ossos[nome] = new THREE.Object3D()
  return {
    ossos,
    humanoid: {
      getNormalizedBoneNode: (nome: string) => ossos[nome] ?? null,
    },
  }
}

const Q_UM = new THREE.Quaternion()

test("o repouso dos braços desce-os da T-pose (não é identidade)", () => {
  const mapa = reposeInicial()
  for (const osso of ["leftUpperArm", "rightUpperArm", "leftLowerArm", "rightLowerArm"]) {
    const rot = mapa.get(osso)
    assert.ok(rot, `${osso} tem de estar no repouso`)
    assert.ok(rot.angleTo(Q_UM) > 0.05, `${osso} não pode ficar em T-pose`)
  }
})

test("os sinais dos braços são opostos (esquerdo em Z negativo, direito em Z positivo)", () => {
  assert.ok(REPOUSO.leftUpperArm[2] < 0)
  assert.ok(REPOUSO.rightUpperArm[2] > 0)
  assert.ok(Math.abs(REPOUSO.leftUpperArm[2] + REPOUSO.rightUpperArm[2]) < 1e-9)
})

test("o repouso aponta os braços PARA BAIXO (não deixa A-pose nem T-pose)", () => {
  // A direcção de repouso medida no ficheiro é horizontal: +X à esquerda, −X à
  // direita. Depois do repouso tem de apontar para baixo, com ~10° de abertura
  // (o suficiente para a mão passar a coxa). Com 74,5° o braço ficava 15,5°
  // abaixo da horizontal — a A-pose que se via.
  const casos = [
    { osso: "leftUpperArm", dir: new THREE.Vector3(1, 0, 0), lado: 1 },
    { osso: "rightUpperArm", dir: new THREE.Vector3(-1, 0, 0), lado: -1 },
  ]
  for (const c of casos) {
    const rot = REPOUSO[c.osso]
    const dir = c.dir.clone().applyQuaternion(new THREE.Quaternion(rot[0], rot[1], rot[2], rot[3]))
    assert.ok(dir.y < -0.97, `${c.osso}: o braço tem de apontar para baixo (y=${dir.y.toFixed(3)})`)
    assert.ok(
      Math.abs(dir.x) > 0.12 && Math.abs(dir.x) < 0.22,
      `${c.osso}: ~10° de abertura (x=${dir.x.toFixed(3)})`,
    )
    const grausForaDaVertical = THREE.MathUtils.radToDeg(Math.acos(-dir.y))
    assert.ok(
      grausForaDaVertical > 6 && grausForaDaVertical < 14,
      `${c.osso}: ${grausForaDaVertical.toFixed(1)}° fora da vertical`,
    )
    // A abertura é sempre para FORA (nunca a cruzar o corpo).
    assert.ok(dir.x * c.lado >= 0, `${c.osso}: não pode cruzar a linha do corpo`)
  }
})

test("aplicar o repouso N vezes dá o mesmo que aplicar uma", () => {
  const rig = rigFalso()
  const mapa = reposeInicial()
  for (const osso of OSSOS_VIVOS) reporRepouso(rig, osso, mapa)
  const uma = new THREE.Quaternion().copy(rig.ossos.leftUpperArm.quaternion)

  // Simula remontagens: o rig fica sujo e o repouso é reaplicado.
  for (let i = 0; i < 5; i++) {
    rig.ossos.leftUpperArm.quaternion.setFromEuler(new THREE.Euler(0.3, 0.2, 0.9))
    for (const osso of OSSOS_VIVOS) reporRepouso(rig, osso, mapa)
  }

  assert.ok(
    rig.ossos.leftUpperArm.quaternion.angleTo(uma) < 1e-6,
    "o repouso a repetir nunca pode acumular",
  )
  assert.ok(rig.ossos.leftUpperArm.quaternion.angleTo(Q_UM) > 0.05, "e continua fora da T-pose")
})

test("ossos fora do mapa ficam em identidade", () => {
  const rig = rigFalso()
  const mapa = reposeInicial()
  rig.ossos.chest.quaternion.setFromEuler(new THREE.Euler(0.4, 0.1, 0.2))
  reporRepouso(rig, "chest", mapa)
  assert.ok(rig.ossos.chest.quaternion.angleTo(Q_UM) < 1e-9)
})

test("um osso que o corpo não tem é ignorado (sem rebentar)", () => {
  const mapa = reposeInicial()
  const vazio = { humanoid: { getNormalizedBoneNode: () => null } }
  assert.doesNotThrow(() => reporRepouso(vazio, "leftUpperArm", mapa))
})

test("o catálogo é coerente (nenhuma tag aponta para o vazio)", () => {
  for (const [chave, clip] of Object.entries(CLIPES)) {
    assert.equal(clip.anim, chave, `${chave}: a chave e o anim têm de coincidir`)
    assert.ok(clip.fonte === "gerado" || clip.fonte === "vrma", `${chave}: fonte inválida`)
    if (clip.fonte === "gerado") {
      assert.ok((clip.duracao ?? 0) > 0, `${chave}: um clip gerado precisa de duração`)
    } else {
      assert.ok(clip.url && clip.url.endsWith(".vrma"), `${chave}: um clip vrma precisa de url .vrma`)
    }
  }
  for (const [tag, chave] of Object.entries(ANIM_PARA_CLIPE)) {
    assert.ok(CLIPES[chave], `a tag "${tag}" aponta para "${chave}", que não existe no catálogo`)
  }
})

test("a tag resolve sem distinguir maiúsculas nem espaços", () => {
  assert.equal(clipParaAnim("  OLHAR ")?.anim, "olhar")
  assert.equal(clipParaAnim("Olhar")?.anim, "olhar")
  assert.equal(clipParaAnim("nao-existe"), null)
  assert.equal(clipParaAnim(""), null)
})

test("a tabela de gestos e o catálogo dizem a mesma duração", () => {
  for (const [nome, gesto] of Object.entries(GESTOS)) {
    const clip = CLIPES[nome]
    assert.ok(clip, `${nome}: o gesto não está no catálogo`)
    assert.equal(clip.duracao, gesto.duracao, `${nome}: duração divergente`)
  }
})

test("o olhar vira a cabeça e volta (tabela procedural)", () => {
  const no = new THREE.Object3D()
  no.name = "Normalized_head"
  const vrmFalso = { humanoid: { getNormalizedBoneNode: () => no } }
  const clip = criarClipDoGesto(vrmFalso as never, "olhar", GESTOS.olhar, reposeInicial())
  assert.ok(clip, "o olhar tem de gerar clip")
  assert.equal(clip.duration, 3)
  assert.equal(clip.tracks.length, 1, "só a cabeça")
})
