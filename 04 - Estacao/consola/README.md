# A Consola da Raven

A **estação de trabalho** da Raven (React + TypeScript + Vite + R3F). O visor era
uma cara num navegador; a consola é o sítio de onde se trabalha: avatar, chat,
sistemas e servidores, com **um estado e N painéis** (Zustand).

> Plano e doutrina: `../visor/PLANO-CONSOLA-RAVEN.md`.
> O rosto 3D é híbrido — o R3F monta a cena, o modelo é imperativo (`Face.tsx` / `avatar/VRMBusto.tsx`).
> **Avatar VRM ativo:** `public/assets/raven.vrm` (o modelo definitivo, versionado). O botão **VRM/GLB** alterna com o legado `legado/raven_v4.glb`; **Inteiro** mostra o corpo. No menu `⋯`: **Mostrar corpo** e **Sons ON/OFF** (efeitos; **default OFF**; a voz tem o 🔊 próprio e **default ON**). A **fala em fluxo** (TTS na primeira frase) requer reiniciar o plugin do opencode e o hub; sem isso, one-shot. O **microfone** (🎙️) ativa o VAD: com cancelamento de eco, falar por cima **interrompe** a Raven. O corpo anima-se com o **mixer** sobre o rig normalizado do VRM; os gestos vêm do `anim` das frases (`[ANIM:pose_raven]`). Plano e laudo: `../02-arquitetura/plano-avatar-vrm-consola-2026-10-20.md`.

---

## Arrancar

Precisa de **dois** processos: o **hub** (o servidor da Raven) e o **Vite** (a consola).

```powershell
# 1. O hub — na pasta ../visor
python servidor.py            # http://127.0.0.1:8770

# 2. A consola — nesta pasta
npm install                   # só na primeira vez
npm run dev                   # http://localhost:5173
```

> Depois de mexer no **plugin** (`../.opencode/plugin/visor_raven.ts`) é preciso
> reiniciar o opencode; depois de mexer no **hub**, reiniciar o hub.

## Testes

```powershell
npm test                                  # 61 testes (node --test)
python ..\visor\test_parsear_fala.py      # 19 verificações do contrato do hub
```

O Vite faz **proxy** de `/api`, `/eventos`, `/sfx` e `/admin` para o hub
(`127.0.0.1:8770`): a consola fala com o hub como se fosse a mesma origem. Sem CORS.

---

## Conversar por chat pelo telemóvel (mesma rede Wi-Fi)

A consola **já escuta na rede** (`server.host: true`). Não precisa de mudar nada.

1. Descobre o IP do PC: `ipconfig` → *IPv4 Address* (`192.168.x.x`).
2. No telemóvel (mesma Wi-Fi), abre:

   ```
   http://<IP-do-PC>:5173/
   ```

3. Escreve no campo do chat. A fala vai pelo **nervo** (`/api/fala`) até ao
   opencode no PC, que a entrega ao agente real; a resposta volta pelo SSE e
   aparece no chat do telemóvel.

O **hub fica privado** (`127.0.0.1`): só o Vite é exposto, e é ele que chega ao
hub, do PC. Para expor o hub diretamente, ver `servidor.py --host` (quando existir).

O **Firewall do Windows** pode perguntar na primeira vez — permite o `node.exe`
na rede **Privada**.

### O que funciona e o que não (no telemóvel, por HTTP)

| Função no telemóvel | Por `http://` | Por `https://` |
|---|---|---|
| Chat, avatar, sistemas, servidores | ✅ | ✅ |
| **Visão** (webcam) e **Escuta** (microfone) | ❌ bloqueado | ✅ |
| Reprodução de áudio (voz TTS / sons) | ✅ | ✅ |

Motivo: o browser só dá acesso à **câmara e ao microfone** em *contexto seguro*
(`https://` ou `localhost`). Para os teres no telemóvel, precisas de HTTPS
(certificado local ou um túnel com TLS).

---

## Outros comandos

```powershell
npm run build     # tsc + vite build  → dist/
npm run preview   # serve a build na LAN (com proxy, como o dev)
npm run lint      # oxlint
```

## Estrutura

```
src/
  App.tsx          os painéis: Cabeçalho · Avatar · Chat · Input · Sistemas · Servidores
  cara/            Face.tsx (a cara 3D, imperativa) · estados.ts (o mapa dos estados)
  canais/hub.ts    o fio com o hub (SSE + nervo + pulso + mordomo)
  estado/loja.ts   o estado único (Zustand): estado, falas, pulso, telemetria
```
