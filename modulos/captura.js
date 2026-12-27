(window.YTPlus ??= { modulos: [] }).modulos.push({
  nombre: 'captura',
  aplicar() {
    for (const controles of document.querySelectorAll('.ytp-right-controls')) {
      if (controles.querySelector('.ytplus-captura')) continue;
      const b = document.createElement('button');
      b.className = 'ytp-button ytplus-captura';
      b.title = 'Copiar fotograma (Mayús: guardar como…)';
      b.setAttribute('aria-label', 'Captura del fotograma');
      b.innerHTML = '<svg viewBox="0 0 36 36" width="100%" height="100%"><path fill="#fff" d="M14.2 10.5 12.6 13H9.5A2.5 2.5 0 0 0 7 15.5v10A2.5 2.5 0 0 0 9.5 28h17a2.5 2.5 0 0 0 2.5-2.5v-10a2.5 2.5 0 0 0-2.5-2.5h-3.1l-1.6-2.5zM18 15.5a4.8 4.8 0 1 1 0 9.6 4.8 4.8 0 0 1 0-9.6zm0 2a2.8 2.8 0 1 0 0 5.6 2.8 2.8 0 0 0 0-5.6z"/></svg>';
      b.addEventListener('click', (e) => {
        e.stopPropagation();
        const video = controles.closest('.html5-video-player')?.querySelector('video');
        if (video) capturar(video, !e.shiftKey, controles.closest('.html5-video-player'));
      });
      controles.prepend(b);
    }
  }
});

function capturar(video, copiar, reproductor) {
  if (!video.videoWidth) return aviso(reproductor, 'El vídeo aún no ha cargado');
  const c = document.createElement('canvas');
  c.width = video.videoWidth;
  c.height = video.videoHeight;
  c.getContext('2d').drawImage(video, 0, 0);

  const crearPng = () => new Promise((ok, mal) => c.toBlob((b) => (b ? ok(b) : mal(new Error('Blob vacío'))), 'image/png'));

  if (copiar) {
    if (!navigator.clipboard?.write || typeof ClipboardItem === 'undefined') {
      return crearPng().then(descargar, () => aviso(reproductor, 'No se ha podido copiar'));
    }
    const png = crearPng();
    navigator.clipboard.write([new ClipboardItem({ 'image/png': png })])
      .then(() => aviso(reproductor, 'Fotograma copiado'))
      .catch(async () => {
        try {
          const blob = await png;
          await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
          aviso(reproductor, 'Fotograma copiado');
        } catch {
          aviso(reproductor, 'No se ha podido copiar');
        }
      });
    return;
  }

  const t = Math.floor(video.currentTime);
  const marca = [Math.floor(t / 3600), Math.floor((t % 3600) / 60), t % 60].map((n) => String(n).padStart(2, '0')).join('-');
  const titulo = (document.querySelector('h1.ytd-watch-metadata yt-formatted-string, h1.title')?.textContent || document.title.replace(/ - YouTube$/, '') || 'youtube')
    .trim().replace(/[\\/:*?"<>|]+/g, '_').slice(0, 100);
  const nombre = `${titulo} ${marca}.png`;

  function descargar(blob) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = nombre;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 10000);
    aviso(reproductor, 'Captura guardada en Descargas');
  }

  const png = crearPng();
  if (!window.showSaveFilePicker) return png.then(descargar);
  window.showSaveFilePicker({ suggestedName: nombre, types: [{ description: 'Imagen PNG', accept: { 'image/png': ['.png'] } }] })
    .then(async (archivo) => {
      const w = await archivo.createWritable();
      await w.write(await png);
      await w.close();
      aviso(reproductor, 'Captura guardada');
    })
    .catch((e) => { if (e.name !== 'AbortError') png.then(descargar); });
}

function aviso(reproductor, texto) {
  const d = document.createElement('div');
  d.className = 'ytplus-aviso';
  d.textContent = texto;
  (reproductor || document.body).append(d);
  setTimeout(() => d.remove(), 1600);
}