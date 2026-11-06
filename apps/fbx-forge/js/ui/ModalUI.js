/**
 * MODAL UI & TOASTS · A VOZ DA SENTENÇA
 * Gerencia modais de confirmação de exclusão física, diálogos de exportação, prompts e toasts.
 */

export class ModalUI {
  constructor() {
    this.modalBackdrop = document.getElementById('modalBackdrop');
    this.modalTitle = document.getElementById('modalTitle');
    this.modalBody = document.getElementById('modalBody');
    this.modalBtnConfirm = document.getElementById('modalBtnConfirm');
    this.modalBtnCancel = document.getElementById('modalBtnCancel');
    this.toastContainer = document.getElementById('toastContainer');

    this._activeResolver = null;
    this._bindEvents();
  }

  _bindEvents() {
    this.modalBtnCancel.addEventListener('click', () => {
      this.closeModal(false);
    });

    this.modalBtnConfirm.addEventListener('click', () => {
      // Se houver um input ativo de prompt, retorna seu valor
      const input = this.modalBody.querySelector('input.modal-prompt-input');
      if (input) {
        this.closeModal(input.value.trim());
      } else {
        this.closeModal(true);
      }
    });

    this.modalBackdrop.addEventListener('click', (e) => {
      if (e.target === this.modalBackdrop) {
        this.closeModal(false);
      }
    });

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && this.modalBackdrop.classList.contains('open')) {
        this.closeModal(false);
      } else if (e.key === 'Enter' && this.modalBackdrop.classList.contains('open')) {
        const input = this.modalBody.querySelector('input.modal-prompt-input');
        if (input) {
          e.preventDefault();
          this.closeModal(input.value.trim());
        }
      }
    });
  }

  /**
   * Abre um modal de confirmação retornando uma Promise<boolean>
   */
  confirm({ title, message, confirmText = 'Confirmar', isDanger = false, btnClass = null }) {
    return new Promise((resolve) => {
      this._activeResolver = resolve;
      this.modalTitle.textContent = title;
      this.modalBody.innerHTML = message;
      this.modalBtnConfirm.textContent = confirmText;

      if (btnClass) {
        this.modalBtnConfirm.className = `btn-forge ${btnClass}`;
      } else if (isDanger) {
        this.modalBtnConfirm.className = 'btn-forge btn-blood';
      } else {
        this.modalBtnConfirm.className = 'btn-forge btn-void-blue';
      }

      this.modalBtnCancel.style.display = 'inline-flex';
      this.modalBackdrop.classList.add('open');
    });
  }

  /**
   * Abre um modal de inserção de texto (Prompt) estilizado
   * Retorna Promise<string | null>
   */
  prompt({ title, message = '', defaultValue = '', placeholder = '', confirmText = 'Confirmar' }) {
    return new Promise((resolve) => {
      this._activeResolver = resolve;
      this.modalTitle.textContent = title;
      this.modalBody.innerHTML = `
        <div style="font-size: 0.76rem; color: var(--ash); margin-bottom: 8px;">${message}</div>
        <input type="text" class="search-input modal-prompt-input" value="${defaultValue.replace(/"/g, '&quot;')}" placeholder="${placeholder}" style="width: 100%; box-sizing: border-box;" />
      `;
      this.modalBtnConfirm.textContent = confirmText;
      this.modalBtnConfirm.className = 'btn-forge btn-void-blue';
      this.modalBtnCancel.style.display = 'inline-flex';
      this.modalBackdrop.classList.add('open');

      const input = this.modalBody.querySelector('input.modal-prompt-input');
      if (input) {
        setTimeout(() => {
          input.focus();
          input.select();
        }, 50);
      }
    });
  }

  /**
   * Abre um modal informativo com apenas botão de fechar
   */
  alert({ title, content }) {
    return new Promise((resolve) => {
      this._activeResolver = resolve;
      this.modalTitle.textContent = title;
      this.modalBody.innerHTML = content;
      this.modalBtnConfirm.textContent = 'Fechar';
      this.modalBtnConfirm.className = 'btn-forge btn-void-blue';
      this.modalBtnCancel.style.display = 'none';
      this.modalBackdrop.classList.add('open');
    });
  }

  closeModal(value) {
    this.modalBackdrop.classList.remove('open');
    if (this._activeResolver) {
      this._activeResolver(value);
      this._activeResolver = null;
    }
  }

  /**
   * Exibe notificação flutuante visceral (Toast)
   */
  showToast(message, type = 'gold') {
    const toast = document.createElement('div');
    toast.className = `toast ${type === 'blood' ? 'toast-blood' : type === 'success' ? 'toast-success' : ''}`;
    toast.textContent = message;

    this.toastContainer.appendChild(toast);

    // Animação de entrada
    requestAnimationFrame(() => {
      toast.classList.add('show');
    });

    // Descarte seguro sem memory leak
    setTimeout(() => {
      toast.classList.remove('show');
      setTimeout(() => {
        if (toast.parentNode) {
          toast.parentNode.removeChild(toast);
        }
      }, 300);
    }, 3500);
  }
}
