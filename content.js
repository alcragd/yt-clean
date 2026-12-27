(() => {
  const PARAMS_RASTREO = ['si', 'pp', 'feature', 'fbclid', 'utm_source', 'utm_medium', 'utm_campaign'];

  function limpiarTextoURL(raw) {
    try {
      const url = new URL(raw.trim());
      let cambio = false;
      for (const p of PARAMS_RASTREO) {
        if (url.searchParams.has(p)) {
          url.searchParams.delete(p);
          cambio = true;
        }
      }
      return cambio ? url.toString() : raw;
    } catch {
      return raw;
    }
  }

  function redirigirShort() {
    const m = location.pathname.match(/^\/shorts\/([\w-]{11})/);
    if (m) location.replace(`https://www.youtube.com/watch?v=${m[1]}`);
  }

  function limpiarURL() {
    try {
      const limpia = limpiarTextoURL(location.href);
      if (limpia !== location.href) {
        const url = new URL(limpia);
        history.replaceState(history.state, '', url.pathname + url.search + url.hash);
      }
    } catch {}
  }

  function limpiarCompartir() {
    const input = document.querySelector('#share-url, ytd-copy-link-renderer input');
    if (!input || !input.value) return;
    const limpia = limpiarTextoURL(input.value);
    if (limpia !== input.value) {
      input.value = limpia;
      input.dispatchEvent(new Event('input', { bubbles: true }));
    }
  }

  document.addEventListener('click', (e) => {
    const btnCopiar = e.target.closest?.('#copy-button, ytd-copy-link-renderer button');
    if (!btnCopiar) return;
    limpiarCompartir();
    const input = document.querySelector('#share-url, ytd-copy-link-renderer input');
    if (input?.value && navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(limpiarTextoURL(input.value)).catch(() => {});
    }
  }, true);

  document.addEventListener('copy', (e) => {
    const sel = window.getSelection()?.toString() || '';
    if (!/https?:\/\/(www\.)?(youtube\.com|youtu\.be)\//.test(sel)) return;
    const limpia = limpiarTextoURL(sel);
    if (limpia !== sel) {
      e.clipboardData.setData('text/plain', limpia);
      e.preventDefault();
    }
  }, true);

  new MutationObserver(() => {
    if (document.querySelector('#share-url')) limpiarCompartir();
  }).observe(document.documentElement, { childList: true, subtree: true });

  function desactivarAutoplay() {
    const btn = document.querySelector('.ytp-autonav-toggle-button[aria-checked="true"]');
    if (btn) btn.click();
  }

  function ejecutar() {
    redirigirShort();
    limpiarURL();
    setTimeout(desactivarAutoplay, 800);
  }

  document.addEventListener('yt-navigate-finish', ejecutar);
  ejecutar();
})();