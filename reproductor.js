(() => {
  const CALIDAD_MAXIMA = 'hd1080';
  const ORDEN_CALIDAD = ['highres', 'hd2160', 'hd1440', 'hd1080', 'hd720', 'large', 'medium', 'small', 'tiny'];

  const ajustados = new Set();
  const sinSubtitulos = new Set();
  const calidadAjustada = new Set();
  const infoPista = (t) => t && Object.values(t).find((v) => v && typeof v === 'object' && 'isDefault' in v);

  function aplicarCalidad(p, id) {
    if (calidadAjustada.has(id)) return;
    try {
      const disponibles = p.getAvailableQualityLevels?.() || [];
      if (!disponibles.length) return;
      const idxMax = ORDEN_CALIDAD.indexOf(CALIDAD_MAXIMA);
      const elegida = disponibles.find((q) => {
        const idx = ORDEN_CALIDAD.indexOf(q);
        return idx !== -1 && idx >= idxMax;
      }) || disponibles[0];
      p.setPlaybackQualityRange?.(elegida, elegida);
      p.setPlaybackQuality?.(elegida);
      calidadAjustada.add(id);
    } catch {}
  }

  function ajustar(p, intento) {
    const id = p.getVideoData?.()?.video_id;
    if (!id) return;
    const hecho = ajustados.has(id);

    try { if (p.getDrcUserPreference?.() !== 0) p.setDrcUserPreference(0); } catch {}
    try { if (p.getVoiceBoostUserPreference?.() !== 0) p.setVoiceBoostUserPreference(0); } catch {}
    aplicarCalidad(p, id);

    if (hecho) return;

    let listo = true;
    try {
      const pistas = p.getAvailableAudioTracks?.() || [];
      if (pistas.length > 1) {
        const original = pistas.find((t) => infoPista(t)?.isDefault);
        const actual = infoPista(p.getAudioTrack?.());
        if (original && actual?.id !== infoPista(original).id) p.setAudioTrack(original);
      } else if (intento < 3) listo = false;
    } catch {}

    if (intento >= 1 && !sinSubtitulos.has(id)) {
      sinSubtitulos.add(id);
      try { if (p.isSubtitlesOn?.()) p.toggleSubtitlesOn(); } catch {}
    }

    if (listo || intento >= 3) ajustados.add(id);
  }

  function actualizarHoraFin() {
    const p = document.getElementById('movie_player');
    const contenedor = p?.querySelector('.ytp-time-display');
    if (!contenedor || !p?.getDuration) return;

    let etiqueta = contenedor.querySelector('.ytclean-hora-fin');
    const duracion = p.getDuration();
    const actual = p.getCurrentTime?.() || 0;
    const vel = p.getPlaybackRate?.() || 1;
    const enVivo = p.getVideoData?.()?.isLive;

    if (!duracion || enVivo || duracion - actual <= 0) {
      if (etiqueta) etiqueta.textContent = '';
      return;
    }

    const fin = new Date(Date.now() + ((duracion - actual) / vel) * 1000);
    const hh = String(fin.getHours()).padStart(2, '0');
    const mm = String(fin.getMinutes()).padStart(2, '0');

    if (!etiqueta) {
      etiqueta = document.createElement('span');
      etiqueta.className = 'ytclean-hora-fin';
      etiqueta.style.cssText = 'margin-left:8px;opacity:.7;font-size:12px;user-select:none;';
      contenedor.appendChild(etiqueta);
    }
    etiqueta.textContent = `· Fin ${hh}:${mm}`;
  }

  document.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.altKey || e.metaKey || e.shiftKey) return;
    const tag = e.target?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || e.target?.isContentEditable) return;
    if (e.key.toLowerCase() !== 'x') return;

    const p = document.getElementById('movie_player');
    if (!p?.getPlaybackRate || !p?.setPlaybackRate) return;
    const actual = p.getPlaybackRate();
    const nueva = actual >= 2 ? 1 : 2;
    p.setPlaybackRate(nueva);
    actualizarHoraFin();
  });

  function programar() {
    const p = document.getElementById('movie_player');
    if (!p?.getVideoData) return;
    [400, 1500, 3500, 6000].forEach((ms, i) => setTimeout(() => {
      ajustar(p, i);
      actualizarHoraFin();
    }, ms));
  }

  let enganchado = null;
  let reloj = null;
  function enganchar() {
    const p = document.getElementById('movie_player');
    if (!p?.addEventListener || p === enganchado) return programar();
    enganchado = p;
    p.addEventListener('onVideoDataChange', programar);
    p.addEventListener('onPlaybackRateChange', actualizarHoraFin);
    clearInterval(reloj);
    reloj = setInterval(actualizarHoraFin, 15000);
    programar();
  }

  document.addEventListener('yt-navigate-finish', enganchar);
  document.addEventListener('yt-player-updated', enganchar);
  enganchar();
})();s