/**
 * MODAL UI & TOASTS · A VOZ DA SENTENÇA
 * Gerencia modais de confirmação de exclusão física, diálogos de exportação e toasts.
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
      this.closeModal(true);
    });

    this.modalBackdrop.addEventListener('click', (e) => {
      if (e.target === this.modalBackdrop) {
        this.closeModal(false);
      }
    });

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && this.modalBackdrop.classList.contains('open')) {
        this.closeModal(false);
      }
    });
  }

  /**
   * Abre um modal de confirmação retornando uma Promise<boolean>
   */
  confirm({ title, message, confirmText = 'Confirmar', isDanger = false }) {
    return new Promise((resolve) => {
      this._activeResolver = resolve;
      this.modalTitle.textContent = title;
      this.modalBody.innerHTML = message;
      this.modalBtnConfirm.textContent = confirmText;

      if (isDanger) {
        this.modalBtnConfirm.className = 'btn-forge btn-blood';
      } else {
        this.modalBtnConfirm.className = 'btn-forge btn-gold';
      }

      this.modalBtnCancel.style.display = 'inline-flex';
      this.modalBackdrop.classList.add('open');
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
      this.modalBtnConfirm.className = 'btn-forge btn-gold';
      this.modalBtnCancel.style.display = 'none';
      this.modalBackdrop.classList.add('open');
    });
  }

  closeModal(confirmed) {
    this.modalBackdrop.classList.remove('open');
    if (this._activeResolver) {
      this._activeResolver(confirmed);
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
