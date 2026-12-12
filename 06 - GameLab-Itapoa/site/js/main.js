/**
 * main.js — Comportamento leve da vitrine GameLab Itapoá.
 * Gerencia recarga e modo tela cheia do iframe do jogo com limpeza segura de listeners.
 */

const ac = new AbortController();
const { signal } = ac;

const iframe = document.getElementById('game-iframe');
const frameWrap = document.getElementById('game-frame-wrap');
const btnReload = document.getElementById('btn-reload-game');
const btnFullscreen = document.getElementById('btn-fullscreen-game');

if (btnReload && iframe) {
  btnReload.addEventListener(
    'click',
    () => {
      const currentSrc = iframe.getAttribute('src') || 'jogos/jogo-01/index.html';
      iframe.setAttribute('src', currentSrc);
    },
    { signal }
  );
}

if (btnFullscreen && frameWrap) {
  btnFullscreen.addEventListener(
    'click',
    async () => {
      try {
        if (!document.fullscreenElement) {
          if (frameWrap.requestFullscreen) {
            await frameWrap.requestFullscreen();
          } else if (iframe) {
            window.open(iframe.src, '_blank', 'noopener,noreferrer');
          }
        } else if (document.exitFullscreen) {
          await document.exitFullscreen();
        }
      } catch {
        if (iframe) {
          window.open(iframe.src, '_blank', 'noopener,noreferrer');
        }
      }
    },
    { signal }
  );
}

window.addEventListener(
  'beforeunload',
  () => {
    ac.abort();
  },
  { signal }
);
