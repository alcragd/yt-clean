(() => {
  const RAIZ = /^\/(@[^/]+|channel\/[^/]+|c\/[^/]+|user\/[^/]+)(\/featured)?\/?$/;
  const CANAL = /^\/(@[^/]+|channel\/[^/]+|c\/[^/]+|user\/[^/]+)/;
  const SEL = 'ytd-browse[page-subtype="channels"]:not([hidden])';
  let dentroDe = '';
  let hecho = '';

  const browseActivo = () =>
    document.querySelector(SEL) || document.querySelector('ytd-browse[page-subtype="channels"]');

  function metaRenderizada() {
    const b = browseActivo();
    return b?.__data?.data?.metadata?.channelMetadataRenderer
        || b?.data?.metadata?.channelMetadataRenderer
        || null;
  }

  function urlApunta(ruta, meta) {
    if (!meta) return false;
    const handle = (meta.vanityChannelUrl || '').split('/').pop().toLowerCase();
    const ucid = (meta.externalId || '').toLowerCase();
    const seg = ruta.split('/').filter(Boolean);
    if (!seg.length) return false;
    if (seg[0] === 'channel') return !!ucid && (seg[1] || '').toLowerCase() === ucid;
    if (seg[0][0] === '@') return !!handle && seg[0].toLowerCase() === handle;
    const canon = (document.querySelector('link[rel="canonical"]')?.getAttribute('href') || '').toLowerCase();
    return !!ucid && canon.includes('/channel/' + ucid);
  }

  function revisar() {
    const ruta = location.pathname;
    const canal = ruta.match(CANAL)?.[1] || '';

    if (!canal) { dentroDe = ''; hecho = ''; return; }

    const meta = metaRenderizada();
    const idRender = (meta?.externalId || '').toLowerCase();

    if (!RAIZ.test(ruta)) { if (idRender) dentroDe = idRender; hecho = ''; return; }

    if (!urlApunta(ruta, meta)) return;

    if (idRender && idRender === dentroDe) return;
    if (hecho === ruta) return;

    const pestana = [...document.querySelectorAll(SEL + ' yt-tab-shape, ' + SEL + ' tp-yt-paper-tab')]
      .find((t) => /^v[ií]deos$/i.test(t.textContent.trim()));
    if (!pestana) return;
    hecho = ruta;
    dentroDe = idRender || canal;
    (pestana.querySelector('[role="tab"]') || pestana).click();
  }

  let obs = null, fin = null, pendiente = false;
  function vigilar() {
    revisar();
    obs?.disconnect();
    clearTimeout(fin);
    obs = new MutationObserver(() => {
      if (pendiente) return;
      pendiente = true;
      setTimeout(() => { pendiente = false; revisar(); }, 150);
    });
    obs.observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden'] });
    fin = setTimeout(() => obs.disconnect(), 8000);
  }

  document.addEventListener('yt-navigate-finish', vigilar);
  if (document.body) vigilar();
  else window.addEventListener('DOMContentLoaded', vigilar, { once: true });
})();
