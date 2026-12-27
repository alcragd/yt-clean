(() => {
  const FILTROS = [
    { panel: /pista de audio|audio track/i, deja: /original|espa[ñn]ol|spanish/i },
    { panel: /subt[ií]tulos|subtitles|captions/i, deja: /desactivad|^off$|espa[ñn]ol|spanish|ingl[eé]s|english/i }
  ];
  let vigilado = null;

  function filtrar(menu) {
    for (const panel of menu.querySelectorAll('.ytp-panel')) {
      const titulo = panel.querySelector(':scope > .ytp-panel-header .ytp-panel-title, .ytp-panel-title')?.textContent || '';
      const f = FILTROS.find((x) => x.panel.test(titulo));
      panel.querySelectorAll('.ytp-panel-menu .ytp-menuitem').forEach((item) => {
        const texto = item.querySelector('.ytp-menuitem-label')?.textContent.trim() || '';
        const ocultar = !!f && !f.deja.test(texto);
        if ((item.style.display === 'none') !== ocultar) item.style.display = ocultar ? 'none' : '';
      });
    }
    for (const item of menu.querySelectorAll('.ytp-menuitem[role="menuitemcheckbox"][aria-checked="true"]')) {
      if (/iluminaci[oó]n cinem[aá]tica|ambient mode/i.test(item.textContent)) item.click();
    }
  }

  (window.YTPlus ??= { modulos: [] }).modulos.push({
    nombre: 'menus',
    aplicar() {
      const menu = document.querySelector('#movie_player .ytp-settings-menu');
      if (!menu || menu === vigilado) return;
      vigilado = menu;
      let pendiente = false;
      new MutationObserver(() => {
        if (pendiente) return;
        pendiente = true;
        requestAnimationFrame(() => { pendiente = false; filtrar(menu); });
      }).observe(menu, { childList: true, subtree: true });
    }
  });
})();

// Ocultar "Iluminación cinematográfica" (Ambient mode) del menú del reproductor
(() => {
  const OCULTAR = /iluminaci[oó]n cinematogr[aá]fica|ambient mode/i;

  function limpiarMenuReproductor() {
    document.querySelectorAll('.ytp-settings-menu .ytp-menuitem').forEach((item) => {
      const label = item.querySelector('.ytp-menuitem-label');
      if (label && OCULTAR.test(label.textContent)) {
        item.style.display = 'none';
      }
    });
  }

  // Se ejecuta al hacer clic en el engranaje del reproductor
  document.addEventListener('click', (e) => {
    if (e.target.closest?.('.ytp-settings-button')) {
      setTimeout(limpiarMenuReproductor, 0);
    }
  }, true);

  // Y también si el menú ya estaba abierto o se actualiza
  new MutationObserver(limpiarMenuReproductor).observe(document.documentElement, {
    childList: true,
    subtree: true,
  });
})();
