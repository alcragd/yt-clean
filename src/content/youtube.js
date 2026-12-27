(() => {
  const modulos = window.YTPlus?.modulos || [];
  const aplicar = () => modulos.forEach((m) => { try { m.aplicar(); } catch (e) { console.warn('[YouTube+]', m.nombre, e); } });

  let obs = null, fin = null;
  function vigilar() {
    aplicar();
    obs?.disconnect();
    clearTimeout(fin);
    let pendiente = false;
    obs = new MutationObserver(() => {
      if (pendiente) return;
      pendiente = true;
      setTimeout(() => { pendiente = false; aplicar(); }, 200);
    });
    obs.observe(document.body, { childList: true, subtree: true });
    fin = setTimeout(() => { obs.disconnect(); aplicar(); }, 8000);
  }

  document.addEventListener('yt-navigate-finish', vigilar);
  document.addEventListener('yt-player-updated', aplicar);
  vigilar();
})();
