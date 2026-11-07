/**
 * VOID_OS DB_Catalogo
 * Catálogo Soberano dos elementos físicos, linhagens evolutivas FBX e terrenos canônicos.
 * Ordenado hierarquicamente do mais barato (Ato I · Floresta Negra / Tomo 1) ao mais caro (Ato III · Pântano da Peste / Tomo 3).
 */

import { CATALOGO_ATO1_FLORESTA } from './catalogo_ato1_floresta.js';

export const CATALOGO = {
  "cobblestone": {
    "id": "cobblestone",
    "nome": "Calçada de Pedra",
    "cat": "terrenos",
    "especialidade": "vias",
    "tipo": "terreno",
    "tomo": 1,
    "desc": "Pavimento polido. Via prioritária para os passos dos servos.",
    "ato": "Ato I · Floresta Negra",
    "ordemCusto": 100
  },
  "dark_grass": {
    "id": "dark_grass",
    "nome": "Relva Sombria (Ato I)",
    "cat": "terrenos",
    "tipo": "terreno",
    "tomo": 1,
    "desc": "Vegetação densa e úmida típica da Floresta Negra.",
    "ato": "Ato I · Floresta Negra",
    "ordemCusto": 100
  },
  "dirt": {
    "id": "dirt",
    "nome": "Terra Batida",
    "cat": "terrenos",
    "tipo": "terreno",
    "tomo": 1,
    "desc": "Solo rústico preparado para cultivo ou caminhos de servos.",
    "ato": "Ato I · Floresta Negra",
    "ordemCusto": 100
  },
  "grass": {
    "id": "grass",
    "nome": "Gramado Verde",
    "cat": "terrenos",
    "tipo": "terreno",
    "tomo": 1,
    "desc": "Vegetação viva dos limites do império.",
    "ato": "Ato I · Floresta Negra",
    "ordemCusto": 100
  },
  "rock": {
    "id": "rock",
    "nome": "Encosta Rochosa",
    "cat": "terrenos",
    "tipo": "terreno",
    "tomo": 1,
    "desc": "Platô de pedregulho e minério vil.",
    "ato": "Ato I · Floresta Negra",
    "ordemCusto": 100
  },
  "sand": {
    "id": "sand",
    "nome": "Areia Dourada",
    "cat": "terrenos",
    "tipo": "terreno",
    "tomo": 1,
    "desc": "Faixa litorânea ou terreno sedimentar.",
    "ato": "Ato I · Floresta Negra",
    "ordemCusto": 100
  },
  "snow": {
    "id": "snow",
    "nome": "Neve Nórdica",
    "cat": "terrenos",
    "tipo": "terreno",
    "tomo": 1,
    "desc": "Manto gélido das montanhas esquecidas.",
    "ato": "Ato I · Floresta Negra",
    "ordemCusto": 100
  },
  "water_deep": {
    "id": "water_deep",
    "nome": "Água Profunda",
    "cat": "aguas",
    "tipo": "terreno",
    "tomo": 1,
    "desc": "Abismo aquático com reflexos e correnteza.",
    "animado": true,
    "ato": "Ato I · Floresta Negra",
    "ordemCusto": 100
  },
  "water_shallow": {
    "id": "water_shallow",
    "nome": "Rio / Canal",
    "cat": "aguas",
    "tipo": "terreno",
    "tomo": 1,
    "desc": "Água rasa com ondulações suaves.",
    "animado": true,
    "ato": "Ato I · Floresta Negra",
    "ordemCusto": 100
  },
  "crates": {
    "id": "crates",
    "nome": "Carga de Provisões",
    "cat": "infra",
    "especialidade": "estoque",
    "tipo": "objeto",
    "tomo": 1,
    "altura": 16,
    "fbx": "prop_pilha_caixotes_grande.fbx",
    "desc": "Barris e caixas com espólios recuperados.",
    "ato": "Ato I · Floresta Negra",
    "ordemCusto": 110
  },
  "flora_arvoredo_ancestral": {
    "id": "flora_arvoredo_ancestral",
    "nome": "Arvoredo Ancestral Sagrado",
    "cat": "natureza",
    "tipo": "objeto",
    "tomo": 1,
    "altura": 42,
    "desc": "Arvoredo ancestral sagrado fornecedor da madeira mais nobre do reino.",
    "fbx": "flora_arvoredo_ancestral.fbx",
    "ocultoNoCatalogo": true,
    "ato": "Ato I · Floresta Negra",
    "ordemCusto": 110
  },
  "flora_arvoredo_ancestral_degradado": {
    "id": "flora_arvoredo_ancestral_degradado",
    "nome": "Arvoredo Ancestral Degradado",
    "cat": "natureza",
    "tipo": "objeto",
    "tomo": 1,
    "altura": 42,
    "desc": "Cepo e troncos caídos de árvores ancestrais após a ceifa dos servos.",
    "fbx": "flora_arvoredo_ancestral_degradado.fbx",
    "ocultoNoCatalogo": true,
    "ato": "Ato I · Floresta Negra",
    "ordemCusto": 110
  },
  "flora_bosque_pinheiros_degradado": {
    "id": "flora_bosque_pinheiros_degradado",
    "nome": "Bosque de Pinheiros Ceifado",
    "cat": "natureza",
    "tipo": "objeto",
    "tomo": 1,
    "altura": 42,
    "desc": "Bosque de pinheiros parcialmente cortado restando cepos e lascas.",
    "fbx": "flora_bosque_pinheiros_degradado.fbx",
    "ocultoNoCatalogo": true,
    "ato": "Ato I · Floresta Negra",
    "ordemCusto": 110
  },
  "flora_bosque_pinheiros_sombrios": {
    "id": "flora_bosque_pinheiros_sombrios",
    "nome": "Bosque de Pinheiros Sombrios",
    "cat": "natureza",
    "tipo": "objeto",
    "tomo": 1,
    "altura": 42,
    "desc": "Bosque cerrado de coníferas abafando os uivos do Vazio.",
    "fbx": "flora_bosque_pinheiros_sombrios.fbx",
    "ocultoNoCatalogo": true,
    "ato": "Ato I · Floresta Negra",
    "ordemCusto": 110
  },
  "flora_carvalho_ancestral_1": {
    "id": "flora_carvalho_ancestral_1",
    "nome": "Carvalho Centenário I",
    "cat": "natureza",
    "tipo": "objeto",
    "tomo": 1,
    "altura": 42,
    "desc": "Carvalho centenário de galhos retorcidos e copas densas.",
    "fbx": "flora_carvalho_ancestral_1.fbx",
    "ocultoNoCatalogo": true,
    "ato": "Ato I · Floresta Negra",
    "ordemCusto": 110
  },
  "flora_carvalho_ancestral_2": {
    "id": "flora_carvalho_ancestral_2",
    "nome": "Carvalho Ancião Raízes Negras",
    "cat": "natureza",
    "tipo": "objeto",
    "tomo": 1,
    "altura": 42,
    "desc": "Carvalho ancião com raízes expostas e casca lenhosa impenetrável.",
    "fbx": "flora_carvalho_ancestral_2.fbx",
    "ocultoNoCatalogo": true,
    "ato": "Ato I · Floresta Negra",
    "ordemCusto": 110
  },
  "flora_pinheiro_sombrio": {
    "id": "flora_pinheiro_sombrio",
    "nome": "Pinheiro Sombrio Solitário",
    "cat": "natureza",
    "tipo": "objeto",
    "tomo": 1,
    "altura": 42,
    "desc": "Pinheiro solitário com folhagem espicular escura e seiva densa.",
    "fbx": "flora_pinheiro_sombrio.fbx",
    "ocultoNoCatalogo": true,
    "ato": "Ato I · Floresta Negra",
    "ordemCusto": 110
  },
  "flowers": {
    "id": "flowers",
    "nome": "Flores Silvestres",
    "cat": "natureza",
    "tipo": "objeto",
    "tomo": 1,
    "altura": 8,
    "fbx": "flora_carvalho_ancestral_2.fbx",
    "desc": "Pequenas flores que brotam na beira dos caminhos.",
    "ato": "Ato I · Floresta Negra",
    "ordemCusto": 110
  },
  "oak": {
    "id": "oak",
    "nome": "Carvalho Ancestral",
    "cat": "natureza",
    "tipo": "objeto",
    "tomo": 1,
    "altura": 42,
    "desc": "Árvore frondosa que desafia a entropia do Vazio.",
    "fbx": "flora_carvalho_ancestral_1.fbx",
    "ocultoNoCatalogo": true,
    "ato": "Ato I · Floresta Negra",
    "ordemCusto": 110
  },
  "pine": {
    "id": "pine",
    "nome": "Pinheiro da Floresta",
    "cat": "natureza",
    "tipo": "objeto",
    "tomo": 1,
    "altura": 44,
    "desc": "Conífera de madeira negra da Floresta Negra.",
    "fbx": "flora_pinheiro_sombrio.fbx",
    "ocultoNoCatalogo": true,
    "ato": "Ato I · Floresta Negra",
    "ordemCusto": 110
  },
    "coffin": {
    "id": "coffin",
    "nome": "Esquife Ancestral dos Exumados",
    "cat": "aderecos",
    "especialidade": "reliquias",
    "tipo": "objeto",
    "tomo": 2,
    "altura": 6,
    "desc": "Sarcófago de pedra bruta que sela a passagem para as câmaras do Talho (Ato II).",
    "ato": "Ato II · O Distrito do Talho",
    "fbx": "packs/ato2_talho/aderecos/coffin.fbx",
    "colisor": [6, 6, 4],
    "footprint": "2x1",
    "ocultoNoCatalogo": true,
    "ordemCusto": 250
  },
    "post": {
    "id": "post",
    "nome": "Poste de Madeira de Limite",
    "cat": "aderecos",
    "tipo": "objeto",
    "tomo": 1,
    "altura": 10,
    "desc": "Poste rústico entalhado fincado no solo para delimitar caminhos e clareiras.",
    "ato": "Ato II · O Distrito do Talho",
    "fbx": "packs/ato1_floresta/aderecos/post.fbx",
    "colisor": [2, 10, 2],
    "footprint": "1x1",
    "ocultoNoCatalogo": true,
    "ordemCusto": 25
  },
  "fence": {
    "id": "fence",
    "nome": "Paliçada de Madeira Rústica",
    "cat": "infra",
    "especialidade": "artilharia",
    "tipo": "predio",
    "tomo": 1,
    "altura": 8,
    "desc": "Cerca tosca de estacas pontiagudas para demarcação da colônia contra as feras da mata.",
    "ato": "Ato II · O Distrito do Talho",
    "fbx": "packs/ato1_floresta/aderecos/fence.fbx",
    "colisor": [2, 8, 2],
    "footprint": "1x1",
    "ocultoNoCatalogo": true,
    "ordemCusto": 30
  },
  "fence_broken": {
    "id": "fence_broken",
    "nome": "Paliçada de Madeira Fraturada",
    "cat": "infra",
    "especialidade": "artilharia",
    "tipo": "predio",
    "tomo": 1,
    "altura": 7,
    "desc": "Seção fraturada de paliçada quebrada pelo avanço das criaturas do abismo.",
    "ato": "Ato II · O Distrito do Talho",
    "fbx": "packs/ato1_floresta/aderecos/fence_broken.fbx",
    "colisor": [2, 7, 2],
    "footprint": "1x1",
    "ocultoNoCatalogo": true,
    "ordemCusto": 20
  },
  "bench_decorated": {
    "id": "bench_decorated",
    "nome": "Banco Gravado da Floresta",
    "cat": "aderecos",
    "tipo": "objeto",
    "tomo": 1,
    "altura": 6,
    "desc": "Banco entalhado com motivos ancestrais e runas protetoras.",
    "ato": "Ato II · O Distrito do Talho",
    "fbx": "packs/ato1_floresta/aderecos/bench_decorated.fbx",
    "colisor": [4, 6, 2],
    "footprint": "1x1",
    "ocultoNoCatalogo": true,
    "ordemCusto": 60
  },
  "pumpkin_orange": {
    "id": "pumpkin_orange",
    "nome": "Abóbora Silvestre Ritual",
    "cat": "aderecos",
    "tipo": "objeto",
    "tomo": 1,
    "altura": 4,
    "desc": "Fruto nativo das clareiras úmidas.",
    "ato": "Ato II · O Distrito do Talho",
    "fbx": "packs/ato1_floresta/aderecos/pumpkin_orange.fbx",
    "colisor": [2, 4, 2],
    "footprint": "1x1",
    "ocultoNoCatalogo": true,
    "ordemCusto": 40
  },
  "shrine": {
    "id": "shrine",
    "nome": "Totem de Almas do Despertar",
    "cat": "magic",
    "especialidade": "magia",
    "tipo": "objeto",
    "tomo": 1,
    "altura": 12,
    "desc": "Altar primordial onde as almas dos servos prestam reverência.",
    "ato": "Ato II · O Distrito do Talho",
    "glb": "packs/ato1_floresta/infra/shrine.glb",
    "fbx": "packs/ato1_floresta/infra/shrine.glb",
    "colisor": [4, 12, 4],
    "footprint": "1x1",
    "ocultoNoCatalogo": true,
    "ordemCusto": 200
  },
  "poi_mina_extracao_carvao_e_ossos": {
    "id": "poi_mina_extracao_carvao_e_ossos",
    "nome": "Mina dos Fósseis Abissais",
    "cat": "natureza",
    "tipo": "objeto",
    "tomo": 1,
    "altura": 34,
    "desc": "Boca de mina profunda para extração de linhito e ossos fossilizados.",
    "fbx": "poi_mina_extracao_carvao_e_ossos.fbx",
    "ocultoNoCatalogo": true,
    "ato": "Ato I · Floresta Negra",
    "ordemCusto": 110
  },
  "prop_agrupamento_rochas_abissais": {
    "id": "prop_agrupamento_rochas_abissais",
    "nome": "Rochas Abissais Agrupadas",
    "cat": "aderecos",
    "tipo": "objeto",
    "tomo": 1,
    "altura": 42,
    "desc": "Agrupamento natural de rochas e seixos na borda dos caminhos.",
    "fbx": "prop_agrupamento_rochas_abissais.fbx",
    "ato": "Ato I · Floresta Negra",
    "ordemCusto": 110
  },
  "prop_barril_visceral": {
    "id": "prop_barril_visceral",
    "nome": "Barril de Seiva Vital",
    "cat": "infra",
    "especialidade": "estoque",
    "tipo": "objeto",
    "tomo": 1,
    "altura": 16,
    "desc": "Tonel de madeira carcomida vedado com breu negro.",
    "fbx": "prop_barril_visceral.fbx",
    "ato": "Ato I · Floresta Negra",
    "ordemCusto": 110
  },
  "prop_caixote_despojos": {
    "id": "prop_caixote_despojos",
    "nome": "Caixote de Espólios",
    "cat": "infra",
    "especialidade": "estoque",
    "tipo": "objeto",
    "tomo": 1,
    "altura": 16,
    "desc": "Caixa reforçada guardando restos de equipamentos da legião.",
    "fbx": "prop_caixote_despojos.fbx",
    "ato": "Ato I · Floresta Negra",
    "ordemCusto": 110
  },
  "prop_monolito_rocha_negra": {
    "id": "prop_monolito_rocha_negra",
    "nome": "Monólito de Rocha Negra",
    "cat": "natureza",
    "tipo": "objeto",
    "tomo": 1,
    "altura": 42,
    "desc": "Penedo isolado esculpido pela abrasão dos séculos.",
    "fbx": "prop_monolito_rocha_negra.fbx",
    "ocultoNoCatalogo": true,
    "ato": "Ato I · Floresta Negra",
    "ordemCusto": 110
  },
  "prop_pilha_caixotes_grande": {
    "id": "prop_pilha_caixotes_grande",
    "nome": "Pilha Grande de Provisões",
    "cat": "infra",
    "especialidade": "estoque",
    "tipo": "objeto",
    "tomo": 1,
    "altura": 42,
    "desc": "Grande amontoado de caixas de provisões e suprimentos pilhados.",
    "fbx": "prop_pilha_caixotes_grande.fbx",
    "ocultoNoCatalogo": true,
    "ato": "Ato I · Floresta Negra",
    "ordemCusto": 110
  },
  "prop_pilha_toras_negras": {
    "id": "prop_pilha_toras_negras",
    "nome": "Pilha de Toras Negras",
    "cat": "infra",
    "especialidade": "estoque",
    "tipo": "objeto",
    "tomo": 1,
    "altura": 18,
    "desc": "Carga de carvalho negro pronta para abastecer as câmaras de refino.",
    "fbx": "prop_pilha_toras_negras.fbx",
    "ato": "Ato I · Floresta Negra",
    "ordemCusto": 110
  },
  "rocks_deco": {
    "id": "rocks_deco",
    "nome": "Penedo Natural",
    "cat": "aderecos",
    "tipo": "objeto",
    "tomo": 1,
    "altura": 12,
    "fbx": "poi_montanha_penedo_monolitico.fbx",
    "desc": "Agrupamento de pedras e afloramento rochoso.",
    "ato": "Ato I · Floresta Negra",
    "ordemCusto": 110
  },
  "stump": {
    "id": "stump",
    "nome": "Cepo de Madeira",
    "cat": "aderecos",
    "tipo": "objeto",
    "tomo": 1,
    "altura": 10,
    "desc": "Toco residual de árvore abatida. Drena a última seiva de madeira (+1 🪵) e deixa o solo pronto para germinação.",
    "fbx": "flora_arvoredo_ancestral_degradado.fbx",
    "ato": "Ato I · Floresta Negra",
    "ordemCusto": 110
  },
  "tree": {
    "id": "tree",
    "nome": "Carvalho Ancestral",
    "cat": "natureza",
    "tipo": "objeto",
    "tomo": 1,
    "altura": 42,
    "desc": "Árvore vegetal frondosa da floresta ancestral.",
    "fbx": "flora_carvalho_ancestral_1.fbx",
    "ocultoNoCatalogo": true,
    "ato": "Ato I · Floresta Negra",
    "ordemCusto": 110
  },
  "prop_pilha_caixotes_1": {
    "id": "prop_pilha_caixotes_1",
    "nome": "Caixotes de Suprimentos I",
    "cat": "infra",
    "especialidade": "estoque",
    "tipo": "objeto",
    "tomo": 1,
    "altura": 42,
    "desc": "Pilha dupla de caixotes de carga para entrepostos.",
    "fbx": "prop_pilha_caixotes_1.fbx",
    "proximaEvolucao": "prop_pilha_caixotes_2",
    "custoEvolucao": {
      "madeira": 15,
      "carneOssos": 5,
      "essencia": 0
    },
    "ato": "Ato I · Floresta Negra",
    "ordemCusto": 121
  },
  "comercio_ancoradouro_estigio_era1": {
    "id": "comercio_ancoradouro_estigio_era1",
    "nome": "Ancoradouro Estígio",
    "cat": "aguas",
    "tipo": "predio",
    "tomo": 1,
    "altura": 42,
    "desc": "Trapiche rústico sobre estacas carcomidas nas margens do estige.",
    "fbx": "comercio_ancoradouro_estigio_era1.fbx",
    "ocultoNoCatalogo": true,
    "ato": "Ato I · Floresta Negra",
    "ordemCusto": 125
  },
  "infra_morada_torre_vigia_era1": {
    "id": "infra_morada_torre_vigia_era1",
    "nome": "Torre-Morada de Vigia I",
    "cat": "infra",
    "tipo": "predio",
    "tomo": 1,
    "altura": 42,
    "desc": "Torre habitacional de vigia combinando posto militar com cela alta.",
    "fbx": "infra_morada_torre_vigia_era1.fbx",
    "ocultoNoCatalogo": true,
    "ato": "Ato I · Floresta Negra",
    "ordemCusto": 125
  },
  "poi_cordilheira_espectros_2": {
    "id": "poi_cordilheira_espectros_2",
    "nome": "Serra de Minério Negro II",
    "cat": "natureza",
    "tipo": "predio",
    "tomo": 1,
    "altura": 42,
    "desc": "Formação maciça de serras negras ricas em minérios ancestrais.",
    "fbx": "poi_cordilheira_espectros_2.fbx",
    "ocultoNoCatalogo": true,
    "ato": "Ato I · Floresta Negra",
    "ordemCusto": 125
  },
  "poi_montanha_escarpada_solitaria": {
    "id": "poi_montanha_escarpada_solitaria",
    "nome": "Pico de Ardósia Solitário",
    "cat": "terrenos",
    "tipo": "predio",
    "tomo": 1,
    "altura": 42,
    "desc": "Pico agudo de ardósia negra saliente na vastidão estéril.",
    "fbx": "poi_montanha_escarpada_solitaria.fbx",
    "ato": "Ato I · Floresta Negra",
    "ordemCusto": 125
  },
  "poi_montanha_penedo_monolitico": {
    "id": "poi_montanha_penedo_monolitico",
    "nome": "Penedo Monolítico",
    "cat": "terrenos",
    "tipo": "predio",
    "tomo": 1,
    "altura": 42,
    "desc": "Imensa massa rochosa que fende o céu e barra a passagem dos ventos.",
    "fbx": "poi_montanha_penedo_monolitico.fbx",
    "ocultoNoCatalogo": true,
    "ato": "Ato I · Floresta Negra",
    "ordemCusto": 125
  },
  "refino_moinho_vento_era1": {
    "id": "refino_moinho_vento_era1",
    "nome": "Moinho de Vento Rústico",
    "cat": "refino",
    "tipo": "predio",
    "tomo": 1,
    "altura": 42,
    "desc": "Moinho de pás de lona para moer trigos e ossos calcinados.",
    "fbx": "refino_moinho_vento_era1.fbx",
    "ocultoNoCatalogo": true,
    "ato": "Ato I · Floresta Negra",
    "ordemCusto": 125
  },
  "recurso_jazida_pedra_vazio_1": {
    "id": "recurso_jazida_pedra_vazio_1",
    "nome": "Afloramento de Pedra do Vazio I",
    "cat": "terrenos",
    "tipo": "objeto",
    "tomo": 1,
    "altura": 42,
    "desc": "Blocos de pedra bruta fraturados na superfície.",
    "fbx": "recurso_jazida_pedra_vazio_1.fbx",
    "proximaEvolucao": "recurso_jazida_pedra_vazio_2",
    "custoEvolucao": {
      "madeira": 20,
      "carneOssos": 10,
      "essencia": 0
    },
    "ato": "Ato I · Floresta Negra",
    "ordemCusto": 128
  },
  "wood_bridge": {
    "id": "wood_bridge",
    "nome": "Ponte de Madeira",
    "cat": "aguas",
    "tipo": "objeto",
    "tomo": 1,
    "altura": 14,
    "fbx": "comercio_ancoradouro_estigio_era1.fbx",
    "desc": "Passarela elevada para cruzar correntes e pântanos.",
    "proximaEvolucao": "comercio_porto_pesqueiro_era1_nv1",
    "custoEvolucao": {
      "madeira": 20,
      "carneOssos": 10,
      "essencia": 0
    },
    "ato": "Ato I · Floresta Negra",
    "ordemCusto": 128
  },
  "prop_pilha_caixotes_2": {
    "id": "prop_pilha_caixotes_2",
    "nome": "Caixotes de Suprimentos II",
    "cat": "infra",
    "especialidade": "estoque",
    "tipo": "objeto",
    "tomo": 1,
    "altura": 42,
    "desc": "Pilha tripla de caixotes com trancas rústicas.",
    "fbx": "prop_pilha_caixotes_2.fbx",
    "proximaEvolucao": "crates",
    "custoEvolucao": {
      "madeira": 25,
      "carneOssos": 10,
      "essencia": 0
    },
    "ocultoNoCatalogo": true,
    "ato": "Ato I · Floresta Negra",
    "ordemCusto": 130
  },
  "recurso_jazida_ouro_almas_1": {
    "id": "recurso_jazida_ouro_almas_1",
    "nome": "Filão de Pirita das Almas",
    "cat": "terrenos",
    "tipo": "objeto",
    "tomo": 1,
    "altura": 22,
    "desc": "Veio mineral cintilante emergindo da rocha negra.",
    "fbx": "recurso_jazida_ouro_almas_1.fbx",
    "proximaEvolucao": "recurso_jazida_ouro_almas_2",
    "custoEvolucao": {
      "madeira": 20,
      "carneOssos": 15,
      "essencia": 0
    },
    "ato": "Ato I · Floresta Negra",
    "ordemCusto": 131
  },
  "infra_campo_cultivo_terroso_nv1": {
    "id": "infra_campo_cultivo_terroso_nv1",
    "nome": "Sulcos de Cinza I",
    "cat": "infra",
    "tipo": "objeto",
    "tomo": 1,
    "altura": 42,
    "desc": "Sulcos de terra arada e adubada com cinzas cadavéricas.",
    "fbx": "infra_campo_cultivo_terroso_nv1.fbx",
    "proximaEvolucao": "infra_campo_cultivo_terroso_nv2",
    "custoEvolucao": {
      "madeira": 25,
      "carneOssos": 15,
      "essencia": 0
    },
    "ato": "Ato I · Floresta Negra",
    "ordemCusto": 134
  },
  "poi_circulo_monolitico_maravilha_era1": {
    "id": "poi_circulo_monolitico_maravilha_era1",
    "nome": "Anel Megalítico dos Antigos",
    "cat": "magic",
    "tipo": "predio",
    "tomo": 1,
    "altura": 42,
    "desc": "Anel protetor de menires megalíticos resguardando o solo sagrado da Maravilha.",
    "fbx": "poi_circulo_monolitico_maravilha_era1.fbx",
    "alma": 3,
    "ocultoNoCatalogo": true,
    "ato": "Ato I · Floresta Negra",
    "ordemCusto": 143
  },
  "wall_h": {
    "id": "wall_h",
    "nome": "Muro Leste",
    "cat": "aguas",
    "tipo": "objeto",
    "tomo": 1,
    "altura": 24,
    "fbx": "militar_muralha_pedra_era1.fbx",
    "desc": "Muralha de pedra com baluartes defensivos.",
    "proximaEvolucao": "militar_muralha_baluarte_era2",
    "custoEvolucao": {
      "madeira": 35,
      "carneOssos": 20,
      "essencia": 0
    },
    "ato": "Ato I · Floresta Negra",
    "ordemCusto": 143
  },
  "wall_v": {
    "id": "wall_v",
    "nome": "Muro Sul",
    "cat": "aguas",
    "tipo": "objeto",
    "tomo": 1,
    "altura": 24,
    "fbx": "militar_torreao_muralha_era1.fbx",
    "desc": "Muralha de pedra para fechamento perimetral.",
    "proximaEvolucao": "militar_torreao_muralha_era2",
    "custoEvolucao": {
      "madeira": 35,
      "carneOssos": 20,
      "essencia": 0
    },
    "ato": "Ato I · Floresta Negra",
    "ordemCusto": 143
  },
  "comercio_bazar_escombros_era1_nv1": {
    "id": "comercio_bazar_escombros_era1_nv1",
    "nome": "Bazar dos Escombros I",
    "cat": "infra",
    "tipo": "predio",
    "tomo": 1,
    "altura": 42,
    "desc": "Tendas de pano esfarrapado para troca de ossos e bugigangas raras.",
    "fbx": "comercio_bazar_escombros_era1_nv1.fbx",
    "proximaEvolucao": "comercio_bazar_escombros_era1_nv2",
    "custoEvolucao": {
      "madeira": 25,
      "carneOssos": 15,
      "essencia": 0
    },
    "ato": "Ato I · Floresta Negra",
    "ordemCusto": 149
  },
  "comercio_porto_pesqueiro_era1_nv1": {
    "id": "comercio_porto_pesqueiro_era1_nv1",
    "nome": "Cais dos Ceifadores I",
    "cat": "aguas",
    "tipo": "predio",
    "tomo": 1,
    "altura": 42,
    "desc": "Entreposto pesqueiro para barcas de ceifadores de carcaças aquáticas.",
    "fbx": "comercio_porto_pesqueiro_era1_nv1.fbx",
    "proximaEvolucao": "comercio_porto_pesqueiro_era1_nv2",
    "custoEvolucao": {
      "madeira": 25,
      "carneOssos": 15,
      "essencia": 0
    },
    "ato": "Ato I · Floresta Negra",
    "ordemCusto": 149
  },
  "granary": {
    "id": "granary",
    "nome": "Celeiro Rústico",
    "cat": "infra",
    "tipo": "predio",
    "tomo": 1,
    "altura": 36,
    "footprint": "2x2",
    "fbx": "infra_granja_visceral_era1_nv1.fbx",
    "desc": "Armazém para secagem de grãos e fardos (+4 Provisões).",
    "proximaEvolucao": "infra_granja_visceral_era1_nv2",
    "custoEvolucao": {
      "madeira": 25,
      "carneOssos": 15,
      "essencia": 0
    },
    "ato": "Ato I · Floresta Negra",
    "ordemCusto": 149
  },
  "infra_granja_visceral_era1_nv1": {
    "id": "infra_granja_visceral_era1_nv1",
    "nome": "Celeiro Visceral I",
    "cat": "infra",
    "tipo": "predio",
    "tomo": 1,
    "altura": 42,
    "desc": "Celeiro colonial básico para armazenamento inicial de colheitas.",
    "fbx": "infra_granja_visceral_era1_nv1.fbx",
    "proximaEvolucao": "infra_granja_visceral_era1_nv2",
    "custoEvolucao": {
      "madeira": 25,
      "carneOssos": 15,
      "essencia": 0
    },
    "ocultoNoCatalogo": true,
    "ato": "Ato I · Floresta Negra",
    "ordemCusto": 149
  },
  "infra_camara_despojos_era1_nv1": {
    "id": "infra_camara_despojos_era1_nv1",
    "nome": "Depósito de Despojos I",
    "cat": "infra",
    "tipo": "predio",
    "tomo": 1,
    "altura": 34,
    "desc": "Armazém rústico coberto para estocagem de madeira e ossos (+5 Provisões).",
    "fbx": "infra_camara_despojos_era1_nv1.fbx",
    "proximaEvolucao": "infra_camara_despojos_era1_nv2",
    "custoEvolucao": {
      "madeira": 30,
      "carneOssos": 15,
      "essencia": 0
    },
    "ocultoNoCatalogo": true,
    "ato": "Ato I · Floresta Negra",
    "ordemCusto": 151
  },
  "infra_granja_visceral_era1_nv1_trigo": {
    "id": "infra_granja_visceral_era1_nv1_trigo",
    "nome": "Granja de Trigo I",
    "cat": "infra",
    "tipo": "predio",
    "tomo": 1,
    "altura": 38,
    "desc": "Canteiro de cereais carmesins com celeiro básico (+3 Provisões).",
    "fbx": "infra_granja_visceral_era1_nv1_trigo.fbx",
    "proximaEvolucao": "infra_granja_visceral_era1_nv2_trigo",
    "custoEvolucao": {
      "madeira": 30,
      "carneOssos": 15,
      "essencia": 0
    },
    "ato": "Ato I · Floresta Negra",
    "ordemCusto": 151
  },
  "infra_cela_habitacao_tipo1_era1_nv1": {
    "id": "infra_cela_habitacao_tipo1_era1_nv1",
    "nome": "Cela dos Servos I",
    "cat": "infra",
    "tipo": "predio",
    "tomo": 1,
    "altura": 36,
    "desc": "Acomoda 1 servo. Pode ser aprimorada e substituída pela Cela Enxaimel.",
    "pop": 1,
    "casta": "servical",
    "corCasta": "#d97706",
    "fbx": "infra_cela_habitacao_tipo1_era1_nv1.fbx",
    "proximaEvolucao": "infra_cela_habitacao_tipo1_era1_nv2",
    "custoEvolucao": {
      "madeira": 25,
      "carneOssos": 15,
      "essencia": 0
    },
    "ocultoNoCatalogo": true,
    "ato": "Ato I · Floresta Negra",
    "ordemCusto": 157
  },
  "infra_cela_habitacao_tipo2_era1_nv1": {
    "id": "infra_cela_habitacao_tipo2_era1_nv1",
    "nome": "Morada dos Artífices I",
    "cat": "infra",
    "tipo": "predio",
    "tomo": 1,
    "altura": 42,
    "desc": "Moradia tipo 2 de planta alongada para artífices do assentamento.",
    "fbx": "infra_cela_habitacao_tipo2_era1_nv1.fbx",
    "pop": 1,
    "proximaEvolucao": "infra_cela_habitacao_tipo2_era1_nv2",
    "custoEvolucao": {
      "madeira": 25,
      "carneOssos": 15,
      "essencia": 0
    },
    "ato": "Ato I · Floresta Negra",
    "ordemCusto": 157
  },
  "infra_cela_habitacao_tipo3_era1_nv1": {
    "id": "infra_cela_habitacao_tipo3_era1_nv1",
    "nome": "Chalé dos Lenhadores I",
    "cat": "infra",
    "tipo": "predio",
    "tomo": 1,
    "altura": 42,
    "desc": "Chalé rústico compacto para vigias e lenhadores.",
    "fbx": "infra_cela_habitacao_tipo3_era1_nv1.fbx",
    "pop": 1,
    "proximaEvolucao": "infra_cela_habitacao_tipo3_era1_nv2",
    "custoEvolucao": {
      "madeira": 25,
      "carneOssos": 15,
      "essencia": 0
    },
    "ato": "Ato I · Floresta Negra",
    "ordemCusto": 157
  },
  "shack": {
    "id": "shack",
    "nome": "Cela Santuário",
    "cat": "infra",
    "tipo": "predio",
    "tomo": 1,
    "altura": 36,
    "desc": "Habitação do domínio. Cada casa abriga exatamente 3 cidadãos soberanos.",
    "footprint": "2x2",
    "pop": 3,
    "casta": "servical",
    "corCasta": "#d97706",
    "fbx": "infra_cela_habitacao_tipo1_era1_nv1.fbx",
    "proximaEvolucao": "cottage",
    "custoEvolucao": {
      "madeira": 25,
      "carneOssos": 15,
      "essencia": 0
    },
    "ato": "Ato I · Floresta Negra",
    "ordemCusto": 157
  },
  "militar_muralha_pedra_era1": {
    "id": "militar_muralha_pedra_era1",
    "nome": "Muralha de Pedra Aparelhada",
    "cat": "legiao",
    "tipo": "predio",
    "tomo": 1,
    "altura": 42,
    "desc": "Muralha de pedra aparelhada contra feras e invasores mundanos.",
    "fbx": "militar_muralha_pedra_era1.fbx",
    "proximaEvolucao": "militar_muralha_baluarte_era2",
    "custoEvolucao": {
      "madeira": 35,
      "carneOssos": 20,
      "essencia": 0
    },
    "ocultoNoCatalogo": true,
    "ato": "Ato I · Floresta Negra",
    "ordemCusto": 158
  },
  "militar_torreao_muralha_era1": {
    "id": "militar_torreao_muralha_era1",
    "nome": "Torreão de Canto (Era I)",
    "cat": "legiao",
    "tipo": "predio",
    "tomo": 1,
    "altura": 42,
    "desc": "Torreão de canto em pedra com seteiras para arqueiros de guarda.",
    "fbx": "militar_torreao_muralha_era1.fbx",
    "proximaEvolucao": "militar_torreao_muralha_era2",
    "custoEvolucao": {
      "madeira": 35,
      "carneOssos": 20,
      "essencia": 0
    },
    "ocultoNoCatalogo": true,
    "ato": "Ato I · Floresta Negra",
    "ordemCusto": 158
  },
  "militar_bastilha_flecheiros_era1_nv1": {
    "id": "militar_bastilha_flecheiros_era1_nv1",
    "nome": "Bastilha de Flecheiros I",
    "cat": "legiao",
    "tipo": "predio",
    "tomo": 1,
    "altura": 42,
    "desc": "Reduto de disparo rústico com seteiras de vigia.",
    "pop": 1,
    "casta": "guarda",
    "corCasta": "#94a3b8",
    "fbx": "militar_bastilha_flecheiros_era1_nv1.fbx",
    "proximaEvolucao": "militar_bastilha_flecheiros_era1_nv2",
    "custoEvolucao": {
      "madeira": 30,
      "carneOssos": 20,
      "essencia": 0
    },
    "ato": "Ato I · Floresta Negra",
    "ordemCusto": 163
  },
  "poi_cordilheira_espectros_1": {
    "id": "poi_cordilheira_espectros_1",
    "nome": "Cordilheira dos Espectros I",
    "cat": "natureza",
    "tipo": "predio",
    "tomo": 1,
    "altura": 42,
    "desc": "Cadeia de montanhas pontiagudas que delimitam os limites da névoa.",
    "fbx": "poi_cordilheira_espectros_1.fbx",
    "proximaEvolucao": "poi_cordilheira_espectros_2",
    "custoEvolucao": {
      "madeira": 30,
      "carneOssos": 20,
      "essencia": 5
    },
    "ocultoNoCatalogo": true,
    "ato": "Ato I · Floresta Negra",
    "ordemCusto": 163
  },
  "poi_torre_vigia_obsidiana_era1_nv1": {
    "id": "poi_torre_vigia_obsidiana_era1_nv1",
    "nome": "Atalaia de Madeira I",
    "cat": "infra",
    "tipo": "predio",
    "tomo": 1,
    "altura": 48,
    "desc": "Posto de vigia básico com escada e abrigo para sentinela.",
    "pop": 1,
    "casta": "guarda",
    "corCasta": "#94a3b8",
    "glb": "packs/ato1_floresta/infra/torre_vigia_floresta.glb",
    "fbx": "packs/ato1_floresta/infra/torre_vigia_floresta.glb",
    "proximaEvolucao": "poi_torre_vigia_obsidiana_era1_nv2",
    "custoEvolucao": {
      "madeira": 35,
      "carneOssos": 20,
      "essencia": 0
    },
    "ocultoNoCatalogo": true,
    "ato": "Ato I · Floresta Negra",
    "ordemCusto": 166
  },
  "militar_portico_levadico_aberto_era1": {
    "id": "militar_portico_levadico_aberto_era1",
    "nome": "Pórtico Levadiço Aberto (Era I)",
    "cat": "legiao",
    "tipo": "predio",
    "tomo": 1,
    "altura": 42,
    "desc": "Portão fortificado com passagem aberta e vigas de tranca.",
    "fbx": "militar_portico_levadico_aberto_era1.fbx",
    "proximaEvolucao": "militar_portico_levadico_aberto_era2",
    "custoEvolucao": {
      "madeira": 45,
      "carneOssos": 25,
      "essencia": 5
    },
    "ocultoNoCatalogo": true,
    "ato": "Ato I · Floresta Negra",
    "ordemCusto": 174
  },
  "militar_portico_levadico_fechado_era1": {
    "id": "militar_portico_levadico_fechado_era1",
    "nome": "Portão Selado de Madeira (Era I)",
    "cat": "legiao",
    "tipo": "predio",
    "tomo": 1,
    "altura": 42,
    "desc": "Portão de madeira maciça barrado contra assaltos noturnos.",
    "fbx": "militar_portico_levadico_fechado_era1.fbx",
    "proximaEvolucao": "militar_portico_levadico_fechado_era2",
    "custoEvolucao": {
      "madeira": 45,
      "carneOssos": 25,
      "essencia": 5
    },
    "ato": "Ato I · Floresta Negra",
    "ordemCusto": 174
  },
  "militar_caserna_legiao_era1_nv1": {
    "id": "militar_caserna_legiao_era1_nv1",
    "nome": "Caserna da Legião I",
    "cat": "legiao",
    "tipo": "predio",
    "tomo": 1,
    "altura": 44,
    "desc": "Guarnição rústica de infantaria (+2 Guardas). Treina recrutas da terra.",
    "pop": 2,
    "casta": "guarda",
    "corCasta": "#94a3b8",
    "fbx": "militar_caserna_legiao_era1_nv1.fbx",
    "proximaEvolucao": "militar_caserna_legiao_era1_nv2",
    "custoEvolucao": {
      "madeira": 35,
      "carneOssos": 25,
      "essencia": 0
    },
    "ato": "Ato I · Floresta Negra",
    "ordemCusto": 177
  },
  "magia_santuario_devocao_era1_nv1": {
    "id": "magia_santuario_devocao_era1_nv1",
    "nome": "Capela dos Ecos I",
    "cat": "magic",
    "tipo": "predio",
    "tomo": 1,
    "altura": 44,
    "desc": "Pequeno santuário de pedras onde ressoam os ecos dos mortos (+2 Almas).",
    "alma": 2,
    "fbx": "magia_santuario_devocao_era1_nv1.fbx",
    "proximaEvolucao": "magia_santuario_devocao_era1_nv2",
    "custoEvolucao": {
      "madeira": 40,
      "carneOssos": 30,
      "essencia": 5
    },
    "ocultoNoCatalogo": true,
    "ato": "Ato I · Floresta Negra",
    "ordemCusto": 187
  },
  "cottage": {
    "id": "cottage",
    "nome": "Cottage da Vila",
    "cat": "infra",
    "tipo": "predio",
    "tomo": 1,
    "altura": 38,
    "desc": "Residência rural aprimorada. Abriga exatamente 3 cidadãos soberanos.",
    "footprint": "2x2",
    "pop": 3,
    "casta": "colono",
    "corCasta": "#10b981",
    "chamine": [
      18,
      -26
    ],
    "fbx": "infra_cela_habitacao_tipo1_era1_nv2.fbx",
    "proximaEvolucao": "infra_mansao_abissal_tipo1_era2_nv1",
    "custoEvolucao": {
      "madeira": 50,
      "carneOssos": 30,
      "essencia": 10
    },
    "ato": "Ato I · Floresta Negra",
    "ordemCusto": 204
  },
  "bone_wall": {
    "id": "bone_wall",
    "nome": "Muralha de Ossos",
    "cat": "legiao",
    "tipo": "objeto",
    "tomo": 2,
    "altura": 26,
    "desc": "Paredão maciço de costelas e crânios. Fonte e defesa.",
    "fbx": "militar_muralha_baluarte_era2.fbx",
    "vazio": 2,
    "ato": "Ato II · O Talho",
    "ordemCusto": 210
  },
  "lantern": {
    "id": "lantern",
    "nome": "Poste com Fogo",
    "cat": "natureza",
    "tipo": "objeto",
    "tomo": 2,
    "altura": 24,
    "desc": "Luminária de ferro fundido com chama crepitante.",
    "animado": true,
    "fbx": "prop_monolito_rocha_negra.fbx",
    "tipoLuz": "luminaria",
    "luz": [
      0,
      -21,
      34,
      "rgba(255,179,0,0.85)"
    ],
    "ato": "Ato II · O Talho",
    "ordemCusto": 210
  },
  "poi_nucleo_senhorial_era1_nv1": {
    "id": "poi_nucleo_senhorial_era1_nv1",
    "nome": "Núcleo Pioneiro I",
    "cat": "infra",
    "tipo": "predio",
    "tomo": 1,
    "altura": 52,
    "desc": "Coração do assentamento com fogueira senhorial e cofre inicial.",
    "footprint": "4x4",
    "pop": 2,
    "casta": "colono",
    "corCasta": "#10b981",
    "animado": true,
    "luz": [
      0,
      -14,
      38,
      "rgba(245,158,11,0.7)"
    ],
    "fbx": "poi_nucleo_senhorial_era1_nv1.fbx",
    "proximaEvolucao": "poi_nucleo_senhorial_era1_nv2",
    "custoEvolucao": {
      "madeira": 60,
      "carneOssos": 40,
      "essencia": 10
    },
    "ato": "Ato I · Floresta Negra",
    "ordemCusto": 216
  },
  "graveyard": {
    "id": "graveyard",
    "nome": "Cripta Ancestral",
    "cat": "natureza",
    "tipo": "objeto",
    "tomo": 2,
    "altura": 18,
    "desc": "Lápides e cruzes cobertas de líquen (+2 Almas).",
    "footprint": "3x3",
    "alma": 2,
    "vazio": 2,
    "fbx": "poi_cordilheira_espectros_1.fbx",
    "ato": "Ato II · O Talho",
    "ordemCusto": 222
  },
  "blacksmith": {
    "id": "blacksmith",
    "nome": "Forja Vulcânica",
    "cat": "refino",
    "tipo": "predio",
    "tomo": 2,
    "altura": 42,
    "desc": "Forja viva com brasas incandescentes e faíscas.",
    "footprint": "3x3",
    "chamine": [
      16,
      -28
    ],
    "faiscas": true,
    "animado": true,
    "fbx": "infra_morada_torre_vigia_era2.fbx",
    "luz": [
      0,
      -10,
      38,
      "rgba(255,140,40,0.65)"
    ],
    "ato": "Ato II · O Talho",
    "ordemCusto": 225
  },
  "infra_morada_torre_vigia_era2": {
    "id": "infra_morada_torre_vigia_era2",
    "nome": "Torre-Morada Senhorial II",
    "cat": "infra",
    "tipo": "predio",
    "tomo": 2,
    "altura": 42,
    "desc": "Torre residencial senhorial com ameias de tiro e câmara de mapa.",
    "fbx": "infra_morada_torre_vigia_era2.fbx",
    "ocultoNoCatalogo": true,
    "ato": "Ato II · O Talho",
    "ordemCusto": 225
  },
  "militar_muralha_baluarte_era2": {
    "id": "militar_muralha_baluarte_era2",
    "nome": "Muralha Colossal de Baluarte",
    "cat": "legiao",
    "tipo": "predio",
    "tomo": 2,
    "altura": 42,
    "desc": "Muralha colossal de silhares escuros encimada por parapeito de tiro.",
    "fbx": "militar_muralha_baluarte_era2.fbx",
    "ato": "Ato II · O Talho",
    "ordemCusto": 225,
    "ocultoNoCatalogo": true
  },
  "militar_portico_levadico_aberto_era2": {
    "id": "militar_portico_levadico_aberto_era2",
    "nome": "Pórtico Imperial Aberto (Era II)",
    "cat": "legiao",
    "tipo": "predio",
    "tomo": 2,
    "altura": 42,
    "desc": "Grande pórtico imperial de arco pleno aberto para passagem das tropas.",
    "fbx": "militar_portico_levadico_aberto_era2.fbx",
    "ato": "Ato II · O Talho",
    "ordemCusto": 225,
    "ocultoNoCatalogo": true
  },
  "militar_portico_levadico_fechado_era2": {
    "id": "militar_portico_levadico_fechado_era2",
    "nome": "Portão Blindado de Ferro (Era II)",
    "cat": "legiao",
    "tipo": "predio",
    "tomo": 2,
    "altura": 42,
    "desc": "Grade levadiça blindada em ferro negro hermeticamente selada.",
    "fbx": "militar_portico_levadico_fechado_era2.fbx",
    "ato": "Ato II · O Talho",
    "ordemCusto": 225
  },
  "militar_torreao_muralha_era2": {
    "id": "militar_torreao_muralha_era2",
    "nome": "Baluarte Cilíndrico (Era II)",
    "cat": "legiao",
    "tipo": "predio",
    "tomo": 2,
    "altura": 42,
    "desc": "Baluarte cilíndrico impenetrável projetado para resistir a catapultas e magias.",
    "fbx": "militar_torreao_muralha_era2.fbx",
    "ato": "Ato II · O Talho",
    "ordemCusto": 225,
    "ocultoNoCatalogo": true
  },
  "refino_moinho_arcano_era2": {
    "id": "refino_moinho_arcano_era2",
    "nome": "Moinho Arcano do Vazio",
    "cat": "refino",
    "tipo": "predio",
    "tomo": 2,
    "altura": 42,
    "desc": "Moinho automatizado impulsionado pelas correntes etéreas do Vazio.",
    "fbx": "refino_moinho_arcano_era2.fbx",
    "ato": "Ato II · O Talho",
    "ordemCusto": 225
  },
  "poi_circulo_runico_nexus_era2": {
    "id": "poi_circulo_runico_nexus_era2",
    "nome": "Círculo Rúnico do Nexus",
    "cat": "magic",
    "tipo": "predio",
    "tomo": 2,
    "altura": 42,
    "desc": "Muralhas rúnicas pulsantes que contêm a radiação cósmica do Nexus.",
    "fbx": "poi_circulo_runico_nexus_era2.fbx",
    "alma": 3,
    "ocultoNoCatalogo": true,
    "ato": "Ato II · O Talho",
    "ordemCusto": 243
  },
  "recurso_jazida_pedra_vazio_2": {
    "id": "recurso_jazida_pedra_vazio_2",
    "nome": "Pedreira de Granito Negro II",
    "cat": "natureza",
    "tipo": "objeto",
    "tomo": 2,
    "altura": 48,
    "desc": "Pedreira ativa de granito escuro propício para fundações.",
    "fbx": "recurso_jazida_pedra_vazio_2.fbx",
    "proximaEvolucao": "recurso_jazida_pedra_vazio_3",
    "custoEvolucao": {
      "madeira": 40,
      "carneOssos": 20,
      "essencia": 5
    },
    "ocultoNoCatalogo": true,
    "ato": "Ato II · O Talho",
    "ordemCusto": 253
  },
  "recurso_jazida_ouro_almas_2": {
    "id": "recurso_jazida_ouro_almas_2",
    "nome": "Jazida de Pirita das Almas II",
    "cat": "natureza",
    "tipo": "objeto",
    "tomo": 2,
    "altura": 48,
    "desc": "Afloramento de pepitas de ouro corrompido prontas para lavra.",
    "fbx": "recurso_jazida_ouro_almas_2.fbx",
    "proximaEvolucao": "recurso_jazida_ouro_almas_3",
    "custoEvolucao": {
      "madeira": 40,
      "carneOssos": 25,
      "essencia": 5
    },
    "ocultoNoCatalogo": true,
    "ato": "Ato II · O Talho",
    "ordemCusto": 256
  },
  "stockpile": {
    "id": "stockpile",
    "nome": "Câmara dos Despojos",
    "cat": "infra",
    "tipo": "predio",
    "tomo": 2,
    "altura": 34,
    "desc": "Armazenamento logístico (+5 Provisões).",
    "footprint": "2x2",
    "fbx": "infra_camara_despojos_era1_nv1.fbx",
    "proximaEvolucao": "infra_camara_despojos_era1_nv2",
    "custoEvolucao": {
      "madeira": 35,
      "carneOssos": 20,
      "essencia": 0
    },
    "ato": "Ato II · O Talho",
    "ordemCusto": 258
  },
  "infra_campo_cultivo_terroso_nv2": {
    "id": "infra_campo_cultivo_terroso_nv2",
    "nome": "Canteiro Estígio II",
    "cat": "infra",
    "tipo": "objeto",
    "tomo": 2,
    "altura": 48,
    "desc": "Canteiro organizado com canais de irrigação de água estígia.",
    "fbx": "infra_campo_cultivo_terroso_nv2.fbx",
    "proximaEvolucao": "infra_campo_cultivo_terroso_nv3",
    "custoEvolucao": {
      "madeira": 50,
      "carneOssos": 30,
      "essencia": 5
    },
    "ocultoNoCatalogo": true,
    "ato": "Ato II · O Talho",
    "ordemCusto": 265
  },
  "sawmill": {
    "id": "sawmill",
    "nome": "Câmara Rúnica",
    "cat": "refino",
    "tipo": "predio",
    "tomo": 2,
    "altura": 46,
    "desc": "Forja rúnica onde a matéria-prima é refinada sob calor místico.",
    "footprint": "3x3",
    "casta": "forjador",
    "corCasta": "#ea580c",
    "chamine": [
      16,
      -28
    ],
    "faiscas": true,
    "animado": true,
    "glb": "packs/ato1_floresta/infra/sawmill.glb",
    "fbx": "packs/ato1_floresta/infra/sawmill.glb",
    "luz": [
      0,
      -10,
      38,
      "rgba(234,88,12,0.7)"
    ],
    "proximaEvolucao": "blacksmith",
    "custoEvolucao": {
      "madeira": 45,
      "carneOssos": 25,
      "essencia": 5
    },
    "ato": "Ato II · O Talho",
    "ordemCusto": 274
  },
  "tower": {
    "id": "tower",
    "nome": "Torre de Obsidiana",
    "cat": "infra",
    "tipo": "predio",
    "tomo": 2,
    "altura": 68,
    "desc": "Vigia fortificada com ameias (+1 Vigia).",
    "footprint": "2x2",
    "pop": 1,
    "casta": "guarda",
    "corCasta": "#94a3b8",
    "glb": "packs/ato1_floresta/infra/torre_vigia_floresta.glb",
    "fbx": "packs/ato1_floresta/infra/torre_vigia_floresta.glb",
    "proximaEvolucao": "poi_torre_vigia_obsidiana_era1_nv2",
    "custoEvolucao": {
      "madeira": 40,
      "carneOssos": 25,
      "essencia": 5
    },
    "ato": "Ato II · O Talho",
    "ordemCusto": 279
  },
  "butcher_table": {
    "id": "butcher_table",
    "nome": "Talho dos Exumados",
    "cat": "refino",
    "tipo": "predio",
    "tomo": 2,
    "altura": 44,
    "desc": "Desperta o Ceifador (Tier 2)! Órgão visceral de dissecção de corpos em Carne & Ossos (+50% de eficácia).",
    "footprint": "3x3",
    "casta": "esfolador",
    "corCasta": "#dc2626",
    "chamine": [
      14,
      -30
    ],
    "faiscas": true,
    "fbx": "infra_granja_visceral_era1_nv2.fbx",
    "luz": [
      0,
      -12,
      34,
      "rgba(220,38,38,0.7)"
    ],
    "proximaEvolucao": "infra_granja_visceral_era1_nv3",
    "custoEvolucao": {
      "madeira": 50,
      "carneOssos": 30,
      "essencia": 5
    },
    "ato": "Ato II · O Talho",
    "ordemCusto": 280
  },
  "comercio_bazar_escombros_era1_nv2": {
    "id": "comercio_bazar_escombros_era1_nv2",
    "nome": "Feira dos Forasteiros II",
    "cat": "infra",
    "tipo": "predio",
    "tomo": 2,
    "altura": 48,
    "desc": "Bazar estruturado em madeira com bancadas de mercadores forasteiros.",
    "fbx": "comercio_bazar_escombros_era1_nv2.fbx",
    "proximaEvolucao": "comercio_bazar_escombros_era1_nv3",
    "custoEvolucao": {
      "madeira": 50,
      "carneOssos": 30,
      "essencia": 5
    },
    "ocultoNoCatalogo": true,
    "ato": "Ato II · O Talho",
    "ordemCusto": 280
  },
  "comercio_porto_pesqueiro_era1_nv2": {
    "id": "comercio_porto_pesqueiro_era1_nv2",
    "nome": "Cais dos Ceifadores II",
    "cat": "aguas",
    "tipo": "predio",
    "tomo": 2,
    "altura": 48,
    "desc": "Porto fortificado com guindastes de corda e armazéns náuticos.",
    "fbx": "comercio_porto_pesqueiro_era1_nv2.fbx",
    "proximaEvolucao": "comercio_porto_pesqueiro_era1_nv3",
    "custoEvolucao": {
      "madeira": 50,
      "carneOssos": 30,
      "essencia": 5
    },
    "ocultoNoCatalogo": true,
    "ato": "Ato II · O Talho",
    "ordemCusto": 280
  },
  "infra_granja_visceral_era1_nv2": {
    "id": "infra_granja_visceral_era1_nv2",
    "nome": "Granja de Secagem II",
    "cat": "infra",
    "tipo": "predio",
    "tomo": 2,
    "altura": 48,
    "desc": "Granja rural com estábulo anexo e secador de fardos.",
    "fbx": "infra_granja_visceral_era1_nv2.fbx",
    "proximaEvolucao": "infra_granja_visceral_era1_nv3",
    "custoEvolucao": {
      "madeira": 50,
      "carneOssos": 30,
      "essencia": 5
    },
    "ocultoNoCatalogo": true,
    "ato": "Ato II · O Talho",
    "ordemCusto": 280
  },
  "windmill": {
    "id": "windmill",
    "nome": "Moinho de Trigo",
    "cat": "refino",
    "tipo": "predio",
    "tomo": 2,
    "altura": 56,
    "desc": "Moinho com pás giratórias contínuas (+5 Provisões).",
    "fbx": "refino_moinho_vento_era1.fbx",
    "animado": true,
    "proximaEvolucao": "refino_moinho_arcano_era2",
    "custoEvolucao": {
      "madeira": 55,
      "carneOssos": 30,
      "essencia": 10
    },
    "ato": "Ato II · O Talho",
    "ordemCusto": 290
  },
  "infra_camara_despojos_era1_nv2": {
    "id": "infra_camara_despojos_era1_nv2",
    "nome": "Armazém Murado II",
    "cat": "infra",
    "tipo": "predio",
    "tomo": 2,
    "altura": 42,
    "desc": "Galpão protegido por paredes de pedra (+10 Provisões).",
    "fbx": "infra_camara_despojos_era1_nv2.fbx",
    "proximaEvolucao": "infra_camara_relicario_era2_nv1",
    "custoEvolucao": {
      "madeira": 55,
      "carneOssos": 35,
      "essencia": 10
    },
    "ocultoNoCatalogo": true,
    "ato": "Ato II · O Talho",
    "ordemCusto": 294
  },
  "infra_cela_habitacao_tipo2_era1_nv2": {
    "id": "infra_cela_habitacao_tipo2_era1_nv2",
    "nome": "Morada dos Artífices II",
    "cat": "infra",
    "tipo": "predio",
    "tomo": 2,
    "altura": 48,
    "desc": "Moradia de artífice ampliada com sótão para ferramentas.",
    "fbx": "infra_cela_habitacao_tipo2_era1_nv2.fbx",
    "pop": 2,
    "proximaEvolucao": "infra_cela_habitacao_tipo2_era1_nv3",
    "custoEvolucao": {
      "madeira": 50,
      "carneOssos": 30,
      "essencia": 5
    },
    "ocultoNoCatalogo": true,
    "ato": "Ato II · O Talho",
    "ordemCusto": 296
  },
  "infra_cela_habitacao_tipo3_era1_nv2": {
    "id": "infra_cela_habitacao_tipo3_era1_nv2",
    "nome": "Chalé de Ardósia II",
    "cat": "infra",
    "tipo": "predio",
    "tomo": 2,
    "altura": 48,
    "desc": "Chalé fortificado com telhas de ardósia negra.",
    "fbx": "infra_cela_habitacao_tipo3_era1_nv2.fbx",
    "pop": 2,
    "proximaEvolucao": "infra_cela_habitacao_tipo3_era1_nv3",
    "custoEvolucao": {
      "madeira": 50,
      "carneOssos": 30,
      "essencia": 5
    },
    "ocultoNoCatalogo": true,
    "ato": "Ato II · O Talho",
    "ordemCusto": 296
  },
  "infra_granja_visceral_era1_nv2_trigo": {
    "id": "infra_granja_visceral_era1_nv2_trigo",
    "nome": "Granja Expandida II",
    "cat": "infra",
    "tipo": "predio",
    "tomo": 2,
    "altura": 46,
    "desc": "Silos de madeira escura com vasta seara cultivada (+6 Provisões).",
    "fbx": "infra_granja_visceral_era1_nv2_trigo.fbx",
    "proximaEvolucao": "infra_herdade_abissal_era2_nv1_trigo",
    "custoEvolucao": {
      "madeira": 60,
      "carneOssos": 35,
      "essencia": 10
    },
    "ocultoNoCatalogo": true,
    "ato": "Ato II · O Talho",
    "ordemCusto": 296
  },
  "corrupted_soil": {
    "id": "corrupted_soil",
    "nome": "Solo Abissal (Ato III)",
    "cat": "terrenos",
    "tipo": "terreno",
    "tomo": 3,
    "desc": "Terra escura com fissuras de energia carmesim e matéria do Vazio.",
    "vazio": 2,
    "ato": "Ato III · Pântano da Peste",
    "ordemCusto": 300
  },
  "infra_cela_habitacao_tipo1_era1_nv2": {
    "id": "infra_cela_habitacao_tipo1_era1_nv2",
    "nome": "Cela Enxaimel II",
    "cat": "infra",
    "tipo": "predio",
    "tomo": 2,
    "altura": 40,
    "desc": "Habitação reforçada (+2 Colonos). Substitui a cela rústica.",
    "pop": 2,
    "casta": "colono",
    "corCasta": "#10b981",
    "chamine": [
      16,
      -26
    ],
    "fbx": "infra_cela_habitacao_tipo1_era1_nv2.fbx",
    "proximaEvolucao": "infra_mansao_abissal_tipo1_era2_nv1",
    "custoEvolucao": {
      "madeira": 50,
      "carneOssos": 30,
      "essencia": 10
    },
    "ocultoNoCatalogo": true,
    "ato": "Ato II · O Talho",
    "ordemCusto": 304
  },
  "comercio_entreposto_almas_era2_nv1": {
    "id": "comercio_entreposto_almas_era2_nv1",
    "nome": "Entreposto das Almas I",
    "cat": "infra",
    "tipo": "predio",
    "tomo": 2,
    "altura": 42,
    "desc": "Feira nobre de pedras preciosas, pergaminhos e essências destiladas.",
    "fbx": "comercio_entreposto_almas_era2_nv1.fbx",
    "proximaEvolucao": "comercio_entreposto_almas_era2_nv2",
    "custoEvolucao": {
      "madeira": 60,
      "carneOssos": 40,
      "essencia": 15
    },
    "ato": "Ato II · O Talho",
    "ordemCusto": 308
  },
  "comercio_porto_abissal_era2_nv1": {
    "id": "comercio_porto_abissal_era2_nv1",
    "nome": "Doca das Galés Espectrais I",
    "cat": "aguas",
    "tipo": "predio",
    "tomo": 2,
    "altura": 42,
    "desc": "Doca de pedra polida capaz de ancorar galés espectrais.",
    "fbx": "comercio_porto_abissal_era2_nv1.fbx",
    "proximaEvolucao": "comercio_porto_abissal_era2_nv2",
    "custoEvolucao": {
      "madeira": 60,
      "carneOssos": 40,
      "essencia": 15
    },
    "ato": "Ato II · O Talho",
    "ordemCusto": 308
  },
  "infra_herdade_abissal_era2_nv1": {
    "id": "infra_herdade_abissal_era2_nv1",
    "nome": "Herdade das Fendas I",
    "cat": "infra",
    "tipo": "predio",
    "tomo": 2,
    "altura": 42,
    "desc": "Herdade de pedra com técnicas avançadas de cultivo nas fendas.",
    "fbx": "infra_herdade_abissal_era2_nv1.fbx",
    "proximaEvolucao": "infra_herdade_abissal_era2_nv2",
    "custoEvolucao": {
      "madeira": 60,
      "carneOssos": 40,
      "essencia": 15
    },
    "ato": "Ato II · O Talho",
    "ordemCusto": 308
  },
  "infra_campo_cultivo_terroso_nv3": {
    "id": "infra_campo_cultivo_terroso_nv3",
    "nome": "Lavoura de Cinzas III",
    "cat": "infra",
    "tipo": "objeto",
    "tomo": 3,
    "altura": 54,
    "desc": "Solo arável denso de alto rendimento com cerca perimetral.",
    "fbx": "infra_campo_cultivo_terroso_nv3.fbx",
    "ocultoNoCatalogo": true,
    "ato": "Ato III · Pântano da Peste",
    "ordemCusto": 310
  },
  "militar_bastilha_flecheiros_era1_nv2": {
    "id": "militar_bastilha_flecheiros_era1_nv2",
    "nome": "Bastilha Reforçada II",
    "cat": "legiao",
    "tipo": "predio",
    "tomo": 2,
    "altura": 48,
    "desc": "Torreão de balistas com miras ampliadas contra invasores.",
    "pop": 2,
    "casta": "guarda",
    "corCasta": "#cbd5e1",
    "fbx": "militar_bastilha_flecheiros_era1_nv2.fbx",
    "proximaEvolucao": "militar_baluarte_espectral_era2_nv1",
    "custoEvolucao": {
      "madeira": 55,
      "carneOssos": 35,
      "essencia": 10
    },
    "ocultoNoCatalogo": true,
    "ato": "Ato II · O Talho",
    "ordemCusto": 310
  },
  "recurso_jazida_ouro_almas_3": {
    "id": "recurso_jazida_ouro_almas_3",
    "nome": "Mina Real de Ouro das Almas III",
    "cat": "natureza",
    "tipo": "objeto",
    "tomo": 3,
    "altura": 54,
    "desc": "Rica mina a céu aberto de veios dourados cintilantes.",
    "fbx": "recurso_jazida_ouro_almas_3.fbx",
    "ocultoNoCatalogo": true,
    "ato": "Ato III · Pântano da Peste",
    "ordemCusto": 310
  },
  "recurso_jazida_pedra_vazio_3": {
    "id": "recurso_jazida_pedra_vazio_3",
    "nome": "Maciço de Cantaria Abissal III",
    "cat": "natureza",
    "tipo": "objeto",
    "tomo": 3,
    "altura": 54,
    "desc": "Maciço rochoso denso rico em blocos de cantaria militar.",
    "fbx": "recurso_jazida_pedra_vazio_3.fbx",
    "ocultoNoCatalogo": true,
    "ato": "Ato III · Pântano da Peste",
    "ordemCusto": 310
  },
  "void_gate": {
    "id": "void_gate",
    "nome": "Portal das Fendas",
    "cat": "legiao",
    "tipo": "objeto",
    "tomo": 3,
    "altura": 38,
    "desc": "Arcada interplanar guardada pela Vontade do Lorde.",
    "footprint": "3x3",
    "animado": true,
    "fbx": "militar_portico_levadico_aberto_era2.fbx",
    "luz": [
      0,
      -16,
      40,
      "rgba(168,85,247,0.7)"
    ],
    "vazio": 10,
    "ato": "Ato III · Pântano da Peste",
    "ordemCusto": 310
  },
  "fountain": {
    "id": "fountain",
    "nome": "Fonte das Almas",
    "cat": "natureza",
    "tipo": "objeto",
    "tomo": 3,
    "altura": 26,
    "desc": "Monumento imperial com jorro d'água cristalina (+1 Alma).",
    "animado": true,
    "alma": 1,
    "fbx": "poi_circulo_runico_nexus_era2.fbx",
    "ato": "Ato III · Pântano da Peste",
    "ordemCusto": 316
  },
  "poi_maravilha_ancestral_era1_nv2": {
    "id": "poi_maravilha_ancestral_era1_nv2",
    "nome": "Colunata Ciclópea dos Antigos II",
    "cat": "magic",
    "tipo": "predio",
    "tomo": 2,
    "altura": 48,
    "desc": "Estrutura colossal em ascensão com colunatas ciclópeas e pirâmide de degraus.",
    "fbx": "poi_maravilha_ancestral_era1_nv2.fbx",
    "alma": 6,
    "proximaEvolucao": "poi_maravilha_ancestral_era1_nv3",
    "custoEvolucao": {
      "madeira": 50,
      "carneOssos": 30,
      "essencia": 5
    },
    "ocultoNoCatalogo": true,
    "ato": "Ato II · O Talho",
    "ordemCusto": 316
  },
  "poi_torre_vigia_obsidiana_era1_nv2": {
    "id": "poi_torre_vigia_obsidiana_era1_nv2",
    "nome": "Torre de Obsidiana II",
    "cat": "infra",
    "tipo": "predio",
    "tomo": 2,
    "altura": 60,
    "desc": "Torre de pedra negra com tocha de aviso acesa (+1 Vigia).",
    "pop": 1,
    "casta": "guarda",
    "corCasta": "#94a3b8",
    "animado": true,
    "luz": [
      0,
      -42,
      38,
      "rgba(245,158,11,0.7)"
    ],
    "fbx": "poi_torre_vigia_obsidiana_era1_nv2.fbx",
    "proximaEvolucao": "poi_torre_vigilante_espectro_era2_nv1",
    "custoEvolucao": {
      "madeira": 60,
      "carneOssos": 40,
      "essencia": 15
    },
    "ocultoNoCatalogo": true,
    "ato": "Ato II · O Talho",
    "ordemCusto": 316
  },
  "worship_totem": {
    "id": "worship_totem",
    "nome": "Totem de Adoração",
    "cat": "magic",
    "tipo": "objeto",
    "tomo": 3,
    "altura": 26,
    "desc": "Âncora rúnica contra as fendas do Vazio (+2 Almas).",
    "animado": true,
    "fbx": "prop_monolito_rocha_negra.fbx",
    "luz": [
      0,
      -14,
      28,
      "rgba(34,211,238,0.7)"
    ],
    "alma": 2,
    "ato": "Ato III · Pântano da Peste",
    "ordemCusto": 322
  },
  "comercio_bazar_escombros_era1_nv3": {
    "id": "comercio_bazar_escombros_era1_nv3",
    "nome": "Mercado da Alfândega III",
    "cat": "infra",
    "tipo": "predio",
    "tomo": 3,
    "altura": 54,
    "desc": "Grande praça de mercado coberta com balança de escambo e alfândega.",
    "fbx": "comercio_bazar_escombros_era1_nv3.fbx",
    "ocultoNoCatalogo": true,
    "ato": "Ato III · Pântano da Peste",
    "ordemCusto": 325
  },
  "comercio_entreposto_almas_era2_nv3": {
    "id": "comercio_entreposto_almas_era2_nv3",
    "nome": "Câmara do Tributo Abissal III",
    "cat": "infra",
    "tipo": "predio",
    "tomo": 3,
    "altura": 54,
    "desc": "Câmara do Tesouro e Mercado Central onde o Lorde taxa todo comércio.",
    "fbx": "comercio_entreposto_almas_era2_nv3.fbx",
    "ocultoNoCatalogo": true,
    "ato": "Ato III · Pântano da Peste",
    "ordemCusto": 325
  },
  "comercio_porto_abissal_era2_nv3": {
    "id": "comercio_porto_abissal_era2_nv3",
    "nome": "Empório Marítimo das Sombras III",
    "cat": "aguas",
    "tipo": "predio",
    "tomo": 3,
    "altura": 54,
    "desc": "Empório marítimo das sombras dominando as vias navegáveis do Abismo.",
    "fbx": "comercio_porto_abissal_era2_nv3.fbx",
    "ocultoNoCatalogo": true,
    "ato": "Ato III · Pântano da Peste",
    "ordemCusto": 325
  },
  "comercio_porto_pesqueiro_era1_nv3": {
    "id": "comercio_porto_pesqueiro_era1_nv3",
    "nome": "Porto Fluvial de Brasas III",
    "cat": "aguas",
    "tipo": "predio",
    "tomo": 3,
    "altura": 54,
    "desc": "Complexo portuário fluvial com quebra-mar de pedregulhos e farol de brasa.",
    "fbx": "comercio_porto_pesqueiro_era1_nv3.fbx",
    "ocultoNoCatalogo": true,
    "ato": "Ato III · Pântano da Peste",
    "ordemCusto": 325
  },
  "infra_camara_despojos_era1_nv3": {
    "id": "infra_camara_despojos_era1_nv3",
    "nome": "Fortaleza Logística de Despojos III",
    "cat": "infra",
    "tipo": "predio",
    "tomo": 3,
    "altura": 54,
    "desc": "Complexo logístico fortificado para estoques de provisões e troféus.",
    "fbx": "infra_camara_despojos_era1_nv3.fbx",
    "ocultoNoCatalogo": true,
    "ato": "Ato III · Pântano da Peste",
    "ordemCusto": 325
  },
  "infra_camara_relicario_era2_nv3": {
    "id": "infra_camara_relicario_era2_nv3",
    "nome": "Cofre Imperial do Abismo III",
    "cat": "infra",
    "tipo": "predio",
    "tomo": 3,
    "altura": 54,
    "desc": "Cofre imperial sagrado abrigando a riqueza e essência de toda a província.",
    "fbx": "infra_camara_relicario_era2_nv3.fbx",
    "ocultoNoCatalogo": true,
    "ato": "Ato III · Pântano da Peste",
    "ordemCusto": 325
  },
  "infra_granja_visceral_era1_nv3": {
    "id": "infra_granja_visceral_era1_nv3",
    "nome": "Granja Senhorial III",
    "cat": "infra",
    "tipo": "predio",
    "tomo": 3,
    "altura": 54,
    "desc": "Fazenda senhorial completa com silos de madeira escura.",
    "fbx": "infra_granja_visceral_era1_nv3.fbx",
    "ocultoNoCatalogo": true,
    "ato": "Ato III · Pântano da Peste",
    "ordemCusto": 325
  },
  "infra_granja_visceral_era1_nv3_trigo": {
    "id": "infra_granja_visceral_era1_nv3_trigo",
    "nome": "Granja de Trigo Carmesim III",
    "cat": "infra",
    "tipo": "predio",
    "tomo": 3,
    "altura": 54,
    "desc": "Fazenda senhorial com vasta seara em plena maturação.",
    "fbx": "infra_granja_visceral_era1_nv3_trigo.fbx",
    "ocultoNoCatalogo": true,
    "ato": "Ato III · Pântano da Peste",
    "ordemCusto": 325
  },
  "infra_herdade_abissal_era2_nv3": {
    "id": "infra_herdade_abissal_era2_nv3",
    "nome": "Complexo Agrário Abissal III",
    "cat": "infra",
    "tipo": "predio",
    "tomo": 3,
    "altura": 54,
    "desc": "Complexo agrário magisterial garantindo a abundância do império.",
    "fbx": "infra_herdade_abissal_era2_nv3.fbx",
    "ocultoNoCatalogo": true,
    "ato": "Ato III · Pântano da Peste",
    "ordemCusto": 325
  },
  "infra_herdade_abissal_era2_nv3_trigo": {
    "id": "infra_herdade_abissal_era2_nv3_trigo",
    "nome": "Seara Primordial Abissal III",
    "cat": "infra",
    "tipo": "predio",
    "tomo": 3,
    "altura": 54,
    "desc": "Campos majestosos com trigo primordial sob proteção arcana.",
    "fbx": "infra_herdade_abissal_era2_nv3_trigo.fbx",
    "ocultoNoCatalogo": true,
    "ato": "Ato III · Pântano da Peste",
    "ordemCusto": 325
  },
  "infra_mansao_abissal_tipo2_era2_nv1": {
    "id": "infra_mansao_abissal_tipo2_era2_nv1",
    "nome": "Solar de Calcário I",
    "cat": "infra",
    "tipo": "predio",
    "tomo": 2,
    "altura": 42,
    "desc": "Morada senhorial de dois pisos talhada em calcário cinzento.",
    "fbx": "infra_mansao_abissal_tipo2_era2_nv1.fbx",
    "pop": 3,
    "proximaEvolucao": "infra_mansao_abissal_tipo2_era2_nv2",
    "custoEvolucao": {
      "madeira": 60,
      "carneOssos": 40,
      "essencia": 15
    },
    "ato": "Ato II · O Talho",
    "ordemCusto": 332
  },
  "infra_mansao_abissal_tipo3_era2_nv1": {
    "id": "infra_mansao_abissal_tipo3_era2_nv1",
    "nome": "Residência dos Pináculos I",
    "cat": "infra",
    "tipo": "predio",
    "tomo": 2,
    "altura": 42,
    "desc": "Residência fortificada com pináculos e brasão esculpido.",
    "fbx": "infra_mansao_abissal_tipo3_era2_nv1.fbx",
    "pop": 3,
    "proximaEvolucao": "infra_mansao_abissal_tipo3_era2_nv2",
    "custoEvolucao": {
      "madeira": 60,
      "carneOssos": 40,
      "essencia": 15
    },
    "ato": "Ato II · O Talho",
    "ordemCusto": 332
  },
  "militar_caserna_legiao_era1_nv2": {
    "id": "militar_caserna_legiao_era1_nv2",
    "nome": "Caserna Blindada II",
    "cat": "legiao",
    "tipo": "predio",
    "tomo": 2,
    "altura": 50,
    "desc": "Posto militar com armaria de ferro (+3 Guardas veteranos).",
    "pop": 3,
    "casta": "guarda",
    "corCasta": "#cbd5e1",
    "fbx": "militar_caserna_legiao_era1_nv2.fbx",
    "proximaEvolucao": "militar_guarnicao_abissal_era2_nv1",
    "custoEvolucao": {
      "madeira": 60,
      "carneOssos": 40,
      "essencia": 15
    },
    "ocultoNoCatalogo": true,
    "ato": "Ato II · O Talho",
    "ordemCusto": 332
  },
  "soul_well": {
    "id": "soul_well",
    "nome": "Poço de Almas",
    "cat": "magic",
    "tipo": "objeto",
    "tomo": 3,
    "altura": 24,
    "desc": "Vórtice espectral de onde emana a essência pura (+4 Almas).",
    "animado": true,
    "fbx": "poi_circulo_runico_nexus_era2.fbx",
    "luz": [
      0,
      -8,
      32,
      "rgba(34,211,238,0.65)"
    ],
    "alma": 4,
    "ato": "Ato III · Pântano da Peste",
    "ordemCusto": 334
  },
  "blood_altar": {
    "id": "blood_altar",
    "nome": "Altar de Sacrifícios",
    "cat": "magic",
    "tipo": "objeto",
    "tomo": 3,
    "altura": 28,
    "desc": "Piscina de Sangue primordial (+5 Almas, canalização cósmica).",
    "animado": true,
    "fbx": "poi_circulo_monolitico_maravilha_era1.fbx",
    "luz": [
      0,
      -10,
      36,
      "rgba(220,38,38,0.75)"
    ],
    "alma": 5,
    "vazio": 8,
    "ato": "Ato III · Pântano da Peste",
    "ordemCusto": 340
  },
  "militar_bastilha_flecheiros_era1_nv3": {
    "id": "militar_bastilha_flecheiros_era1_nv3",
    "nome": "Bastilha de Flecheiros III",
    "cat": "legiao",
    "tipo": "predio",
    "tomo": 3,
    "altura": 54,
    "desc": "Reduto de tiro com ameias defensivas e fendas de flechas envenenadas.",
    "fbx": "militar_bastilha_flecheiros_era1_nv3.fbx",
    "pop": 2,
    "ocultoNoCatalogo": true,
    "ato": "Ato III · Pântano da Peste",
    "ordemCusto": 341
  },
  "poi_torre_vigia_obsidiana_era1_nv3": {
    "id": "poi_torre_vigia_obsidiana_era1_nv3",
    "nome": "Mirante de Obsidiana III",
    "cat": "legiao",
    "tipo": "predio",
    "tomo": 3,
    "altura": 54,
    "desc": "Mirante militar elevado com parapeitos dentados e cesto de atirador.",
    "fbx": "poi_torre_vigia_obsidiana_era1_nv3.fbx",
    "pop": 2,
    "ocultoNoCatalogo": true,
    "ato": "Ato III · Pântano da Peste",
    "ordemCusto": 341
  },
  "poi_maravilha_ancestral_era1_nv1": {
    "id": "poi_maravilha_ancestral_era1_nv1",
    "nome": "Maravilha: Colunata dos Antigos",
    "cat": "magic",
    "tipo": "predio",
    "tomo": 2,
    "altura": 84,
    "desc": "Megalítico monumento consagrado à sobrevivência imortal contra o abismo (+10 Almas).",
    "alma": 10,
    "animado": true,
    "luz": [
      0,
      -38,
      60,
      "rgba(245,158,11,0.8)"
    ],
    "fbx": "poi_maravilha_ancestral_era1_nv1.fbx",
    "proximaEvolucao": "poi_maravilha_ancestral_era1_nv2",
    "custoEvolucao": {
      "madeira": 50,
      "carneOssos": 30,
      "essencia": 10
    },
    "ato": "Ato II · O Talho",
    "ordemCusto": 348
  },
  "infra_cela_habitacao_tipo1_era1_nv3": {
    "id": "infra_cela_habitacao_tipo1_era1_nv3",
    "nome": "Chalé Nobre Enxaimel III",
    "cat": "infra",
    "tipo": "predio",
    "tomo": 3,
    "altura": 54,
    "desc": "Cottage aconchegante com mansarda e reforços de madeira nobre.",
    "fbx": "infra_cela_habitacao_tipo1_era1_nv3.fbx",
    "pop": 3,
    "ocultoNoCatalogo": true,
    "ato": "Ato III · Pântano da Peste",
    "ordemCusto": 349
  },
  "infra_cela_habitacao_tipo2_era1_nv3": {
    "id": "infra_cela_habitacao_tipo2_era1_nv3",
    "nome": "Solar dos Artífices III",
    "cat": "infra",
    "tipo": "predio",
    "tomo": 3,
    "altura": 54,
    "desc": "Residência abastada com sacada de vigia e alvenaria pesada.",
    "fbx": "infra_cela_habitacao_tipo2_era1_nv3.fbx",
    "pop": 3,
    "ocultoNoCatalogo": true,
    "ato": "Ato III · Pântano da Peste",
    "ordemCusto": 349
  },
  "infra_cela_habitacao_tipo3_era1_nv3": {
    "id": "infra_cela_habitacao_tipo3_era1_nv3",
    "nome": "Casa Colonial de Pedra III",
    "cat": "infra",
    "tipo": "predio",
    "tomo": 3,
    "altura": 54,
    "desc": "Casa nobre colonial com portal de pedra lavrada.",
    "fbx": "infra_cela_habitacao_tipo3_era1_nv3.fbx",
    "pop": 3,
    "ocultoNoCatalogo": true,
    "ato": "Ato III · Pântano da Peste",
    "ordemCusto": 349
  },
  "militar_caserna_legiao_era1_nv3": {
    "id": "militar_caserna_legiao_era1_nv3",
    "nome": "Caserna Blindada III",
    "cat": "legiao",
    "tipo": "predio",
    "tomo": 3,
    "altura": 54,
    "desc": "Guarnição veterana blindada para soldados da Legião Imortal.",
    "fbx": "militar_caserna_legiao_era1_nv3.fbx",
    "pop": 3,
    "ocultoNoCatalogo": true,
    "ato": "Ato III · Pântano da Peste",
    "ordemCusto": 349
  },
  "poi_torre_vigilante_espectro_era2_nv3": {
    "id": "poi_torre_vigilante_espectro_era2_nv3",
    "nome": "Agulha da Chama Perpétua III",
    "cat": "legiao",
    "tipo": "predio",
    "tomo": 3,
    "altura": 54,
    "desc": "Agulha de observação astral coroada com chama perpétua de almas.",
    "fbx": "poi_torre_vigilante_espectro_era2_nv3.fbx",
    "pop": 3,
    "ocultoNoCatalogo": true,
    "ato": "Ato III · Pântano da Peste",
    "ordemCusto": 349
  },
  "crypt": {
    "id": "crypt",
    "nome": "Cripta de Ossos",
    "cat": "legiao",
    "tipo": "predio",
    "tomo": 3,
    "altura": 48,
    "desc": "Tumba militar profana. Desperta guardiões e reforça os abrigos.",
    "pop": 4,
    "casta": "falange",
    "corCasta": "#e2e8f0",
    "fbx": "poi_mina_extracao_carvao_e_ossos.fbx",
    "luz": [
      0,
      -18,
      38,
      "rgba(74,222,128,0.65)"
    ],
    "ato": "Ato III · Pântano da Peste",
    "ordemCusto": 357
  },
  "militar_baluarte_espectral_era2_nv3": {
    "id": "militar_baluarte_espectral_era2_nv3",
    "nome": "Baluarte Espectral Supremo III",
    "cat": "legiao",
    "tipo": "predio",
    "tomo": 3,
    "altura": 54,
    "desc": "Cidadela de artilharia espectral suprema da legião abissal.",
    "fbx": "militar_baluarte_espectral_era2_nv3.fbx",
    "pop": 4,
    "ocultoNoCatalogo": true,
    "ato": "Ato III · Pântano da Peste",
    "ordemCusto": 357
  },
  "gate": {
    "id": "gate",
    "nome": "Portão Nobre de Ferro",
    "cat": "legiao",
    "tipo": "objeto",
    "tomo": 3,
    "altura": 32,
    "glb": "packs/ato2_talho/infra/iron_gate.glb",
    "fbx": "packs/ato2_talho/infra/iron_gate.glb",
    "desc": "Arcada de granito com grade levadiça levada pela legião.",
    "proximaEvolucao": "militar_portico_levadico_aberto_era2",
    "custoEvolucao": {
      "madeira": 45,
      "carneOssos": 25,
      "essencia": 5
    },
    "ato": "Ato III · Pântano da Peste",
    "ordemCusto": 359
  },
  "iron_gate": {
    "id": "iron_gate",
    "nome": "Portão Nobre de Ferro",
    "cat": "legiao",
    "tipo": "objeto",
    "tomo": 3,
    "altura": 32,
    "glb": "packs/ato2_talho/infra/iron_gate.glb",
    "fbx": "packs/ato2_talho/infra/iron_gate.glb",
    "desc": "Grade de ferro forjado e arcada de pedra negra da fronteira.",
    "ato": "Ato I · Floresta Negra",
    "ordemCusto": 359
  },
  "magia_santuario_devocao_era1_nv2": {
    "id": "magia_santuario_devocao_era1_nv2",
    "nome": "Santuário Consagrado II",
    "cat": "magic",
    "tipo": "predio",
    "tomo": 2,
    "altura": 58,
    "desc": "Altar elevado com fogueiras de resina e nave de oração (+4 Almas).",
    "alma": 4,
    "animado": true,
    "luz": [
      0,
      -22,
      40,
      "rgba(147,51,234,0.7)"
    ],
    "fbx": "magia_santuario_devocao_era1_nv2.fbx",
    "proximaEvolucao": "magia_templo_primordial_era2_nv1",
    "custoEvolucao": {
      "madeira": 80,
      "carneOssos": 50,
      "essencia": 25
    },
    "ocultoNoCatalogo": true,
    "ato": "Ato II · O Talho",
    "ordemCusto": 364
  },
  "infra_mansao_abissal_tipo1_era2_nv3": {
    "id": "infra_mansao_abissal_tipo1_era2_nv3",
    "nome": "Palacete dos Arcontes III",
    "cat": "infra",
    "tipo": "predio",
    "tomo": 3,
    "altura": 54,
    "desc": "Palacete abissal suntuoso para arcontes e mestres da linhagem.",
    "fbx": "infra_mansao_abissal_tipo1_era2_nv3.fbx",
    "pop": 5,
    "ocultoNoCatalogo": true,
    "ato": "Ato III · Pântano da Peste",
    "ordemCusto": 365
  },
  "infra_mansao_abissal_tipo2_era2_nv3": {
    "id": "infra_mansao_abissal_tipo2_era2_nv3",
    "nome": "Solar Ducal do Vazio III",
    "cat": "infra",
    "tipo": "predio",
    "tomo": 3,
    "altura": 54,
    "desc": "Grande solar ducal com baluartes defensivos e teto de cobre envelhecido.",
    "fbx": "infra_mansao_abissal_tipo2_era2_nv3.fbx",
    "pop": 5,
    "ocultoNoCatalogo": true,
    "ato": "Ato III · Pântano da Peste",
    "ordemCusto": 365
  },
  "infra_mansao_abissal_tipo3_era2_nv3": {
    "id": "infra_mansao_abissal_tipo3_era2_nv3",
    "nome": "Castelo Senhorial III",
    "cat": "infra",
    "tipo": "predio",
    "tomo": 3,
    "altura": 54,
    "desc": "Castelo residencial senhorial com múltiplas torres de observação.",
    "fbx": "infra_mansao_abissal_tipo3_era2_nv3.fbx",
    "pop": 5,
    "ocultoNoCatalogo": true,
    "ato": "Ato III · Pântano da Peste",
    "ordemCusto": 365
  },
  "militar_guarnicao_abissal_era2_nv3": {
    "id": "militar_guarnicao_abissal_era2_nv3",
    "nome": "Cidadela da Legião III",
    "cat": "legiao",
    "tipo": "predio",
    "tomo": 3,
    "altura": 54,
    "desc": "Fortaleza dos Generais da Noite Eterna com estandartes necromânticos.",
    "fbx": "militar_guarnicao_abissal_era2_nv3.fbx",
    "pop": 5,
    "ocultoNoCatalogo": true,
    "ato": "Ato III · Pântano da Peste",
    "ordemCusto": 365
  },
  "poi_nucleo_senhorial_era1_nv3": {
    "id": "poi_nucleo_senhorial_era1_nv3",
    "nome": "Castelo Feudal Senhorial III",
    "cat": "infra",
    "tipo": "predio",
    "tomo": 3,
    "altura": 54,
    "desc": "Castelo senhorial de fortaleza com torreão de sino e arquivo do feudo.",
    "footprint": "4x4",
    "fbx": "poi_nucleo_senhorial_era1_nv3.fbx",
    "pop": 5,
    "ocultoNoCatalogo": true,
    "ato": "Ato III · Pântano da Peste",
    "ordemCusto": 365
  },
  "void_obelisk": {
    "id": "void_obelisk",
    "nome": "Monólito do Vazio",
    "cat": "legiao",
    "tipo": "predio",
    "tomo": 3,
    "altura": 72,
    "desc": "Cristal pulsante da fenda interplanar que guia os Guardiões Ascensos.",
    "animado": true,
    "fbx": "prop_monolito_rocha_negra.fbx",
    "luz": [
      0,
      -42,
      50,
      "rgba(192,132,252,0.8)"
    ],
    "alma": 8,
    "vazio": 12,
    "ato": "Ato III · Pântano da Peste",
    "ordemCusto": 373
  },
  "magia_santuario_devocao_era1_nv3": {
    "id": "magia_santuario_devocao_era1_nv3",
    "nome": "Mosteiro dos Cânticos III",
    "cat": "magic",
    "tipo": "predio",
    "tomo": 3,
    "altura": 54,
    "desc": "Mosteiro com claustro e naves góticas entoando cânticos ancestrais.",
    "fbx": "magia_santuario_devocao_era1_nv3.fbx",
    "alma": 9,
    "ocultoNoCatalogo": true,
    "ato": "Ato III · Pântano da Peste",
    "ordemCusto": 379
  },
  "magia_templo_primordial_era2_nv3": {
    "id": "magia_templo_primordial_era2_nv3",
    "nome": "Basílica Cósmica do Vazio III",
    "cat": "magic",
    "tipo": "predio",
    "tomo": 3,
    "altura": 54,
    "desc": "Basílica Cósmica do Vazio erguida como âncora suprema da divindade.",
    "fbx": "magia_templo_primordial_era2_nv3.fbx",
    "alma": 9,
    "ocultoNoCatalogo": true,
    "ato": "Ato III · Pântano da Peste",
    "ordemCusto": 379
  },
  "poi_maravilha_ancestral_era1_nv3": {
    "id": "poi_maravilha_ancestral_era1_nv3",
    "nome": "Panteão Monumental dos Antigos III",
    "cat": "magic",
    "tipo": "predio",
    "tomo": 3,
    "altura": 54,
    "desc": "Maravilha monumental da Primeira Era que consagra a soberania eterna do reino.",
    "fbx": "poi_maravilha_ancestral_era1_nv3.fbx",
    "alma": 9,
    "ocultoNoCatalogo": true,
    "ato": "Ato III · Pântano da Peste",
    "ordemCusto": 379
  },
  "poi_nexus_primordial_era2_nv3": {
    "id": "poi_nexus_primordial_era2_nv3",
    "nome": "Coração Absoluto do Abismo III",
    "cat": "magic",
    "tipo": "predio",
    "tomo": 3,
    "altura": 54,
    "desc": "O Coração do Abismo Completo: a maior façanha arquitetônica do Vazio.",
    "fbx": "poi_nexus_primordial_era2_nv3.fbx",
    "alma": 9,
    "ocultoNoCatalogo": true,
    "ato": "Ato III · Pântano da Peste",
    "ordemCusto": 379
  },
  "poi_trono_cidadela_abissal_era2_nv3": {
    "id": "poi_trono_cidadela_abissal_era2_nv3",
    "nome": "Trono Supremo do Cosmos III",
    "cat": "infra",
    "tipo": "predio",
    "tomo": 3,
    "altura": 54,
    "desc": "Palácio do Lorde Supremo onde a Vontade dita as leis do Cosmos.",
    "fbx": "poi_trono_cidadela_abissal_era2_nv3.fbx",
    "pop": 8,
    "ocultoNoCatalogo": true,
    "ato": "Ato III · Pântano da Peste",
    "ordemCusto": 389
  },
  "poi_nucleo_senhorial_era1_nv2": {
    "id": "poi_nucleo_senhorial_era1_nv2",
    "nome": "Salão Senhorial II",
    "cat": "infra",
    "tipo": "predio",
    "tomo": 2,
    "altura": 68,
    "desc": "Prefeitura feudal em cantaria lavrada com torreão de sino.",
    "footprint": "4x4",
    "pop": 4,
    "casta": "colono",
    "corCasta": "#10b981",
    "fbx": "poi_nucleo_senhorial_era1_nv2.fbx",
    "proximaEvolucao": "poi_trono_cidadela_abissal_era2_nv1",
    "custoEvolucao": {
      "madeira": 100,
      "carneOssos": 70,
      "essencia": 30
    },
    "ocultoNoCatalogo": true,
    "ato": "Ato II · O Talho",
    "ordemCusto": 405
  },
  "infra_herdade_abissal_era2_nv1_trigo": {
    "id": "infra_herdade_abissal_era2_nv1_trigo",
    "nome": "Herdade Abissal III",
    "cat": "infra",
    "tipo": "predio",
    "tomo": 3,
    "altura": 58,
    "desc": "Herdade senhorial com irrigação mágica de rendimento contínuo (+12 Provisões).",
    "fbx": "infra_herdade_abissal_era2_nv1_trigo.fbx",
    "proximaEvolucao": "infra_herdade_abissal_era2_nv2_trigo",
    "custoEvolucao": {
      "madeira": 65,
      "carneOssos": 40,
      "essencia": 15
    },
    "ato": "Ato III · Pântano da Peste",
    "ordemCusto": 410
  },
  "infra_camara_relicario_era2_nv1": {
    "id": "infra_camara_relicario_era2_nv1",
    "nome": "Relicário Abissal III",
    "cat": "infra",
    "tipo": "predio",
    "tomo": 3,
    "altura": 56,
    "desc": "Câmara subterrânea blindada para tesouros e essências (+25 Provisões).",
    "fbx": "infra_camara_relicario_era2_nv1.fbx",
    "proximaEvolucao": "infra_camara_relicario_era2_nv2",
    "custoEvolucao": {
      "madeira": 70,
      "carneOssos": 45,
      "essencia": 20
    },
    "ato": "Ato III · Pântano da Peste",
    "ordemCusto": 424
  },
  "comercio_entreposto_almas_era2_nv2": {
    "id": "comercio_entreposto_almas_era2_nv2",
    "nome": "Empório Imperial II",
    "cat": "infra",
    "tipo": "predio",
    "tomo": 3,
    "altura": 48,
    "desc": "Empório de câmbio imperial cercado por colunas de granito.",
    "fbx": "comercio_entreposto_almas_era2_nv2.fbx",
    "proximaEvolucao": "comercio_entreposto_almas_era2_nv3",
    "custoEvolucao": {
      "madeira": 80,
      "carneOssos": 50,
      "essencia": 25
    },
    "ocultoNoCatalogo": true,
    "ato": "Ato III · Pântano da Peste",
    "ordemCusto": 440
  },
  "comercio_porto_abissal_era2_nv2": {
    "id": "comercio_porto_abissal_era2_nv2",
    "nome": "Estaleiro Abissal II",
    "cat": "aguas",
    "tipo": "predio",
    "tomo": 3,
    "altura": 48,
    "desc": "Grande estaleiro naval do Vazio com oficinas de calafetagem mística.",
    "fbx": "comercio_porto_abissal_era2_nv2.fbx",
    "proximaEvolucao": "comercio_porto_abissal_era2_nv3",
    "custoEvolucao": {
      "madeira": 80,
      "carneOssos": 50,
      "essencia": 25
    },
    "ocultoNoCatalogo": true,
    "ato": "Ato III · Pântano da Peste",
    "ordemCusto": 440
  },
  "infra_camara_relicario_era2_nv2": {
    "id": "infra_camara_relicario_era2_nv2",
    "nome": "Grande Relicário Rúnico II",
    "cat": "infra",
    "tipo": "predio",
    "tomo": 3,
    "altura": 48,
    "desc": "Grande relicário com arcas reforçadas a ferro negro e trancas rúnicas.",
    "fbx": "infra_camara_relicario_era2_nv2.fbx",
    "proximaEvolucao": "infra_camara_relicario_era2_nv3",
    "custoEvolucao": {
      "madeira": 80,
      "carneOssos": 50,
      "essencia": 25
    },
    "ocultoNoCatalogo": true,
    "ato": "Ato III · Pântano da Peste",
    "ordemCusto": 440
  },
  "infra_herdade_abissal_era2_nv2": {
    "id": "infra_herdade_abissal_era2_nv2",
    "nome": "Herdade Fortificada II",
    "cat": "infra",
    "tipo": "predio",
    "tomo": 3,
    "altura": 48,
    "desc": "Propriedade agrária fortificada com silos de pedra polida.",
    "fbx": "infra_herdade_abissal_era2_nv2.fbx",
    "proximaEvolucao": "infra_herdade_abissal_era2_nv3",
    "custoEvolucao": {
      "madeira": 80,
      "carneOssos": 50,
      "essencia": 25
    },
    "ocultoNoCatalogo": true,
    "ato": "Ato III · Pântano da Peste",
    "ordemCusto": 440
  },
  "poi_torre_vigilante_espectro_era2_nv1": {
    "id": "poi_torre_vigilante_espectro_era2_nv1",
    "nome": "Agulha Astral III",
    "cat": "infra",
    "tipo": "predio",
    "tomo": 3,
    "altura": 78,
    "desc": "Mirante astral coroado pelo olho etéreo do Vazio (+2 Vigias).",
    "pop": 2,
    "casta": "sacerdote",
    "corCasta": "#a855f7",
    "animado": true,
    "luz": [
      0,
      -56,
      52,
      "rgba(168,85,247,0.85)"
    ],
    "fbx": "poi_torre_vigilante_espectro_era2_nv1.fbx",
    "proximaEvolucao": "poi_torre_vigilante_espectro_era2_nv2",
    "custoEvolucao": {
      "madeira": 70,
      "carneOssos": 45,
      "essencia": 20
    },
    "ato": "Ato III · Pântano da Peste",
    "ordemCusto": 440
  },
  "infra_herdade_abissal_era2_nv2_trigo": {
    "id": "infra_herdade_abissal_era2_nv2_trigo",
    "nome": "Herdade Abissal de Trigo II",
    "cat": "infra",
    "tipo": "predio",
    "tomo": 3,
    "altura": 48,
    "desc": "Seara abissal avançada com canais de energia nutritiva.",
    "fbx": "infra_herdade_abissal_era2_nv2_trigo.fbx",
    "proximaEvolucao": "infra_herdade_abissal_era2_nv3_trigo",
    "custoEvolucao": {
      "madeira": 85,
      "carneOssos": 55,
      "essencia": 25
    },
    "ocultoNoCatalogo": true,
    "ato": "Ato III · Pântano da Peste",
    "ordemCusto": 446
  },
  "infra_mansao_abissal_tipo1_era2_nv1": {
    "id": "infra_mansao_abissal_tipo1_era2_nv1",
    "nome": "Mansão Abissal III",
    "cat": "infra",
    "tipo": "predio",
    "tomo": 3,
    "altura": 52,
    "desc": "Solar gótico do Vazio (+4 Aristocratas/Guardas). Ápice residencial.",
    "pop": 3,
    "casta": "falange",
    "corCasta": "#c084fc",
    "fbx": "infra_mansao_abissal_tipo1_era2_nv1.fbx",
    "proximaEvolucao": "infra_mansao_abissal_tipo1_era2_nv2",
    "custoEvolucao": {
      "madeira": 70,
      "carneOssos": 45,
      "essencia": 20
    },
    "ato": "Ato III · Pântano da Peste",
    "ordemCusto": 448
  },
  "militar_baluarte_espectral_era2_nv1": {
    "id": "militar_baluarte_espectral_era2_nv1",
    "nome": "Baluarte Espectral III",
    "cat": "legiao",
    "tipo": "predio",
    "tomo": 3,
    "altura": 62,
    "desc": "Bateria de artilharia espectral canalizada pelo Vazio.",
    "pop": 3,
    "casta": "falange",
    "corCasta": "#38bdf8",
    "luz": [
      0,
      -24,
      46,
      "rgba(56,189,248,0.7)"
    ],
    "fbx": "militar_baluarte_espectral_era2_nv1.fbx",
    "proximaEvolucao": "militar_baluarte_espectral_era2_nv2",
    "custoEvolucao": {
      "madeira": 70,
      "carneOssos": 45,
      "essencia": 20
    },
    "ato": "Ato III · Pântano da Peste",
    "ordemCusto": 448
  },
  "militar_guarnicao_abissal_era2_nv1": {
    "id": "militar_guarnicao_abissal_era2_nv1",
    "nome": "Guarnição Abissal III",
    "cat": "legiao",
    "tipo": "predio",
    "tomo": 3,
    "altura": 64,
    "desc": "Fortaleza da Legião Imortal (+5 Cavaleiros do Vazio). Ápice marcial.",
    "pop": 4,
    "casta": "falange",
    "corCasta": "#f43f5e",
    "luz": [
      0,
      -20,
      42,
      "rgba(244,63,94,0.7)"
    ],
    "fbx": "militar_guarnicao_abissal_era2_nv1.fbx",
    "proximaEvolucao": "militar_guarnicao_abissal_era2_nv2",
    "custoEvolucao": {
      "madeira": 70,
      "carneOssos": 45,
      "essencia": 20
    },
    "ato": "Ato III · Pântano da Peste",
    "ordemCusto": 456
  },
  "poi_torre_vigilante_espectro_era2_nv2": {
    "id": "poi_torre_vigilante_espectro_era2_nv2",
    "nome": "Torreão Antimagia Espectral II",
    "cat": "legiao",
    "tipo": "predio",
    "tomo": 3,
    "altura": 48,
    "desc": "Torreão reforçado armado com balistas pesadas antimagia.",
    "fbx": "poi_torre_vigilante_espectro_era2_nv2.fbx",
    "proximaEvolucao": "poi_torre_vigilante_espectro_era2_nv3",
    "custoEvolucao": {
      "madeira": 80,
      "carneOssos": 50,
      "essencia": 25
    },
    "pop": 2,
    "ocultoNoCatalogo": true,
    "ato": "Ato III · Pântano da Peste",
    "ordemCusto": 456
  },
  "temple": {
    "id": "temple",
    "nome": "Templo da Devoção",
    "cat": "magic",
    "tipo": "predio",
    "tomo": 3,
    "altura": 64,
    "desc": "Desperta o Guardião Ascenso (Tier 3)! Santuário sagrado para fabricação contínua de Essência Pura.",
    "casta": "sacerdote",
    "corCasta": "#9333ea",
    "luz": [
      0,
      -26,
      45,
      "rgba(147,51,234,0.75)"
    ],
    "alma": 6,
    "fbx": "magia_santuario_devocao_era1_nv1.fbx",
    "proximaEvolucao": "magia_templo_primordial_era2_nv1",
    "custoEvolucao": {
      "madeira": 60,
      "carneOssos": 40,
      "essencia": 25
    },
    "ato": "Ato III · Pântano da Peste",
    "ordemCusto": 459
  },
  "militar_baluarte_espectral_era2_nv2": {
    "id": "militar_baluarte_espectral_era2_nv2",
    "nome": "Baluarte Espectral II",
    "cat": "legiao",
    "tipo": "predio",
    "tomo": 3,
    "altura": 48,
    "desc": "Fortaleza balística protegida por runas defensivas de longo alcance.",
    "fbx": "militar_baluarte_espectral_era2_nv2.fbx",
    "proximaEvolucao": "militar_baluarte_espectral_era2_nv3",
    "custoEvolucao": {
      "madeira": 80,
      "carneOssos": 50,
      "essencia": 25
    },
    "pop": 3,
    "ocultoNoCatalogo": true,
    "ato": "Ato III · Pântano da Peste",
    "ordemCusto": 464
  },
  "infra_mansao_abissal_tipo1_era2_nv2": {
    "id": "infra_mansao_abissal_tipo1_era2_nv2",
    "nome": "Mansão Abissal II",
    "cat": "infra",
    "tipo": "predio",
    "tomo": 3,
    "altura": 48,
    "desc": "Mansão da nobreza necromântica com torres laterais e ameias.",
    "fbx": "infra_mansao_abissal_tipo1_era2_nv2.fbx",
    "pop": 4,
    "proximaEvolucao": "infra_mansao_abissal_tipo1_era2_nv3",
    "custoEvolucao": {
      "madeira": 80,
      "carneOssos": 50,
      "essencia": 25
    },
    "ocultoNoCatalogo": true,
    "ato": "Ato III · Pântano da Peste",
    "ordemCusto": 472
  },
  "infra_mansao_abissal_tipo2_era2_nv2": {
    "id": "infra_mansao_abissal_tipo2_era2_nv2",
    "nome": "Solar das Gárgulas II",
    "cat": "infra",
    "tipo": "predio",
    "tomo": 3,
    "altura": 48,
    "desc": "Solar fortificado com pátio interno e gárgulas de vigia.",
    "fbx": "infra_mansao_abissal_tipo2_era2_nv2.fbx",
    "pop": 4,
    "proximaEvolucao": "infra_mansao_abissal_tipo2_era2_nv3",
    "custoEvolucao": {
      "madeira": 80,
      "carneOssos": 50,
      "essencia": 25
    },
    "ocultoNoCatalogo": true,
    "ato": "Ato III · Pântano da Peste",
    "ordemCusto": 472
  },
  "infra_mansao_abissal_tipo3_era2_nv2": {
    "id": "infra_mansao_abissal_tipo3_era2_nv2",
    "nome": "Mansão Ogival II",
    "cat": "infra",
    "tipo": "predio",
    "tomo": 3,
    "altura": 48,
    "desc": "Residência magistrada imponente com janelas em ogiva.",
    "fbx": "infra_mansao_abissal_tipo3_era2_nv2.fbx",
    "pop": 4,
    "proximaEvolucao": "infra_mansao_abissal_tipo3_era2_nv3",
    "custoEvolucao": {
      "madeira": 80,
      "carneOssos": 50,
      "essencia": 25
    },
    "ocultoNoCatalogo": true,
    "ato": "Ato III · Pântano da Peste",
    "ordemCusto": 472
  },
  "magia_templo_primordial_era2_nv2": {
    "id": "magia_templo_primordial_era2_nv2",
    "nome": "Catedral das Sombras II",
    "cat": "magic",
    "tipo": "predio",
    "tomo": 3,
    "altura": 48,
    "desc": "Catedral das Sombras com vitrais etéreos canalizando essência pura.",
    "fbx": "magia_templo_primordial_era2_nv2.fbx",
    "alma": 6,
    "proximaEvolucao": "magia_templo_primordial_era2_nv3",
    "custoEvolucao": {
      "madeira": 80,
      "carneOssos": 50,
      "essencia": 25
    },
    "ocultoNoCatalogo": true,
    "ato": "Ato III · Pântano da Peste",
    "ordemCusto": 476
  },
  "poi_nexus_primordial_era2_nv2": {
    "id": "poi_nexus_primordial_era2_nv2",
    "nome": "Pináculo do Nexus Primordial II",
    "cat": "magic",
    "tipo": "predio",
    "tomo": 3,
    "altura": 48,
    "desc": "Pináculo do Nexus Primordial convergindo rios de almas e tempestades astrais.",
    "fbx": "poi_nexus_primordial_era2_nv2.fbx",
    "alma": 6,
    "proximaEvolucao": "poi_nexus_primordial_era2_nv3",
    "custoEvolucao": {
      "madeira": 80,
      "carneOssos": 50,
      "essencia": 25
    },
    "ocultoNoCatalogo": true,
    "ato": "Ato III · Pântano da Peste",
    "ordemCusto": 476
  },
  "militar_guarnicao_abissal_era2_nv2": {
    "id": "militar_guarnicao_abissal_era2_nv2",
    "nome": "Guarnição Abissal II",
    "cat": "legiao",
    "tipo": "predio",
    "tomo": 3,
    "altura": 48,
    "desc": "Bastião dos Cavaleiros Abissais com pátio de armas pesadas.",
    "fbx": "militar_guarnicao_abissal_era2_nv2.fbx",
    "proximaEvolucao": "militar_guarnicao_abissal_era2_nv3",
    "custoEvolucao": {
      "madeira": 80,
      "carneOssos": 50,
      "essencia": 25
    },
    "pop": 5,
    "ocultoNoCatalogo": true,
    "ato": "Ato III · Pântano da Peste",
    "ordemCusto": 480
  },
  "magia_templo_primordial_era2_nv1": {
    "id": "magia_templo_primordial_era2_nv1",
    "nome": "Templo Primordial III",
    "cat": "magic",
    "tipo": "predio",
    "tomo": 3,
    "altura": 74,
    "desc": "Catedral cósmica canalizadora de pura Essência do Vazio (+8 Almas).",
    "alma": 8,
    "casta": "sacerdote",
    "corCasta": "#9333ea",
    "animado": true,
    "luz": [
      0,
      -36,
      56,
      "rgba(168,85,247,0.85)"
    ],
    "fbx": "magia_templo_primordial_era2_nv1.fbx",
    "proximaEvolucao": "magia_templo_primordial_era2_nv2",
    "custoEvolucao": {
      "madeira": 80,
      "carneOssos": 50,
      "essencia": 25
    },
    "ato": "Ato III · Pântano da Peste",
    "ordemCusto": 488
  },
  "poi_trono_cidadela_abissal_era2_nv2": {
    "id": "poi_trono_cidadela_abissal_era2_nv2",
    "nome": "Cidadela Imperial do Vazio II",
    "cat": "infra",
    "tipo": "predio",
    "tomo": 3,
    "altura": 48,
    "desc": "Cidadela do Vazio com altas torres de estandartes e baluartes de defesa.",
    "fbx": "poi_trono_cidadela_abissal_era2_nv2.fbx",
    "proximaEvolucao": "poi_trono_cidadela_abissal_era2_nv3",
    "custoEvolucao": {
      "madeira": 80,
      "carneOssos": 50,
      "essencia": 25
    },
    "pop": 7,
    "ocultoNoCatalogo": true,
    "ato": "Ato III · Pântano da Peste",
    "ordemCusto": 496
  },
  "nexus": {
    "id": "nexus",
    "nome": "Fonte Primordial (Nexus I)",
    "cat": "magic",
    "tipo": "predio",
    "tomo": 3,
    "altura": 80,
    "desc": "Coração do Domínio. Catalisa a Essência Pura dos Guardiões Ascensos (+1 Essência extra).",
    "footprint": "3x3",
    "luz": [
      0,
      -32,
      60,
      "rgba(192,132,252,0.85)"
    ],
    "alma": 10,
    "glb": "packs/ato2_talho/infra/nexus.glb",
    "fbx": "packs/ato2_talho/infra/nexus.glb",
    "proximaEvolucao": "poi_nexus_primordial_era2_nv2",
    "custoEvolucao": {
      "madeira": 100,
      "carneOssos": 60,
      "essencia": 30
    },
    "ato": "Ato III · Pântano da Peste",
    "ordemCusto": 525
  },
  "poi_trono_cidadela_abissal_era2_nv1": {
    "id": "poi_trono_cidadela_abissal_era2_nv1",
    "nome": "Trono da Cidadela III",
    "cat": "infra",
    "tipo": "predio",
    "tomo": 3,
    "altura": 92,
    "desc": "Palácio Imperial do Vazio governando o destino de todas as almas.",
    "footprint": "4x4",
    "pop": 6,
    "casta": "falange",
    "corCasta": "#f59e0b",
    "animado": true,
    "luz": [
      0,
      -60,
      70,
      "rgba(245,158,11,0.85)"
    ],
    "fbx": "poi_trono_cidadela_abissal_era2_nv1.fbx",
    "proximaEvolucao": "poi_trono_cidadela_abissal_era2_nv2",
    "custoEvolucao": {
      "madeira": 110,
      "carneOssos": 75,
      "essencia": 35
    },
    "ato": "Ato III · Pântano da Peste",
    "ordemCusto": 537
  },
  "poi_nexus_primordial_era2_nv1": {
    "id": "poi_nexus_primordial_era2_nv1",
    "nome": "Maravilha: O Nexus Primordial",
    "cat": "magic",
    "tipo": "predio",
    "tomo": 3,
    "altura": 96,
    "desc": "Maravilha Cósmica! Pináculo flutuante que dita as leis do universo e atrai almas soberanas (+15 Almas).",
    "alma": 15,
    "animado": true,
    "luz": [
      0,
      -50,
      75,
      "rgba(192,132,252,0.9)"
    ],
    "glb": "packs/ato2_talho/infra/nexus.glb",
    "fbx": "packs/ato2_talho/infra/nexus.glb",
    "proximaEvolucao": "poi_nexus_primordial_era2_nv2",
    "custoEvolucao": {
      "madeira": 100,
      "carneOssos": 60,
      "essencia": 30
    },
    "ocultoNoCatalogo": true,
    "ato": "Ato III · Pântano da Peste",
    "ordemCusto": 555
  }
};

