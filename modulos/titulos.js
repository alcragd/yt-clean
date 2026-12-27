(() => {
  const api = globalThis.browser ?? globalThis.chrome;
  const SELECTOR = [
    'a.ytLockupMetadataViewModelTitle',
    'a#video-title', 'a#video-title-link',
    'ytd-compact-video-renderer #video-title',
    'h1.ytd-watch-metadata yt-formatted-string',
    'a.ytp-title-link'
  ].join(',');
  const MAX_CACHE = 6000;
  const PARALELO = 3;

  const cache = new Map();
  const cola = [];
  const pidiendo = new Set();
  let activas = 0, cargado = false, guardarT = null;

  const vivo = () => { try { return !!api?.runtime?.id; } catch { return false; } };

  (vivo() ? api.storage.local.get('titulos') : Promise.resolve({})).then(({ titulos }) => {
    for (const [id, t] of Object.entries(titulos || {})) cache.set(id, t);
    cargado = true;
    revisar();
  }).catch(() => { cargado = true; revisar(); });

  function guardar() {
    clearTimeout(guardarT);
    guardarT = setTimeout(() => {
      if (!vivo()) return;
      while (cache.size > MAX_CACHE) cache.delete(cache.keys().next().value);
      try { api.storage.local.set({ titulos: Object.fromEntries(cache) }); } catch {}
    }, 3000);
  }

  function idDe(el) {
    if (el.matches('h1 yt-formatted-string, h1.ytd-watch-metadata yt-formatted-string')) return new URLSearchParams(location.search).get('v');
    const a = el.closest('a') || el;
    const href = a.getAttribute('href') || '';
    return href.match(/[?&]v=([\w-]{11})/)?.[1] || href.match(/\/shorts\/([\w-]{11})/)?.[1] || null;
  }

  function poner(el, titulo) {
    const hoja = [...el.querySelectorAll('*')].reverse().find((x) => !x.children.length && x.textContent.trim()) || el;
    if (hoja.textContent.trim() !== titulo) hoja.textContent = titulo;
    if (el.hasAttribute('title')) el.setAttribute('title', titulo);
    el.closest('h3[title]')?.setAttribute('title', titulo);
  }

  async function pedir(id) {
    activas++;
    try {
      const r = await fetch(`/oembed?format=json&url=${encodeURIComponent('https://www.youtube.com/watch?v=' + id)}`);
      const t = r.ok ? (await r.json()).title : null;
      if (t) { cache.set(id, t); guardar(); }
      else cache.set(id, '');
    } catch {}
    activas--;
    pidiendo.delete(id);
    aplicarA(id);
    siguiente();
  }

  function siguiente() {
    while (activas < PARALELO && cola.length) {
      const id = cola.shift();
      if (!cache.has(id)) pedir(id); else pidiendo.delete(id);
    }
  }

  function aplicarA(id) {
    const t = cache.get(id);
    if (!t) return;
    document.querySelectorAll(SELECTOR).forEach((el) => { if (idDe(el) === id) poner(el, t); });
  }

  function revisar() {
    if (!cargado) return;
    for (const el of document.querySelectorAll(SELECTOR)) {
      const id = idDe(el);
      if (!id) continue;
      const t = cache.get(id);
      if (t) { poner(el, t); continue; }
      if (t === '' || pidiendo.has(id)) continue;
      pidiendo.add(id);
      cola.push(id);
    }
    siguiente();
  }

  let pendiente = false;
  const programar = () => {
    if (pendiente) return;
    pendiente = true;
    setTimeout(() => { pendiente = false; revisar(); }, 400);
  };
  new MutationObserver(programar).observe(document.documentElement, { childList: true, subtree: true });
  document.addEventListener('yt-navigate-finish', programar);
})();