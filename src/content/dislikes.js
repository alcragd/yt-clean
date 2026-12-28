(() => {
  const api = globalThis.browser ?? globalThis.chrome;
  const API_URL = 'https://returnyoutubedislikeapi.com/votes?videoId=';
  const CACHE_KEY = 'ytc_dislikes_cache';
  const CACHE_TTL_MS = 6 * 60 * 60 * 1000; // 6 horas
  const SPAN_ID = 'yt-clean-dislike-count';

  const memoria = new Map();
  let videoActual = null;
  let enCurso = null;

  const formatoCorto = new Intl.NumberFormat(document.documentElement.lang || 'es', {
    notation: 'compact',
    maximumFractionDigits: 1,
  });

  function obtenerVideoId() {
    if (!location.pathname.startsWith('/watch')) return null;
    return new URLSearchParams(location.search).get('v');
  }

  async function leerCache(videoId) {
    if (memoria.has(videoId)) {
      const item = memoria.get(videoId);
      if (Date.now() - item.ts < CACHE_TTL_MS) return item.dislikes;
    }

    try {
      const data = await api.storage.local.get(CACHE_KEY);
      const cache = data?.[CACHE_KEY] || {};
      const item = cache[videoId];
      if (item && Date.now() - item.ts < CACHE_TTL_MS) {
        memoria.set(videoId, item);
        return item.dislikes;
      }
    } catch {}

    return null;
  }

  async function guardarCache(videoId, dislikes) {
    const entrada = { dislikes, ts: Date.now() };
    memoria.set(videoId, entrada);

    try {
      const data = await api.storage.local.get(CACHE_KEY);
      const cache = data?.[CACHE_KEY] || {};
      cache[videoId] = entrada;

      // Limita el tamaño de la caché a los últimos 100 vídeos
      const ids = Object.keys(cache);
      if (ids.length > 100) {
        ids
          .sort((a, b) => cache[a].ts - cache[b].ts)
          .slice(0, ids.length - 100)
          .forEach((id) => delete cache[id]);
      }

      await api.storage.local.set({ [CACHE_KEY]: cache });
    } catch {}
  }

  async function obtenerDislikes(videoId) {
    const cacheado = await leerCache(videoId);
    if (cacheado !== null) return cacheado;

    try {
      const res = await fetch(`${API_URL}${encodeURIComponent(videoId)}`);
      if (!res.ok) {
        console.warn('[ytc-dislikes] HTTP error:', res.status);
        return null;
      }
      const json = await res.json();
      if (typeof json.dislikes === 'number') {
        await guardarCache(videoId, json.dislikes);
        return json.dislikes;
      }
    } catch (e) {
      console.error('[ytc-dislikes] fetch error:', e);
    }

    return null;
  }

  function buscarBotonDislike() {
    return (
      document.querySelector('ytd-watch-metadata dislike-button-view-model button') ||
      document.querySelector('ytd-watch-metadata #segmented-dislike-button button') ||
      document.querySelector('dislike-button-view-model button[aria-label]')
    );
  }

  function inyectarNumero(cantidad) {
    const btn = buscarBotonDislike();
    if (!btn) return false;

    let span = btn.querySelector(`#${SPAN_ID}`);
    if (!span) {
      span = document.createElement('span');
      span.id = SPAN_ID;
      btn.appendChild(span);
    }

    const texto = formatoCorto.format(cantidad);
    if (span.textContent !== texto) {
      span.textContent = texto;
    }

    // Guarda el número exacto en el tooltip nativo
    btn.title = `${cantidad.toLocaleString()} no me gusta`;
    return true;
  }

  async function actualizar() {
    const videoId = obtenerVideoId();
    if (!videoId) return;

    if (videoId === videoActual && document.getElementById(SPAN_ID)) return;
    if (enCurso === videoId) return;

    videoActual = videoId;
    enCurso = videoId;

    const dislikes = await obtenerDislikes(videoId);
    enCurso = null;

    // Si el usuario cambió de vídeo mientras respondía la API, aborta
    if (videoId !== obtenerVideoId() || dislikes === null) return;

    if (!inyectarNumero(dislikes)) {
      // Si el botón aún no terminaba de renderizar en SPA, reintenta brevemente
      setTimeout(() => {
        if (videoId === obtenerVideoId()) inyectarNumero(dislikes);
      }, 400);
    }
  }

  let timer = null;
  const programar = () => {
    clearTimeout(timer);
    timer = setTimeout(actualizar, 250);
  };

  document.addEventListener('yt-navigate-finish', () => {
    videoActual = null;
    programar();
  });

  new MutationObserver(() => {
    if (obtenerVideoId() && !document.getElementById(SPAN_ID)) {
      programar();
    }
  }).observe(document.documentElement, { childList: true, subtree: true });


  programar();
})();