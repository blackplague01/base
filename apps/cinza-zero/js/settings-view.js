import { store, escapeHtml } from './store.js';

function toLocalDateTimeInputValue(timestamp) {
  const date = timestamp ? new Date(timestamp) : new Date();
  const offset = date.getTimezoneOffset();
  const local = new Date(date.getTime() - offset * 60000);
  return local.toISOString().slice(0, 16);
}

function formatDurationShort(ms) {
  const totalMin = Math.floor(ms / 60000);
  if (totalMin < 60) return `${totalMin} min`;
  const hours = Math.floor(totalMin / 60);
  if (hours < 24) return `${hours}h ${totalMin % 60}m`;
  const days = Math.floor(hours / 24);
  return `${days}d ${hours % 24}h`;
}

export function createSettingsView(container, { onToast, onNavigate }) {
  const cleanups = [];

  function bind(el, event, handler) {
    if (!el) return;
    el.addEventListener(event, handler);
    cleanups.push(() => el.removeEventListener(event, handler));
  }

  function clearBindings() {
    while (cleanups.length > 0) {
      cleanups.pop()();
    }
  }

  function render() {
    clearBindings();
    const state = store.getState();
    const cfg = state.config;

    const attemptsHtml = state.attempts.length > 0
      ? state.attempts.map((a) => {
          const dt = new Date(a.endedAt).toLocaleDateString('pt-BR', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric'
          });
          return `
            <div class="log-item">
              <div class="log-item-head">
                <span class="log-tag">Ciclo encerrado em ${escapeHtml(dt)}</span>
                <span class="milestone-badge">${escapeHtml(formatDurationShort(a.durationMs))}</span>
              </div>
              ${a.note ? `<p class="log-note">${escapeHtml(a.note)}</p>` : ''}
            </div>
          `;
        }).join('')
      : '<p class="empty-state">Nenhum reinício registrado. Sua linha permanece íntegra.</p>';

    container.innerHTML = `
      <section class="gothic-card">
        <div class="section-title"><span>⚙️ Calibração do Pacto</span></div>
        <form id="settings-form" class="form-grid">
          <div class="form-grid two-col">
            <div class="field">
              <label for="cfg-datetime">Data e hora do corte seco</label>
              <input id="cfg-datetime" type="datetime-local" class="input" value="${toLocalDateTimeInputValue(cfg.quitTimestamp)}" required>
            </div>
            <div class="field">
              <label for="cfg-cigs-day">Cigarros por dia (antes)</label>
              <input id="cfg-cigs-day" type="number" min="1" max="120" class="input" value="${cfg.cigsPerDay}" required>
            </div>
          </div>

          <div class="form-grid two-col">
            <div class="field">
              <label for="cfg-pack-price">Preço do maço (R$)</label>
              <input id="cfg-pack-price" type="number" step="0.5" min="1" max="500" class="input" value="${cfg.packPrice.toFixed(2)}" required>
            </div>
            <div class="field">
              <label for="cfg-cigs-pack">Cigarros por maço</label>
              <input id="cfg-cigs-pack" type="number" min="1" max="100" class="input" value="${cfg.cigsPerPack}" required>
            </div>
          </div>

          <div class="field">
            <label for="cfg-anchor">Frase-âncora pessoal</label>
            <textarea id="cfg-anchor" class="textarea" maxlength="280">${escapeHtml(cfg.anchorReason)}</textarea>
          </div>

          <label class="check-item">
            <input type="checkbox" id="cfg-sound" ${cfg.soundEnabled ? 'checked' : ''}>
            <span>Ativar pulso sonoro suave nas mudanças de fase da respiração</span>
          </label>

          <button type="submit" class="btn btn-gold">Salvar Calibração</button>
        </form>
      </section>

      <section class="gothic-card">
        <div class="section-title"><span>💾 Backup Portátil (PC ↔ Celular)</span></div>
        <p class="section-subtitle">
          Seus dados ficam 100% offline no navegador. Exporte o arquivo JSON para guardar ou transferir entre dispositivos.
        </p>
        <div class="btn-row">
          <button type="button" class="btn btn-outline" id="btn-export-json">Baixar Backup JSON</button>
          <label class="btn btn-outline" for="input-import-json" style="cursor:pointer;">
            Importar Backup JSON
          </label>
          <input type="file" id="input-import-json" accept="application/json,.json" class="hidden">
        </div>
      </section>

      <section class="gothic-card">
        <div class="section-title"><span>🩸 Registro Honesto de Recaída</span></div>
        <p class="section-subtitle">
          Se houver um deslize, não abandone o protocolo nem apague seus gatilhos. Registre o ciclo anterior e retome a contagem imediatamente.
        </p>
        <div class="form-grid">
          <div class="field">
            <label for="relapse-note">O que levou ao deslize? (opcional)</label>
            <input type="text" id="relapse-note" class="input" placeholder="Ex: estresse acumulado à noite" maxlength="240">
          </div>
          <div class="btn-row">
            <button type="button" class="btn btn-danger" id="btn-record-relapse">
              Registrar Deslize e Reiniciar Agora
            </button>
          </div>
        </div>
      </section>

      <section class="gothic-card">
        <div class="section-title"><span>🕰️ Ciclos Anteriores</span></div>
        <div class="log-list">
          ${attemptsHtml}
        </div>
      </section>

      <section class="gothic-card">
        <div class="section-title"><span>🧹 Limpeza Total</span></div>
        <p class="section-subtitle">
          Apaga o cronômetro, gatilhos e ciclos de teste locais para deixar o aplicativo virgem antes do seu marco zero real.
        </p>
        <div class="btn-row">
          <button type="button" class="btn btn-danger" id="btn-reset-all">
            Zerar Todos os Dados
          </button>
        </div>
      </section>
    `;

    bind(container.querySelector('#settings-form'), 'submit', (e) => {
      e.preventDefault();
      const dtVal = container.querySelector('#cfg-datetime').value;
      const parsed = dtVal ? new Date(dtVal).getTime() : Date.now();
      const quitTimestamp = Number.isFinite(parsed) ? Math.min(parsed, Date.now()) : Date.now();

      store.updateConfig({
        started: true,
        quitTimestamp,
        cigsPerDay: Number(container.querySelector('#cfg-cigs-day').value),
        packPrice: Number(container.querySelector('#cfg-pack-price').value),
        cigsPerPack: Number(container.querySelector('#cfg-cigs-pack').value),
        anchorReason: container.querySelector('#cfg-anchor').value,
        soundEnabled: container.querySelector('#cfg-sound').checked
      });
      onToast('Calibração do Pacto atualizada.');
    });

    bind(container.querySelector('#btn-export-json'), 'click', () => {
      const json = store.exportJSON();
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      const stamp = new Date().toISOString().slice(0, 10);
      a.href = url;
      a.download = `cinza-zero-backup-${stamp}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      onToast('Backup JSON exportado.');
    });

    bind(container.querySelector('#input-import-json'), 'change', (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          store.importJSON(String(reader.result || ''));
          onToast('Backup importado com sucesso.');
        } catch {
          onToast('Arquivo JSON inválido.');
        }
      };
      reader.readAsText(file);
    });

    bind(container.querySelector('#btn-record-relapse'), 'click', () => {
      const confirmed = window.confirm(
        'Registrar recaída e reiniciar o cronômetro para agora? Seu diário de gatilhos será mantido intacto.'
      );
      if (!confirmed) return;
      const note = container.querySelector('#relapse-note').value;
      store.recordRelapse(note);
      onToast('Ciclo arquivado. Novo corte seco iniciado agora — siga firme.');
    });

    let confirmResetArmed = false;
    let confirmResetTimer = null;
    cleanups.push(() => {
      if (confirmResetTimer) clearTimeout(confirmResetTimer);
    });

    const btnReset = container.querySelector('#btn-reset-all');
    bind(btnReset, 'click', () => {
      if (!confirmResetArmed) {
        confirmResetArmed = true;
        btnReset.textContent = 'Clique Novamente para Confirmar';
        confirmResetTimer = setTimeout(() => {
          confirmResetArmed = false;
          if (btnReset) btnReset.textContent = 'Zerar Todos os Dados';
        }, 5000);
        return;
      }
      if (confirmResetTimer) clearTimeout(confirmResetTimer);
      store.resetAll();
      onToast('Aplicativo zerado e pronto para o seu marco zero.');
      onNavigate('dashboard');
    });
  }

  const onStoreChange = () => render();
  store.addEventListener('change', onStoreChange);
  render();

  return {
    destroy() {
      clearBindings();
      store.removeEventListener('change', onStoreChange);
    }
  };
}
