/**
 * VOID_OS · Isometric Town Builder Service Worker v3.0
 * Garante carregamento offline granular e resiliência soberana no mobile.
 * Protocolo do Arquiteto do Vazio.
 */
const CACHE_NAME = "void-os-town-builder-v9.9";
const ASSETS = [
  "./",
  "./index.html",
  "./benchmark-worker.html",
  "./manifest.json",
  "./vendor/three.min.js",
  "./vendor/fflate.min.js",
  "./vendor/FBXLoader.js",
  "./vendor/GLTFLoader.js",
  "./vendor/OrbitControls.js",
  "./css/void_tokens.css",
  "./css/void_layout.css",
  "./css/void_drawer.css",
  "./css/void_modals.css",
  "./js/main.js",
  "./js/core/EngineRegistry.js",
  "./js/core/SoundSystem.js",
  "./js/core/NotificationHub.js",
  "./js/core/GameState.js",
  "./js/core/ParticlePool.js",
  "./js/data/DB_Ordens.js",
  "./js/data/DB_Tomos.js",
  "./js/data/DB_Bits.js",
  "./js/data/DB_Catalogo.js",
  "./js/data/catalogo_ato1_floresta.js",
  "./js/data/DB_Lore.js",
  "./js/data/DB_FBX_Lore.js",
  "./js/data/manifesto_necro_void.json",
  "./js/engine/WorldSystem.js",
  "./js/engine/FBXModelManager.js",
  "./js/engine/CharacterSystem3D.js",
  "./js/engine/TerrainTextureGenerator.js",
  "./js/engine/ThreeParticleShaderSystem.js",
  "./js/engine/ThreeMapEngine.js",
  "./js/engine/InfluenceSphereSystem.js",
  "./js/engine/ForegroundLayerSystem.js",
  "./js/engine/AbyssalVeinsGenerator.js",
  "./js/engine/InteriorSubmapSystem.js",
  "./js/engine/DebugSystem.js",
  "./js/engine/AtlasCache.js",
  "./js/engine/RenderSystem.js",
  "./js/engine/JobBoard.js",
  "./js/engine/AgentSystem.js",
  "./js/input/TouchHandler.js",
  "./js/ui/DrawerUI.js",
  "./js/ui/InspecaoModal.js",
  "./js/ui/PresetSystem.js",
  "./js/ui/RadialTouchMenu.js"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  event.respondWith(
    caches.match(event.request).then((cached) => {
      const networkFetch = fetch(event.request)
        .then((response) => {
          if (response && response.status === 200) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
          }
          return response;
        })
        .catch(() => cached);
      return cached || networkFetch;
    })
  );
});
