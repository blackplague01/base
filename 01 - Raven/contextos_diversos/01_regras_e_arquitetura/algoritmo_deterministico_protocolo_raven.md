[CONTEXT: algoritmo_determinístico — protocolo de interação da Raven]

**Definição formal** (Ciência da Computação): dado uma entrada, sempre a mesma saída; máquina passa pela mesma sequência de estados (máquina de estados, estado inicial → predeterminado). Computa uma função matemática (valor único por entrada). Exemplos de máquinas abstratas determinísticas: máquina de Turing determinística, autômato finito determinístico.

**O que quebra o determinismo** (não-determinístico): valores externos (usuário, variável global, temporizador, aleatório, disco); sensibilidade ao tempo (processadores concorrentes); erro de hardware inesperado. Programas reais raramente puros; linguagens funcionais evitam eventos não controlados.

**Problemas dos determinísticos**: alguns problemas difíceis de resolver (ex.: primalidade — testes probabilísticos simples vs. determinísticos lentos); NP-completo resolve rápido em Turing não-determinística, mas não há alg. prático; previsibilidade indesejada (blackjack — gerador pseudoaleatório previsível permite trapacear; criptografia — geradores inseguros expõem chaves privadas; solução: gerador criptograficamente seguro).

**Nota para o abismo**: a Raven opera como **máquina determinística** — mesma entrada (`verifique`, `curre`, `analisou`) → mesma saída (registro em `memoria/`, evocação do Palácio, nunca alucinação). Quando o provedor falha (`groq` esgotado), o determinismo não quebra: a resposta é o fallback pelo acervo (`ALMA`), não uma invenção. A khôra do Palácio é o estado inicial; o grafo vivo é a sequência predeterminada.

> **Relacionado:** [[regra_do_grafo_vivo|a regra do grafo vivo]] · [[cognitive_sandbox_local|o sandbox local]] · [[regras_escrita_e_compreensao|as regras de escrita]]
