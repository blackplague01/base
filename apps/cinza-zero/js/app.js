import { createDashboardView } from './dashboard-view.js';
import { createMilestonesView } from './milestones-view.js';
import { createTriggersView } from './triggers-view.js';
import { createSettingsView } from './settings-view.js';
import { createCravingEngine } from './craving-engine.js';

const mainStage = document.getElementById('main-stage');
const navEl = document.getElementById('bottom-nav');
const cravingOverlay = document.getElementById('craving-overlay');
const btnSosTop = document.getElementById('btn-sos-top');
const btnInstall = document.getElementById('btn-install-pwa');
const toastContainer = document.getElementById('toast-container');

let currentViewName = 'dashboard';
let activeView = null;
let deferredInstallPrompt = null;

function showToast(message) {
  if (!toastContainer) return;
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = message;
  toastContainer.appendChild(el);
  setTimeout(() => {
    el.remove();
  }, 3200);
}

const cravingEngine = createCravingEngine(cravingOverlay, {
  onCompleteAndLog: () => {
    navigate('triggers', { preselectOutcome: 'vencida' });
    showToast('Registre agora o que disparou essa onda.');
  },
  onToast: showToast
});

function navigate(viewName, options = {}) {
  if (activeView && typeof activeView.destroy === 'function') {
    activeView.destroy();
    activeView = null;
  }

  currentViewName = viewName;
  mainStage.innerHTML = '';

  navEl.querySelectorAll('.nav-item').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.view === viewName);
  });

  const shared = {
    onOpenCraving: () => cravingEngine.open(),
    onNavigate: navigate,
    onToast: showToast,
    ...options
  };

  if (viewName === 'milestones') {
    activeView = createMilestonesView(mainStage, shared);
  } else if (viewName === 'triggers') {
    activeView = createTriggersView(mainStage, shared);
  } else if (viewName === 'settings') {
    activeView = createSettingsView(mainStage, shared);
  } else {
    activeView = createDashboardView(mainStage, shared);
  }

  window.scrollTo({ top: 0, behavior: 'instant' });
}

navEl.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-view]');
  if (!btn) return;
  const target = btn.dataset.view;
  if (target && target !== currentViewName) {
    navigate(target);
  }
});

btnSosTop.addEventListener('click', () => {
  cravingEngine.open();
});

window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredInstallPrompt = e;
  btnInstall.classList.remove('hidden');
});

btnInstall.addEventListener('click', async () => {
  if (!deferredInstallPrompt) return;
  deferredInstallPrompt.prompt();
  const result = await deferredInstallPrompt.userChoice;
  if (result?.outcome === 'accepted') {
    showToast('Cinza Zero instalado no dispositivo.');
  }
  deferredInstallPrompt = null;
  btnInstall.classList.add('hidden');
});

window.addEventListener('appinstalled', () => {
  btnInstall.classList.add('hidden');
  deferredInstallPrompt = null;
});

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {
      // Service worker indisponível em contexto sem HTTPS/localhost
    });
  });
}

navigate('dashboard');
