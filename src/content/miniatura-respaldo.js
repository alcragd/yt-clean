(() => {
  const RE = /^(https?:\/\/[^/]*\.ytimg\.com)\/vi(?:_webp)?\/([\w-]{11})\/([a-z0-9]+)(?:_custom_\d+)?\.(?:jpg|webp)/;

  function revisar(img) {
    if (!(img instanceof HTMLImageElement) || img.dataset.ytpFb) return;
    if (img.naturalWidth !== 120 || img.naturalHeight !== 90) return;
    const m = img.src.match(RE);
    if (!m || m[3] === 'default' || m[3] === 'hqdefault') return;
    img.dataset.ytpFb = '1';
    img.src = `https://i.ytimg.com/vi/${m[2]}/hqdefault.jpg`;
  }

  const barrer = () => { for (const i of document.images) if (i.complete) revisar(i); };

  document.addEventListener('load', (e) => revisar(e.target), true);
  document.addEventListener('yt-navigate-finish', () => setTimeout(barrer, 500));
  barrer();
})();
