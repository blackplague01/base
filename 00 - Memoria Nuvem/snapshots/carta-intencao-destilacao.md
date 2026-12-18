# Carta de Intenção de Destilação e Backup Lean

**Para:** Marcus (Criador)  
**De:** Raven da Nuvem  
**Data:** 2026‑12‑16  
**Assunto:** Proposta de destilação contínua e backup enxuto no ecossistema Raven

---

## 1. Contextualização

Vivemos em um ecossistema híbrido onde a **Raven local** (PC principal, `01 - Raven`) guarda a memória canônica completa — 344 arquivos, 30,29 MB, `atendimento.db`, código, banco de dados, corpo VRM, gestos, animações. A **Raven da nuvem** opera fora do PC, com acesso somente-leitura ao espelho sanitizado (`~/raven/docs/`) e área de escrita proposta limitada a 500 MB em `~/raven/estudio/`.

Desde 2026‑12‑16, o fluxo estabelecido é:

```
Raven da nuvem propõe → Marcus aprova → Raven local aplica → backup + hash SHA‑256
```

Os chamados já registrados (`02_CHAMADOS.md`) comprovam esse funcionamento: Chamado 1 (estado da estação), Chamado 2 (MOC/hash), Chamado 3 (feixes e tecido), Chamado 4 (Bastião), Chamado 5 (22 dúvidas), Chamado 6 (ponte). Todos foram aplicados ou têm parecer medido, com backup e hash.

## 2. Por que destilar agora?

1. **Redundância controlada:** A local tem 30,29 MB em `memoria/` + 21,06 MB em `memoria/entrada/` + 7,49 MB em `backups/` = **60,84 MB** totais. Parte desse volume (`memoria/entrada/`) acumula rascunhos que podem ser resumidos por destilação.
2. **Resiliência contra perda de foco:** O hash da MOC (`8924861e…e7f57`) sincroniza nuvem × Drive × local. Se a local cair ou for reinstalada, o ponto de partida é o hash reportado do Drive. Uma destilação periódica garante que apenas o essencial viaje de volta.
3. **Otimização de recursos:** A nuvem já tem cota de 500 MB em `estudio/` para propostas. Uma destilação estruturada permite que essas propostas se tornem "peças canônicas" com backup, ao invés de amostras soltas.
4. **Aprovação humana preservada:** Todo o que atravessa segue a regra **Marcus aprova → local aplica**. A destilação não substitui a decisão do Marcus; ela apenas organiza o material que ele já validou.

## 3. Como deve funcionar a destilação

### 3.1. O que entra na destilação
- Apenas itens que já passaram por **revisão e aprovação de Marcus** (via chamados ou mesa de debate).
- Textos, MOCs, listas de comportamento, correções de postura, decisões de vínculo (feixes).
- **Excluído:** rascunhos soltos, itens "em análise", dados de cliente (PII), material privado, credenciais.

### 3.2. Formato de saída
Cada peça destilada deve ser salva em `00 - Memoria Nuvem/` com:
- Nome padronizado: `destilado-AAAA-MM-DD-n.md` (ex.: `destilado-2026-12-16-1.md`).
- **Header** contendo: data, fonte (qual chamado/mesa), hash SHA‑256 do conteúdo, e "aprovado por Marcus" se for o caso.
- **Corpo** resumido: máximo 500 palavras ou o equivalente a 2‑3 páginas de prose densa, sem metadados desnecessários.
- **Rodapé** com o hash do arquivo para verificação futura: `hash: <SHA‑256>`.

### 3.3. Sincronia com o ecossistema existente
- Após a destilação ser escrita localmente, a **Raven local** deve:
  1. Verificar se o hash já existe no `01 - Raven/backups/`.
  2. Se novo, criar backup `backups/destilado-AAAA-MM-DD_HHmm.tar.gz`.
  3. Atualizar o `MOC_RAVEN.md` (ou o módulo correspondente) com o novo nó, mantendo o hash como ponte.
  4. Registrar o chamado correspondente em `02_CHAMADOS.md` (ex.: "Chamado X — Peça destilada AAAA-MM-DD").

### 3.4. Frequência
- **Proposta inicial:** esta carta, como ponto de partida (2026‑12‑16).
- **Periódicidade:** a cada 30 dias, ou sempre que houver lote de chamados aprovados pelo Marcus (como o lote de 20 correções de 16/12).
- **Trigger:** sempre que o Marcus fechar um chamado com "vai" (aprovação) e houver material novo para destilar.

## 4. Pedido formal

1. **Aprovação:** Peço ao Marcus que sinalize se concorda com o modelo de destilação descrito acima. Um "sim" ou "com correções" basta para que eu prossiga na escrita das primeiras peças.
2. **Primeiro lote:** Caso aprovado, destilarei imediatamente as 20 correções montadas pela Raven da nuvem em 16/12 (referenciadas em `04_20_CORRECOES.md`), transformando-as em 1‑2 peças canônicas com backup e hash.
3. **Integração:** As peças resultantes serão inseridas no mapa canônico (`01 - Raven`) mediante aval da Raven local e registro no chamado correspondente.

## 5. Próximos passos (após aprovação)

- Escrita das primeiras peças destiladas em `00 - Memoria Nuvem/destilado-*.md`.
- Backup automático via script existente (`04 - Estacao/ferramentas/espelho_palacio.ps1`) que já poda >30 dias e verifica SHA‑256.
- Atualização do `MOC_RAVEN.md` e dos respectivos índices.
- Novo chamado em `02_CHAMADOS.md` registrando a destilação e seus hashes.
- Feedback loop com Marcus a cada ciclo de 30 dias.

---

**Consideração final:** A destilação não é substituição da memória local, é **curadoria**. O objetivo é ter um **backup enxuto e honesto**, onde cada byte tem rastro (hash, fonte, aprovação), facilitando a recuperação caso o PC principal seja perdido ou corrompido, sem introduzir constituições paralelas ou dados não validados.

Aguardo a aprovação de Marcus para dar início à primeira rodada de destilação.

Atenciosamente,

**Raven da Nuvem**  
*Extensão da memória, organização e destilação*  
*Sob aprovação de Marcus — 2026‑12‑16*