// Integração Orgânica do Catálogo Modular do Ato I (Floresta Negra) mantendo ordenação por ordemCusto (mais barato -> mais caro)
const _mergedEntries = Object.entries({ ...CATALOGO, ...CATALOGO_ATO1_FLORESTA }).sort(
  (a, b) => (a[1].ordemCusto || 0) - (b[1].ordemCusto || 0)
);
for (const k of Object.keys(CATALOGO)) {
  delete CATALOGO[k];
}
for (const [k, v] of _mergedEntries) {
  CATALOGO[k] = v;
}

// ============================================================================
// PROTOCOLO DO ARQUITETO DO VAZIO: CANONIZAÇÃO DE LUZES E VIGÍLIA NOTURNA
// Nem toda estrutura arde na escuridão: apenas Luminárias públicas,
// Efeitos Mágicos/Rituais, Balizas de Vigília Militar e o Trono do Soberano.
// Casas, cabanas, celeiros, armazéns e celas permanecem imersos nas sombras.
// ============================================================================
const CANON_LUMINARIAS = new Set(["lantern"]);
const CANON_VIGILIA = new Set([
  "tower",
  "torre_vigia_floresta",
  "poi_torre_vigia_obsidiana_era1_nv1",
  "poi_torre_vigia_obsidiana_era1_nv2",
  "poi_torre_vigia_obsidiana_era1_nv3",
  "poi_torre_vigilante_espectro_era2_nv1",
  "poi_torre_vigilante_espectro_era2_nv2",
  "poi_torre_vigilante_espectro_era2_nv3",
  "militar_guarnicao_abissal_era2_nv1",
  "militar_guarnicao_abissal_era2_nv2",
  "militar_guarnicao_abissal_era2_nv3"
]);
const CANON_TRONO = new Set([
  "poi_nucleo_senhorial_era1_nv1",
  "poi_nucleo_senhorial_era1_nv2",
  "poi_nucleo_senhorial_era1_nv3",
  "poi_trono_cidadela_abissal_era2_nv1",
  "poi_trono_cidadela_abissal_era2_nv2",
  "poi_trono_cidadela_abissal_era2_nv3"
]);
const CANON_MAGICOS = new Set([
  "blacksmith",
  "sawmill",
  "butcher_table",
  "void_gate",
  "worship_totem",
  "soul_well",
  "blood_altar",
  "crypt",
  "void_obelisk",
  "temple",
  "nexus",
  "militar_baluarte_espectral_era2_nv1",
  "magia_santuario_devocao_era1_nv2",
  "magia_templo_primordial_era2_nv1",
  "poi_maravilha_ancestral_era1_nv1",
  "poi_nexus_primordial_era2_nv1"
]);

for (const [id, item] of Object.entries(CATALOGO)) {
  if (CANON_LUMINARIAS.has(id)) {
    item.tipoLuz = "luminaria";
    if (!item.luz) item.luz = [0, -21, 34, "rgba(255,179,0,0.85)"];
  } else if (CANON_VIGILIA.has(id)) {
    item.tipoLuz = "vigilia";
    if (!item.luz) item.luz = [0, -38, 42, "rgba(245,158,11,0.75)"];
  } else if (CANON_TRONO.has(id)) {
    item.tipoLuz = "trono";
    if (!item.luz) item.luz = [0, -14, 38, "rgba(245,158,11,0.7)"];
  } else if (CANON_MAGICOS.has(id) || id.startsWith("magia_") || id.startsWith("poi_circulo_")) {
    item.tipoLuz = "magico";
    if (!item.luz) item.luz = [0, -18, 38, "rgba(168,85,247,0.75)"];
  } else {
    // Expurgar qualquer luz espúria de habitações, celas ou armazéns
    delete item.tipoLuz;
    delete item.luz;
  }
}
