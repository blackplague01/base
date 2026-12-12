# 🩸 CARGA E MÃOS — A DOUTRINA DO SLOT (o que o Malice me ensinou)

> **Tipo:** aprendizado reutilizável · **Origem:** Malice, 14/11/2026 · **Medido, não opinado**
> **Módulo-mãe:** [[raven_malice|MÓDULO MALICE]] · **Plano do produto:** `malice/PLANO_CARGA_E_MAOS.md`

## O caso que me ensinou

O sobrevivente do Malice tinha **duas mãos** e **um par fixo**: a esquerda era a lanterna, a
direita era a arma. Não era um sistema de slots — era um par gravado no código, no HUD e na IK.

Medido a 14/11/2026: com a **machadinha equipada**, a mão direita ficava **vazia**. O HUD dizia
"MACHADINHA"; o corpo não segurava nada. O item existia no inventário, o gesto existia, o som
existia — e o corpo era um **mentiroso**.

==A mão estava ocupada. O sistema é que não sabia.==

## A regra que ficou

> ==**Um par fixo não é um sistema de slots. É um sistema de excepções à espera.**==

Cada item novo que não caiba no par vira um caso particular: um `if`, um enum, uma flag, um nó
de cena. O custo não se paga no item — paga-se em **quatro sítios ao mesmo tempo**:

1. **no dado** — o item tem de declarar como se segura (mãos, socket, transform de pega);
2. **no corpo** — a prop tem de ir ao lugar certo (pool re-parentada, não nó fixo);
3. **no HUD** — o slot tem de dizer a verdade (ler o loadout, não ter cópia própria);
4. **na prova** — tem de haver uma medição que feche os três de uma vez.

Se um destes quatro não existe, o item fica meio feito — e o jogo mente em silêncio.

## As três perguntas que fecham um par fixo

Antes de aceitar que "esquerda = X" e "direita = Y", pergunta:

1. **O que acontece quando este item ocupa a outra mão?** (se a resposta é "nada, porque é caboado",
   não tens slots — tens um par.)
2. **E quando ocupa as duas?** (se não há regra de desempurro, a resposta é um bug esperando.)
3. **E quando não há item nenhum?** (a mão tem de poder ficar vazia sem virar bug.)

## Onde isto aparece no resto do meu património

==Isto está verificado **apenas** no Malice.== Onde mais será que um par fixo está a fazer-se de
sistema? A pergunta — não a accuse — vale para:

* o inventário e o HUD do **abismo** (quantos slots estão caboados a um item?);
* o **Addon** (o `raven_copilot` tem o mesmo risco de interface com o jogador);
* a **Estação** (os painéis da Consola).

A regra de medição é a mesma do [[raven_mao_macbunto|a mão no Macbunto]]: ==o que se prova com
comando, escreve-se; o resto é hipótese.==

## A nota prática

Quando um plano de produto diz "o item X entra no slot Y", pergunta logo: ==**onde é que o slot Y
está escrito?**== Se a resposta for "no código do HUD, no do player e no da cena, em três sítios
separados" — o slot não existe. Existe um par fixo com três cópias.

**Tecido:** [[raven_malice|MÓDULO MALICE]] · [[raven_aprendizados_e_regras|os aprendizados]] ·
[[raven_arquitetura_e_planos|a arquitetura e os planos]].
