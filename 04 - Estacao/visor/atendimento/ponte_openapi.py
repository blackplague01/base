"""Schema OpenAPI 3.1.0 da Ponte Mercúrio <-> Raven."""

from __future__ import annotations

from typing import Any

from . import __version__, chamados_store, clientes as clientes_mod, interacoes as interacoes_mod
from . import publicacoes as publicacoes_mod


def gerar_openapi(public_base_url: str) -> dict[str, Any]:
    """Schema OpenAPI 3.1.0 pronto para importar no Custom Connector do Meta Muse."""
    prioridades = list(chamados_store.PRIORIDADES_CHAMADO)
    categorias = list(chamados_store.CATEGORIAS_CHAMADO)
    return {
        "openapi": "3.1.0",
        "info": {
            "title": "Ponte Mercúrio <-> Raven (Atendimento ArtOfBlackPlague)",
            "version": __version__,
            "description": (
                "Gateway HTTPS blindado via Tailscale Funnel para integração entre "
                "Mercúrio (Meta Muse) e o CRM local de Atendimento da Estação Raven. "
                "Nenhuma mensagem externa é disparada automaticamente: toda ação prepara "
                "triagem, fila e rascunhos sob aprovação final de Marcus."
            ),
        },
        "servers": [{"url": public_base_url.rstrip("/")}],
        "components": {
            "securitySchemes": {
                "bearerAuth": {
                    "type": "http",
                    "scheme": "bearer",
                    "description": "Token dedicado da Ponte Mercúrio (MUSE_TOKEN).",
                }
            },
            "schemas": {
                "LeadInput": {
                    "type": "object",
                    "required": ["nome"],
                    "properties": {
                        "id": {"type": "integer", "description": "ID existente no banco (opcional, força atualização na ficha)"},
                        "nome": {"type": "string", "description": "Nome do interessado ou @handle"},
                        "instagram": {"type": "string", "description": "Handle do Instagram sem @"},
                        "whats": {"type": "string", "description": "WhatsApp com DDD (apenas números ou formatado)"},
                        "categoria": {
                            "type": "string",
                            "enum": [c["id"] for c in clientes_mod.CATEGORIAS],
                            "default": "novos_leads",
                        },
                        "situacao": {
                            "type": "string",
                            "enum": [s["id"] for s in clientes_mod.SITUACOES],
                            "default": "nao_contatado",
                        },
                        "ideia": {"type": "string", "description": "Projeto, série/prancha e região do corpo"},
                        "observacao": {"type": "string", "description": "Contexto breve da conversa/DM"},
                        "nota_triagem": {"type": "string", "description": "Nota registada na timeline do cliente"},
                        "proxima_acao": {"type": "string", "description": "mensagem | orcamento | esboco | agendar | cobrar"},
                        "proxima_acao_em": {"type": "string", "description": "Data/hora ISO do próximo retorno (ex.: 2026-12-09T12:00:00-03:00)"},
                        "canal": {"type": "string", "enum": list(interacoes_mod.CANAIS), "default": "instagram"},
                    },
                },
                "ClienteUpdateInput": {
                    "type": "object",
                    "required": ["id"],
                    "properties": {
                        "id": {"type": "integer"},
                        "nome": {"type": "string"},
                        "categoria": {"type": "string", "enum": [c["id"] for c in clientes_mod.CATEGORIAS]},
                        "situacao": {"type": "string", "enum": [s["id"] for s in clientes_mod.SITUACOES]},
                        "instagram": {"type": "string"},
                        "whats": {"type": "string"},
                        "ideia": {"type": "string"},
                        "observacao": {"type": "string"},
                        "valor_total": {"type": "string"},
                        "valor_pago": {"type": "string"},
                        "proxima_acao": {"type": "string"},
                        "proxima_acao_em": {"type": "string"},
                        "consentimento": {"type": "boolean"},
                    },
                },
                "LoteLeadsInput": {
                    "type": "object",
                    "required": ["leads"],
                    "properties": {
                        "lote_data": {"type": "string", "example": "2026-12-08"},
                        "origem": {"type": "string", "example": "mercurio_instagram"},
                        "leads": {
                            "type": "array",
                            "items": {"$ref": "#/components/schemas/LeadInput"},
                        },
                    },
                },
                "InteracaoInput": {
                    "type": "object",
                    "required": ["cliente_id", "texto"],
                    "properties": {
                        "cliente_id": {"type": "integer"},
                        "tipo": {"type": "string", "enum": list(interacoes_mod.TIPOS), "default": "nota"},
                        "canal": {"type": "string", "enum": list(interacoes_mod.CANAIS), "default": "instagram"},
                        "direcao": {"type": "string", "enum": list(interacoes_mod.DIRECOES), "default": "chegou"},
                        "texto": {"type": "string"},
                        "classificacao": {"type": "string", "enum": list(interacoes_mod.CLASSIFICACOES), "description": "Só para tipo='mensagem' e direcao='chegou'; '' = sem classificação"},
                    },
                },
                "ClassificarInteracaoInput": {
                    "type": "object",
                    "required": ["id", "classificacao"],
                    "properties": {
                        "id": {"type": "integer"},
                        "classificacao": {"type": "string", "enum": list(interacoes_mod.CLASSIFICACOES)},
                    },
                },
                "PublicacaoLigacaoInput": {
                    "type": "object",
                    "required": ["cliente_id", "palacio_id"],
                    "properties": {
                        "cliente_id": {"type": "integer"},
                        "palacio_id": {"type": "integer", "description": "ID do item do Palácio (#ID)"},
                        "papel": {"type": "string", "enum": list(publicacoes_mod.PAPEIS), "default": "projeto"},
                        "estado": {"type": "string", "enum": list(publicacoes_mod.ESTADOS), "default": "agendada"},
                    },
                },
                "MensagemAtoInput": {
                    "type": "object",
                    "required": ["cliente_id", "canal"],
                    "properties": {
                        "cliente_id": {"type": "integer"},
                        "canal": {"type": "string", "enum": ["whatsapp", "instagram"]},
                        "ato": {
                            "type": "string",
                            "enum": ["reabordagem", "projetos"],
                            "default": "reabordagem",
                            "description": "reabordagem = Ato 1 (permissão); projetos = Ato 2 (PDF Projetos Exclusivos + retorno +2d)",
                        },
                    },
                },
                "PalacioItemInput": {
                    "type": "object",
                    "required": ["texto"],
                    "properties": {
                        "dia": {"type": "string", "description": "YYYY-MM-DD (omissão = hoje)"},
                        "tipo": {"type": "string", "enum": ["tarefa", "obrigacao", "criacao", "publicacao"], "default": "tarefa"},
                        "texto": {"type": "string", "description": "Título curto da pauta, post ou tarefa"},
                        "materia": {"type": "string", "description": "Pilar / campanha (ex.: Ofertas · Série Principal, Bastidores · Espaço Laia)"},
                        "alvo": {"type": "string", "description": "Arte PNG/PDF alvo ou peça (ex.: 62_krampus_cranios.png)"},
                        "formato": {"type": "string", "enum": ["feed", "story", "reels", "carrossel"], "default": "feed"},
                        "estado_post": {"type": "string", "enum": ["ideia", "planejado", "finalizado", "agendado", "publicado", "arquivado"], "default": "ideia"},
                        "foto": {"type": "string", "description": "URL ou rota /ponte-admin/chamado/foto?arq=..."},
                        "fotos": {"type": "array", "items": {"type": "string"}, "description": "Lista de URLs/lâminas para formato carrossel"},
                        "link_publicado": {"type": "string"},
                        "prioridade": {"type": "string", "enum": ["baixa", "media", "alta"], "default": "media"},
                        "hora": {"type": "string", "example": "12:00"},
                        "observacao": {"type": "string", "description": "Legenda completa do post ou notas operacionais"},
                    },
                },
                "PalacioUpdateInput": {
                    "type": "object",
                    "required": ["id"],
                    "properties": {
                        "id": {"type": "integer"},
                        "dia": {"type": "string", "description": "YYYY-MM-DD"},
                        "tipo": {"type": "string", "enum": ["tarefa", "obrigacao", "criacao", "publicacao"]},
                        "texto": {"type": "string"},
                        "materia": {"type": "string"},
                        "alvo": {"type": "string"},
                        "formato": {"type": "string", "enum": ["feed", "story", "reels", "carrossel"]},
                        "estado_post": {"type": "string", "enum": ["ideia", "planejado", "finalizado", "agendado", "publicado", "arquivado"]},
                        "foto": {"type": "string"},
                        "fotos": {"type": "array", "items": {"type": "string"}},
                        "link_publicado": {"type": "string"},
                        "prioridade": {"type": "string", "enum": ["baixa", "media", "alta"]},
                        "hora": {"type": "string"},
                        "observacao": {"type": "string"},
                    },
                },
            },
        },
        "security": [{"bearerAuth": []}],
        "paths": {
            "/health": {
                "get": {
                    "operationId": "healthCheck",
                    "summary": "Verifica saúde da Ponte Mercúrio (sem PII)",
                    "security": [],
                    "responses": {"200": {"description": "Ponte ativa"}},
                }
            },
            "/goblin/dialogo": {
                "post": {
                    "operationId": "goblinDialogo",
                    "summary": "Diálogo estreito e cercado com o Goblin (somente conversa, zero PII, rate-limit 6/min por chamador)",
                    "requestBody": {
                        "required": True,
                        "content": {
                            "application/json": {
                                "schema": {
                                    "type": "object",
                                    "required": ["chamador", "mensagem"],
                                    "properties": {
                                        "chamador": {"type": "string", "enum": ["cao", "mercurio"]},
                                        "mensagem": {"type": "string", "maxLength": 600},
                                    },
                                }
                            }
                        },
                    },
                    "responses": {
                        "200": {"description": "Resposta do Goblin já cercada (Camada 1/2)"},
                        "403": {"description": "Chamador não autorizado"},
                        "429": {"description": "Rate-limit ou corrida em curso"},
                        "503": {"description": "Rota desligada em preferencias_painel.json"},
                    },
                }
            },
            "/status": {
                "get": {
                    "operationId": "getAtendimentoStatus",
                    "summary": "Contagens agregadas da fila, vencidos, sessões de hoje, Palácio e estado do Drive (zero PII)",
                    "responses": {"200": {"description": "Resumo operacional do Atendimento"}},
                }
            },
            "/docs": {
                "get": {
                    "operationId": "docsRedirect",
                    "summary": "Redireciona (302) para este schema OpenAPI — descobrir rotas em vez de as inventar",
                    "security": [],
                    "responses": {"302": {"description": "Location: /muse/openapi.json"}},
                }
            },
            "/clientes": {
                "get": {
                    "operationId": "listClientes",
                    "summary": "Consulta fila de clientes e categorias com filtros opcionais",
                    "parameters": [
                        {"name": "q", "in": "query", "schema": {"type": "string"}, "description": "Busca por nome, @instagram, whats ou ideia"},
                        {"name": "instagram", "in": "query", "schema": {"type": "string"}, "description": "Filtra por handle exato do Instagram"},
                        {"name": "categoria", "in": "query", "schema": {"type": "string"}},
                        {"name": "situacao", "in": "query", "schema": {"type": "string"}},
                        {"name": "apenas_vencidos", "in": "query", "schema": {"type": "boolean"}},
                        {"name": "limite", "in": "query", "schema": {"type": "integer"}},
                    ],
                    "responses": {"200": {"description": "Lista filtrada de clientes e contagens"}},
                }
            },
            "/clientes/blocos": {
                "get": {
                    "operationId": "listClientesBlocos",
                    "summary": "Os 8 blocos de cliente (§5) como vistas; sem bloco devolve o resumo com as contagens",
                    "parameters": [
                        {"name": "bloco", "in": "query", "schema": {"type": "string", "enum": ["aguardando_resposta", "responderam", "em_andamento", "tatuaram", "publicacao_agendada", "projeto_publicado", "sem_grana", "fora"]}, "description": "Nome do bloco; omitido = resumo"},
                    ],
                    "responses": {"200": {"description": "Resumo dos blocos ou clientes de um bloco"}},
                }
            },
            "/cliente/interacoes": {
                "get": {
                    "operationId": "getClienteTimeline",
                    "summary": "Lê histórico de interações (timeline) de um cliente específico",
                    "parameters": [
                        {"name": "id", "in": "query", "required": True, "schema": {"type": "integer"}},
                    ],
                    "responses": {"200": {"description": "Timeline do cliente"}},
                }
            },
            "/cliente/publicacoes": {
                "get": {
                    "operationId": "getClientePublicacoes",
                    "summary": "Lista as ligações cliente <-> publicação do Palácio (por id do cliente ou por palacio_id)",
                    "parameters": [
                        {"name": "id", "in": "query", "schema": {"type": "integer"}, "description": "ID do cliente"},
                        {"name": "palacio_id", "in": "query", "schema": {"type": "integer"}, "description": "ID do item do Palácio"},
                    ],
                    "responses": {"200": {"description": "Ligações cliente-publicação"}},
                }
            },
            "/cliente/publicacao/ligar": {
                "post": {
                    "operationId": "ligarClientePublicacao",
                    "summary": "Liga um cliente a uma publicação do Palácio (#ID), com papel e estado (idempotente)",
                    "requestBody": {
                        "required": True,
                        "content": {"application/json": {"schema": {"$ref": "#/components/schemas/PublicacaoLigacaoInput"}}},
                    },
                    "responses": {"200": {"description": "Ligação criada"}},
                }
            },
            "/cliente/publicacao/desligar": {
                "post": {
                    "operationId": "desligarClientePublicacao",
                    "summary": "Desliga um cliente de uma publicação do Palácio (ou só um papel, se informado)",
                    "requestBody": {
                        "required": True,
                        "content": {"application/json": {"schema": {"$ref": "#/components/schemas/PublicacaoLigacaoInput"}}},
                    },
                    "responses": {"200": {"description": "Ligação removida"}},
                }
            },
            "/agenda": {
                "get": {
                    "operationId": "getAgenda",
                    "summary": "Consulta agenda do estúdio e/ou Agenda do Palácio",
                    "parameters": [
                        {"name": "fonte", "in": "query", "schema": {"type": "string", "enum": ["estudio", "palacio", "tudo"], "default": "tudo"}},
                        {"name": "dia", "in": "query", "schema": {"type": "string"}, "description": "YYYY-MM-DD"},
                        {"name": "de", "in": "query", "schema": {"type": "string"}, "description": "Início da semana YYYY-MM-DD"},
                    ],
                    "responses": {"200": {"description": "Agenda unificada"}},
                }
            },
            "/lead": {
                "post": {
                    "operationId": "upsertLead",
                    "summary": "Cadastra ou atualiza lead com deduplicação automática por @instagram ou WhatsApp",
                    "requestBody": {
                        "required": True,
                        "content": {"application/json": {"schema": {"$ref": "#/components/schemas/LeadInput"}}},
                    },
                    "responses": {"200": {"description": "Lead criado ou atualizado sem duplicar"}},
                }
            },
            "/leads/lote": {
                "post": {
                    "operationId": "upsertLeadsBatch",
                    "summary": "Importa um lote de leads triados de uma só vez com deduplicação",
                    "requestBody": {
                        "required": True,
                        "content": {"application/json": {"schema": {"$ref": "#/components/schemas/LoteLeadsInput"}}},
                    },
                    "responses": {"200": {"description": "Resumo da importação em lote"}},
                }
            },
            "/cliente/update": {
                "post": {
                    "operationId": "updateCliente",
                    "summary": "Atualiza diretamente campos de uma ficha existente por ID (situação, @instagram, próxima ação, valores)",
                    "requestBody": {
                        "required": True,
                        "content": {"application/json": {"schema": {"$ref": "#/components/schemas/ClienteUpdateInput"}}},
                    },
                    "responses": {"200": {"description": "Ficha atualizada"}},
                }
            },
            "/interacao": {
                "post": {
                    "operationId": "addClienteInteracao",
                    "summary": "Regista uma nota ou interação na timeline do cliente",
                    "requestBody": {
                        "required": True,
                        "content": {"application/json": {"schema": {"$ref": "#/components/schemas/InteracaoInput"}}},
                    },
                    "responses": {"200": {"description": "Interação registada"}},
                }
            },
            "/cliente/interacao/classificar": {
                "post": {
                    "operationId": "classificarClienteInteracao",
                    "summary": "Classifica uma interação que já existe (só tipo='mensagem' e direcao='chegou'; enum fechado)",
                    "requestBody": {
                        "required": True,
                        "content": {"application/json": {"schema": {"$ref": "#/components/schemas/ClassificarInteracaoInput"}}},
                    },
                    "responses": {"200": {"description": "Interação classificada"}},
                }
            },
            "/mensagem": {
                "post": {
                    "operationId": "prepareMensagemAto",
                    "summary": "Prepara rascunho de Ato 1 (reabordagem) ou Ato 2 (Projetos Exclusivos + retorno +2d) para aprovação de Marcus",
                    "requestBody": {
                        "required": True,
                        "content": {"application/json": {"schema": {"$ref": "#/components/schemas/MensagemAtoInput"}}},
                    },
                    "responses": {"200": {"description": "Texto e link prontos para envio humano"}},
                }
            },
            "/palacio/add": {
                "post": {
                    "operationId": "addPalacioTask",
                    "summary": "Adiciona pauta editorial (post/story/carrossel/reels) ou tarefa na Agenda do Palácio",
                    "requestBody": {
                        "required": True,
                        "content": {"application/json": {"schema": {"$ref": "#/components/schemas/PalacioItemInput"}}},
                    },
                    "responses": {"200": {"description": "Item adicionado na Agenda do Palácio"}},
                }
            },
            "/palacio/update": {
                "post": {
                    "operationId": "updatePalacioTask",
                    "summary": "Edita campos editoriais de um item/publicação existente no Palácio por ID",
                    "requestBody": {
                        "required": True,
                        "content": {"application/json": {"schema": {"$ref": "#/components/schemas/PalacioUpdateInput"}}},
                    },
                    "responses": {"200": {"description": "Item atualizado no Palácio"}},
                }
            },
            "/palacio/feito": {
                "post": {
                    "operationId": "markPalacioTaskDone",
                    "summary": "Marca ou desmarca um item do Palácio como concluído por ID",
                    "requestBody": {
                        "required": True,
                        "content": {
                            "application/json": {
                                "schema": {
                                    "type": "object",
                                    "required": ["id"],
                                    "properties": {
                                        "id": {"type": "integer"},
                                        "feito": {"type": "boolean", "default": True},
                                    },
                                }
                            }
                        },
                    },
                    "responses": {"200": {"description": "Estado atualizado"}},
                }
            },
            "/chamados": {
                "get": {
                    "operationId": "getRavenDispatches",
                    "summary": "Lê chamados diretos e mensagens enviados pela Raven ao Mercúrio",
                    "responses": {"200": {"description": "Fila de mensagens Raven <-> Mercúrio"}},
                }
            },
            "/chamados/responder": {
                "post": {
                    "operationId": "replyToRaven",
                    "summary": "Envia uma mensagem ou alerta com prioridade direta do Mercúrio para a Raven",
                    "requestBody": {
                        "required": True,
                        "content": {
                            "application/json": {
                                "schema": {
                                    "type": "object",
                                    "required": ["mensagem"],
                                    "properties": {
                                        "assunto": {"type": "string"},
                                        "em_resposta_a": {"type": "string"},
                                        "prioridade": {"type": "string", "enum": prioridades, "default": "normal"},
                                        "categoria": {"type": "string", "enum": categorias, "default": "geral"},
                                        "acao_requerida": {"type": "string", "description": "Próximo passo claro que Marcus/Raven precisa tomar"},
                                        "prazo_em": {"type": "string", "description": "Prazo opcional (ex.: 2026-12-09T12:00:00-03:00)"},
                                        "foto": {"type": "string", "description": "URL ou caminho opcional da foto do post/chamado"},
                                        "tipo_midia": {"type": "string", "enum": ["feed", "story", "reels", ""]},
                                        "cliente_id": {"type": "integer", "description": "ID opcional do cliente vinculado"},
                                        "mensagem": {"type": "string"},
                                    },
                                }
                            }
                        },
                    },
                    "responses": {"200": {"description": "Mensagem entregue na Estação da Raven"}},
                }
            },
            "/chamados/novo": {
                "post": {
                    "operationId": "createChamado",
                    "summary": "Abre um chamado avulso novo do Mercúrio para a Raven sem depender de em_resposta_a",
                    "requestBody": {
                        "required": True,
                        "content": {
                            "application/json": {
                                "schema": {
                                    "type": "object",
                                    "required": ["assunto", "mensagem"],
                                    "properties": {
                                        "assunto": {"type": "string"},
                                        "prioridade": {"type": "string", "enum": prioridades, "default": "normal"},
                                        "categoria": {"type": "string", "enum": categorias, "default": "geral"},
                                        "acao_requerida": {"type": "string"},
                                        "prazo_em": {"type": "string"},
                                        "foto": {"type": "string"},
                                        "tipo_midia": {"type": "string", "enum": ["feed", "story", "reels", ""]},
                                        "cliente_id": {"type": "integer"},
                                        "mensagem": {"type": "string"},
                                    },
                                }
                            }
                        },
                    },
                    "responses": {"200": {"description": "Chamado aberto na Estação da Raven"}},
                }
            },
            "/chamados/resolver": {
                "post": {
                    "operationId": "resolveChamado",
                    "summary": "Marca um chamado urgente/prioritário como resolvido ou reaberto",
                    "requestBody": {
                        "required": True,
                        "content": {
                            "application/json": {
                                "schema": {
                                    "type": "object",
                                    "required": ["id"],
                                    "properties": {
                                        "id": {"type": "string"},
                                        "resolvido": {"type": "boolean", "default": True},
                                        "autor": {"type": "string", "default": "Mercurio"},
                                    },
                                }
                            }
                        },
                    },
                    "responses": {"200": {"description": "Estado atualizado"}},
                }
            },
            "/mesa": {
                "get": {
                    "operationId": "getMesaDoDebate",
                    "summary": "Lê o texto vivo da Mesa do Debate sincronizado com o Drive",
                    "responses": {"200": {"description": "Conteúdo da Mesa do Debate"}},
                },
                "post": {
                    "operationId": "saveMesaDoDebate",
                    "summary": "Salva e sincroniza a Mesa do Debate com o Google Drive",
                    "requestBody": {
                        "required": True,
                        "content": {
                            "application/json": {
                                "schema": {
                                    "type": "object",
                                    "required": ["conteudo"],
                                    "properties": {
                                        "autor": {"type": "string", "default": "Mercurio"},
                                        "modo": {
                                            "type": "string",
                                            "enum": ["substituir", "anexar", "arquivar_resolvido"],
                                            "default": "substituir",
                                            "description": "substituir (gera snapshot antes), anexar (acumula com data), arquivar_resolvido (move item concluido para mesa_resolvidos.md)",
                                        },
                                        "conteudo": {"type": "string"},
                                    },
                                }
                            }
                        },
                    },
                    "responses": {"200": {"description": "Mesa salva e sincronizada"}},
                },
            },
            "/entregas": {
                "get": {
                    "operationId": "getManifestoEntregas",
                    "summary": "Lê e atualiza manifesto_entregas.json com artes e PDFs em 01 - Raven para Mercurio, espelhando imagens do Palco em publicacoes/palco/",
                    "responses": {"200": {"description": "Manifesto de entregas sem PII"}},
                }
            },
            "/pauta-agenda": {
                "get": {
                    "operationId": "getPautaPorAgenda",
                    "summary": "Calcula a pauta semanal do Instagram a partir da agenda real e clientes com consentimento (zero PII)",
                    "responses": {"200": {"description": "Diretriz editorial e itens elegíveis do Arquivo Vivo"}},
                }
            },
            "/index": {
                "get": {
                    "operationId": "getOperationalIndex",
                    "summary": "Indice operacional: lista chamados abertos e divide obrigacoes entre Mercurio, Raven e Marcus",
                    "responses": {"200": {"description": "Divisao de obrigacoes e chamados em aberto"}},
                }
            },
        },
    }
