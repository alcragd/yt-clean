(() => {
  const regexShort = /^\/shorts\/([\w-]{11})/;

  function aWatch(urlStr) {
    try {
      const u = new URL(urlStr, location.origin);
      const m = u.pathname.match(regexShort);
      if (m) return `https://www.youtube.com/watch?v=${m[1]}`;
    } catch {}
    return null;
  }

  function redirigirSiEsShort() {
    const destino = aWatch(location.href);
    if (destino) {
      location.replace(destino);
      return true;
    }
    return false;
  }

  // 1. Si entras directo o recargas un Short (antes de que pinte nada)
  if (redirigirSiEsShort()) return;

  // 2. Antes de que YouTube inicie la navegación SPA hacia un Short
  document.addEventListener('yt-navigate-start', (e) => {
    const url = e.detail?.url || location.href;
    const destino = aWatch(url);
    if (destino) {
      e.stopImmediatePropagation();
      location.replace(destino);
    }
  }, true);

  // 3. Interceptar el clic en cualquier enlace a /shorts/ antes de que YouTube lo abra
  document.addEventListener('click', (e) => {
    if (e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    const a = e.target.closest?.('a[href*="/shorts/"]');
    if (!a) return;
    const destino = aWatch(a.href);
    if (destino) {
      e.preventDefault();
      e.stopPropagation();
      location.href = destino;
    }
  }, true);
})();