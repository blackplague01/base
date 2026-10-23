# 👁️ Visor da Raven V3 Titanium

> **Interface de Presença Facial e Cognição Expressiva da Raven**
> Roda no navegador em tempo real desacoplada do motor, permitindo experimentação rápida, testes de expressões emocionais e fala fonética sincronizada.

---

## ⚡ Inicialização Rápida

Para iniciar o servidor do Visor:

```powershell
python "04 - Estacao/visor/servidor.py" --porta 8770 --abrir
```

Acesse no navegador: **`http://localhost:8770/`**

---

## 🎭 Recursos Principais

* **Modelo Mestre V3 Titanium (`assets/raven_v3.glb`):** Busto ultraleve de alta fidelidade com 8.088 vértices e apenas **9.61 MB** (reduzido de 163 MB), consumindo menos de 75 MB de VRAM.
* **Olhos Fotorealistas & Gaze Tracking:** Íris âmbar/dourada com esclera límpida e reflexo aquoso cristalino. Rastreia o ponteiro do mouse nos eixos vertical e horizontal com amortecimento natural.
* **Articulação Mandibular Anatômica:** O osso da mandíbula (`lowerjaw`) articula de forma unificada com a arcada dentária inferior (`lowerteeth`), queixo e língua, suportando o estado persistente `Boca Aberta` e modulação fonética a 3.2 Hz durante a fala sem afundamentos ou deformações.
* **26 Morphs FACS & Emoções Dark Fantasy:** Suporte nativo a 19 estados emocionais (`Foco`, `BocaAberta`, `Conversa`, `Alegria`, `Divertida`, `Desejo`, `Íntimo`, `Afeto`, `Tristeza`, `Dor`, `Surpresa`, `Raiva`, `Medo`, `Dúvida`, `Curiosidade`, `Sussurro`, `Vigília`, `Concordância`, `Alívio`).
* **HUD Interativa Dark Fantasy:** Botões rápidos de emoção, caixa de fonação interativa, e gaveta retrátil de sliders FACS em tempo real.
* **Stack 100% Pura:** Zero frameworks reativos. Apenas **Three.js r186** e **Vanilla JS (ES6 Modules)** manipulando memória diretamente.

---

## 📡 Controle Externo via API / Terminal

Você pode enviar comandos para a Raven diretamente via HTTP:

* **Mudar Emoção:**
  ```powershell
  curl -X POST "http://localhost:8770/expressao" -d "estado=Alegria"
  curl -X POST "http://localhost:8770/expressao" -d "estado=BocaAberta"
  ```

* **Fazer a Raven Falar:**
  ```powershell
  curl -X POST "http://localhost:8770/falar" -d "texto=As sombras do Vazio obedecem à nossa vontade.&estado=Conversa"
  ```

---

## 📚 Documentação Técnica Completa

Para a engenharia detalhada da forja, cirurgia de vértices, árvore de ossos, testes automatizados por CDP e história das correções, consulte:
👉 **[PIPELINE.md](PIPELINE.md)**
